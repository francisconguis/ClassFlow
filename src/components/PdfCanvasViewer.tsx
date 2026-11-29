import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { COLORS } from '../theme/classroomTheme';

interface Props {
  url: string;
  onDownload: () => void;
  onOpenExternal: () => void;
}

const PDFJS_WORKER_URL =
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

export const PdfCanvasViewer: React.FC<Props> = ({
  url,
  onDownload,
  onOpenExternal,
}) => {
  const { width: screenWidth } = useWindowDimensions();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<any>(null);
  const renderTaskRef = useRef<any>(null);

  const [loading, setLoading] = useState(true);
  const [rendering, setRendering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1);

  // Load PDF document
  useEffect(() => {
    if (Platform.OS !== 'web' || !url) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setPageNum(1);
    setNumPages(0);
    setZoom(1);

    (async () => {
      try {
        const pdfjsLib = require('pdfjs-dist/legacy/build/pdf');
        if (pdfjsLib?.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
        }
        const loadingTask = pdfjsLib.getDocument({
          url,
          disableAutoFetch: true,
          disableStream: false,
        });
        const pdf = await loadingTask.promise;
        if (cancelled) {
          pdf.destroy?.();
          return;
        }
        pdfDocRef.current = pdf;
        setNumPages(pdf.numPages || 1);
        setLoading(false);
      } catch (err: any) {
        if (!cancelled) {
          setError(err?.message || 'Could not render PDF preview.');
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
      }
      if (pdfDocRef.current) {
        try {
          pdfDocRef.current.destroy();
        } catch {
          // ignore
        }
        pdfDocRef.current = null;
      }
    };
  }, [url]);

  // Render active page onto <canvas>
  useEffect(() => {
    if (Platform.OS !== 'web' || loading || !pdfDocRef.current || !canvasRef.current) return;
    let cancelled = false;

    (async () => {
      setRendering(true);
      try {
        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {
            // ignore
          }
        }
        const page = await pdfDocRef.current.getPage(pageNum);
        if (cancelled || !canvasRef.current) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const targetWidth = Math.max(280, Math.min(screenWidth - 24, 900));
        const fitScale = targetWidth / baseViewport.width;
        const displayScale = fitScale * zoom;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const viewport = page.getViewport({ scale: displayScale * dpr });
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(baseViewport.width * displayScale)}px`;
        canvas.style.height = `${Math.floor(baseViewport.height * displayScale)}px`;

        const renderTask = page.render({
          canvasContext: ctx,
          viewport,
        });
        renderTaskRef.current = renderTask;
        await renderTask.promise;
      } catch (err: any) {
        if (!cancelled && err?.name !== 'RenderingCancelledException') {
          setError('Failed to render this PDF page.');
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loading, pageNum, zoom, screenWidth]);

  if (error) {
    return (
      <View style={styles.errorWrap}>
        <MaterialIcons name="picture-as-pdf" size={44} color={COLORS.googleRed} />
        <Text style={styles.errorTitle}>Preview unavailable for this PDF</Text>
        <Text style={styles.errorSub}>{error}</Text>
        <View style={styles.errorBtns}>
          <TouchableOpacity style={styles.primaryBtn} onPress={onOpenExternal}>
            <MaterialIcons name="open-in-new" size={18} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Open PDF</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={onDownload}>
            <MaterialIcons name="download" size={18} color={COLORS.googleBlue} />
            <Text style={styles.secondaryBtnText}>Download</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.canvasScroll}
        contentContainerStyle={styles.canvasScrollContent}
        maximumZoomScale={3}
        minimumZoomScale={1}
      >
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={COLORS.googleBlue} />
            <Text style={styles.loadingText}>Loading PDF preview...</Text>
          </View>
        ) : (
          <View style={styles.pageCard}>
            {/* @ts-ignore: canvas is valid in react-native-web */}
            <canvas ref={canvasRef} style={{ display: 'block', borderRadius: 4 }} />
            {rendering && (
              <View style={styles.renderOverlay}>
                <ActivityIndicator size="small" color={COLORS.googleBlue} />
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Google Classroom-style bottom pagination & zoom bar */}
      {!loading && numPages > 0 && (
        <View style={styles.toolbar}>
          <View style={styles.toolbarGroup}>
            <TouchableOpacity
              onPress={() => setPageNum((p) => Math.max(1, p - 1))}
              disabled={pageNum <= 1}
              style={[styles.toolBtn, pageNum <= 1 && styles.toolBtnDisabled]}
            >
              <MaterialIcons name="chevron-left" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.pageCounter}>
              {pageNum} / {numPages}
            </Text>
            <TouchableOpacity
              onPress={() => setPageNum((p) => Math.min(numPages, p + 1))}
              disabled={pageNum >= numPages}
              style={[styles.toolBtn, pageNum >= numPages && styles.toolBtnDisabled]}
            >
              <MaterialIcons name="chevron-right" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>

          <View style={styles.toolbarGroup}>
            <TouchableOpacity
              onPress={() => setZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)))}
              style={styles.toolBtn}
            >
              <MaterialIcons name="zoom-out" size={22} color={COLORS.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.zoomText}>{Math.round(zoom * 100)}%</Text>
            <TouchableOpacity
              onPress={() => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}
              style={styles.toolBtn}
            >
              <MaterialIcons name="zoom-in" size={22} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#525659',
  },
  canvasScroll: {
    flex: 1,
  },
  canvasScrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  loadingWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 14,
    marginTop: 12,
  },
  pageCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    overflow: 'hidden',
  },
  renderOverlay: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 16,
    padding: 6,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  toolbarGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  toolBtn: {
    padding: 6,
    borderRadius: 6,
  },
  toolBtnDisabled: {
    opacity: 0.35,
  },
  pageCounter: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    minWidth: 56,
    textAlign: 'center',
  },
  zoomText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textSecondary,
    minWidth: 42,
    textAlign: 'center',
  },
  errorWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: COLORS.surfaceVariant,
  },
  errorTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: 14,
    textAlign: 'center',
  },
  errorSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 6,
    textAlign: 'center',
  },
  errorBtns: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.googleBlue,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 6,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 6,
  },
  secondaryBtnText: {
    color: COLORS.googleBlue,
    fontWeight: '600',
    fontSize: 14,
  },
});
