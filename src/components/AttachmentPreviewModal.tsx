import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import { Attachment } from '../types/classroom';
import { COLORS } from '../theme/classroomTheme';
import { formatFileSize } from '../utils/dateUtils';
import { showNotice } from '../utils/confirmAlert';
import { getOfficeKind, isImageFile, isPdfFile } from '../utils/officePreview';
import { fetchSharedAttachmentFromFirestore } from '../utils/sharedFileStore';
import { PdfCanvasViewer } from './PdfCanvasViewer';
import { OfficePreviewViewer } from './OfficePreviewViewer';

interface Props {
  attachment: Attachment | null;
  onClose: () => void;
}

function detectMobileWeb(): boolean {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '');
}

export const AttachmentPreviewModal: React.FC<Props> = ({ attachment: rawAttachment, onClose }) => {
  const [hydratedAttachment, setHydratedAttachment] = useState<Attachment | null>(rawAttachment);
  const [hydrating, setHydrating] = useState(false);

  // Hydrate full file bytes & previewData from Firestore `shared_files` when opened by another user
  useEffect(() => {
    if (!rawAttachment) {
      setHydratedAttachment(null);
      setHydrating(false);
      return;
    }
    setHydratedAttachment(rawAttachment);

    const needsCloudFetch =
      rawAttachment.type !== 'link' &&
      !rawAttachment.url &&
      (!rawAttachment.uri || (!rawAttachment.previewData && !rawAttachment.docContent && !isImageFile(rawAttachment.name, rawAttachment.mimeType) && !isPdfFile(rawAttachment.name, rawAttachment.mimeType)));

    if (!needsCloudFetch) {
      setHydrating(false);
      return;
    }

    let cancelled = false;
    setHydrating(true);
    fetchSharedAttachmentFromFirestore(rawAttachment)
      .then((full) => {
        if (!cancelled) setHydratedAttachment(full);
      })
      .finally(() => {
        if (!cancelled) setHydrating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [rawAttachment]);

  const attachment = hydratedAttachment;
  const fileSource = attachment?.url || attachment?.uri || '';
  const [webBlobUrl, setWebBlobUrl] = useState<string | null>(null);
  const isMobileWeb = useMemo(() => detectMobileWeb(), []);

  const isPdf = useMemo(() => {
    if (!attachment) return false;
    return isPdfFile(attachment.name, attachment.mimeType);
  }, [attachment]);

  const isImage = useMemo(() => {
    if (!attachment) return false;
    return attachment.type === 'image' || isImageFile(attachment.name, attachment.mimeType);
  }, [attachment]);

  const officeKind = useMemo(() => {
    if (!attachment) return null;
    return getOfficeKind(attachment.name, attachment.mimeType);
  }, [attachment]);

  const officeEmbedUrl = useMemo(() => {
    if (!officeKind || !attachment?.url || !/^https?:\/\//i.test(attachment.url)) return null;
    return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(attachment.url)}`;
  }, [officeKind, attachment]);

  // Convert data: URLs to real Blob URLs on Web so PDFs & files open cleanly on Desktop, iOS Safari & Android Chrome
  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    if (Platform.OS === 'web' && fileSource && fileSource.startsWith('data:')) {
      fetch(fileSource)
        .then((r) => r.blob())
        .then((blob) => {
          if (!active) return;
          createdUrl = URL.createObjectURL(blob);
          setWebBlobUrl(createdUrl);
        })
        .catch(() => {
          if (active) setWebBlobUrl(null);
        });
    } else {
      setWebBlobUrl(null);
    }

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [fileSource]);

  if (!attachment) return null;

  const effectiveWebUrl = webBlobUrl || fileSource;
  const canDownload = Boolean(fileSource || attachment.docContent);

  const handleOpenExternal = async () => {
    if (!fileSource) return;

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.open(effectiveWebUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    // Native iOS / Android: use native share/QuickLook sheet for local files, Linking for HTTPS URLs
    if (/^https?:\/\//i.test(fileSource)) {
      Linking.openURL(fileSource).catch(() => {});
      return;
    }

    try {
      const available = await Sharing.isAvailableAsync();
      if (available) {
        await Sharing.shareAsync(fileSource, {
          mimeType: attachment.mimeType,
          dialogTitle: attachment.name,
        });
        return;
      }
    } catch {
      // fall through
    }
    Linking.openURL(fileSource).catch(() => {});
  };

  const handleDownload = async () => {
    // If file bytes aren't hydrated yet, try fetching from Firestore shared_files right now
    let activeAtt = attachment;
    let activeSource = effectiveWebUrl;
    if (!activeSource && activeAtt.type !== 'link') {
      const fetched = await fetchSharedAttachmentFromFirestore(activeAtt);
      if (fetched.uri || fetched.url || fetched.docContent) {
        activeAtt = fetched;
        setHydratedAttachment(fetched);
        activeSource = fetched.url || fetched.uri || '';
      }
    }

    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      try {
        let href = activeSource;
        let shouldRevoke = false;

        if (href && (href.startsWith('data:') || /^https?:\/\//i.test(href))) {
          try {
            const resp = await fetch(href);
            if (resp.ok) {
              const blob = await resp.blob();
              href = URL.createObjectURL(blob);
              shouldRevoke = true;
            }
          } catch {
            // keep direct href fallback
          }
        } else if (!href && activeAtt.docContent) {
          const blob = new Blob([activeAtt.docContent], { type: 'text/plain;charset=utf-8' });
          href = URL.createObjectURL(blob);
          shouldRevoke = true;
        } else if (!href) {
          // Fallback for pre-seeded demo attachments that have no binary file bytes
          const fallbackText = `${activeAtt.name}\n\nNote: This file was uploaded before cloud file sync was enabled or is a sample demo file. Re-upload it to enable full binary download.`;
          const blob = new Blob([fallbackText], { type: 'text/plain;charset=utf-8' });
          href = URL.createObjectURL(blob);
          shouldRevoke = true;
        }

        const link = document.createElement('a');
        link.href = href;
        link.download = activeAtt.name || 'download';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        if (shouldRevoke) {
          setTimeout(() => URL.revokeObjectURL(href), 4000);
        }
      } catch {
        handleOpenExternal();
      }
      return;
    }

    // Native iOS / Android: expo-sharing lets users Save to Files / open in PDF or Office viewer
    if (activeSource) {
      if (!/^https?:\/\//i.test(activeSource)) {
        try {
          const available = await Sharing.isAvailableAsync();
          if (available) {
            await Sharing.shareAsync(activeSource, {
              mimeType: activeAtt.mimeType,
              dialogTitle: `Save or open ${activeAtt.name}`,
            });
            return;
          }
        } catch {
          // fallback below
        }
      }
      try {
        await Share.share({
          title: activeAtt.name,
          url: activeSource,
          message: activeAtt.url ? `${activeAtt.name}\n${activeAtt.url}` : activeAtt.name,
        });
      } catch {
        Linking.openURL(activeSource).catch(() => {});
      }
    } else if (activeAtt.docContent) {
      await Share.share({
        title: activeAtt.name,
        message: `${activeAtt.name}\n\n${activeAtt.docContent}`,
      });
    }
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        {/* Top Bar */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
            <MaterialIcons name="arrow-back" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerText}>
            <Text style={styles.title} numberOfLines={1}>
              {attachment.name}
            </Text>
            <Text style={styles.sub}>
              {attachment.mimeType || attachment.type.toUpperCase()}
              {attachment.sizeBytes ? ` • ${formatFileSize(attachment.sizeBytes)}` : ''}
            </Text>
          </View>

          {canDownload && attachment.type !== 'link' && (
            <TouchableOpacity
              onPress={handleDownload}
              style={styles.iconBtn}
              accessibilityLabel="Download file"
            >
              <MaterialIcons name="download" size={23} color={COLORS.textPrimary} />
            </TouchableOpacity>
          )}

          {!!fileSource && (
            <TouchableOpacity
              onPress={handleOpenExternal}
              style={styles.iconBtn}
              accessibilityLabel="Open externally"
            >
              <MaterialIcons name="open-in-new" size={21} color={COLORS.googleBlue} />
            </TouchableOpacity>
          )}
        </View>

        {/* Loading shared file from Firestore for other accounts */}
        {hydrating ? (
          <View style={styles.hydratingBox}>
            <ActivityIndicator size="large" color={COLORS.googleBlue} />
            <Text style={styles.hydratingText}>Loading file preview...</Text>
          </View>
        ) : officeEmbedUrl && Platform.OS === 'web' ? (
          <View style={styles.pdfWrapper}>
            {/* @ts-ignore: iframe is valid in react-native-web */}
            <iframe
              src={officeEmbedUrl}
              title={attachment.name}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                backgroundColor: '#2B2B2B',
              }}
              allowFullScreen
            />
          </View>
        ) : attachment.previewData ||
          (officeKind && /\.(docx|pptx|xlsx|xls|csv)$/i.test(attachment.name)) ? (
          <OfficePreviewViewer attachment={attachment} onDownload={handleDownload} />
        ) : isPdf && effectiveWebUrl && Platform.OS === 'web' ? (
          <PdfCanvasViewer
            url={effectiveWebUrl}
            onDownload={handleDownload}
            onOpenExternal={handleOpenExternal}
          />
        ) : (
          <ScrollView contentContainerStyle={styles.body}>
            {isImage && fileSource ? (
              <View>
                <Image
                  source={{ uri: fileSource }}
                  style={styles.fullImage}
                  resizeMode="contain"
                />
                <View style={styles.actionRowCenter}>
                  <TouchableOpacity style={styles.primaryBtnRow} onPress={handleDownload}>
                    <MaterialIcons name="download" size={18} color="#FFFFFF" />
                    <Text style={styles.primaryBtnText}>Download image</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : attachment.docContent ? (
              <View style={styles.docPage}>
                <View style={styles.docHeaderRow}>
                  <Text style={styles.docTitle}>{attachment.name}</Text>
                  <TouchableOpacity style={styles.smallDownloadBtn} onPress={handleDownload}>
                    <MaterialIcons name="download" size={16} color={COLORS.googleBlue} />
                    <Text style={styles.smallDownloadText}>Download</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.docDivider} />
                <Text style={styles.docContent}>{attachment.docContent}</Text>
              </View>
            ) : attachment.type === 'link' ? (
              <View style={styles.centerCard}>
                <View style={styles.bigIcon}>
                  <MaterialIcons name="language" size={40} color={COLORS.googleBlue} />
                </View>
                <Text style={styles.cardTitle}>{attachment.name}</Text>
                <Text style={styles.urlText}>{attachment.url}</Text>
                <TouchableOpacity style={styles.primaryBtn} onPress={handleOpenExternal}>
                  <Text style={styles.primaryBtnText}>Open link in browser</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.centerCard}>
                <View style={styles.bigIcon}>
                  <MaterialIcons
                    name={
                      isPdf
                        ? 'picture-as-pdf'
                        : officeKind === 'slides'
                        ? 'slideshow'
                        : officeKind === 'word'
                        ? 'description'
                        : officeKind === 'sheets'
                        ? 'table-chart'
                        : 'insert-drive-file'
                    }
                    size={40}
                    color={
                      isPdf
                        ? COLORS.googleRed
                        : officeKind === 'slides'
                        ? '#E37400'
                        : officeKind === 'sheets'
                        ? '#137333'
                        : COLORS.googleBlue
                    }
                  />
                </View>
                <Text style={styles.cardTitle}>{attachment.name}</Text>
                <Text style={styles.fileMeta}>
                  {attachment.mimeType || 'Attached file'}
                  {attachment.sizeBytes ? ` • ${formatFileSize(attachment.sizeBytes)}` : ''}
                </Text>
                <View style={styles.actionRowCenter}>
                  {!!fileSource && (
                    <TouchableOpacity style={styles.primaryBtnRow} onPress={handleOpenExternal}>
                      <MaterialIcons name="visibility" size={18} color="#FFFFFF" />
                      <Text style={styles.primaryBtnText}>
                        {isPdf ? 'Open PDF Viewer' : 'Open File'}
                      </Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity style={styles.secondaryBtnRow} onPress={handleDownload}>
                    <MaterialIcons name="download" size={18} color={COLORS.googleBlue} />
                    <Text style={styles.secondaryBtnText}>Download</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surfaceVariant,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  iconBtn: {
    padding: 8,
  },
  headerText: {
    flex: 1,
    marginHorizontal: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  sub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  pdfWrapper: {
    flex: 1,
  },
  hydratingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  hydratingText: {
    marginTop: 12,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  pdfFooterBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  body: {
    flexGrow: 1,
    padding: 16,
  },
  fullImage: {
    width: '100%',
    height: 460,
    borderRadius: 8,
    backgroundColor: '#111111',
  },
  docPage: {
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    minHeight: 360,
  },
  docHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  docTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  smallDownloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: COLORS.googleBlueLight,
  },
  smallDownloadText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.googleBlue,
  },
  docDivider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: 14,
  },
  docContent: {
    fontSize: 15,
    lineHeight: 24,
    color: COLORS.textPrimary,
  },
  centerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginTop: 32,
  },
  bigIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.googleBlueLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  urlText: {
    fontSize: 14,
    color: COLORS.googleBlue,
    marginTop: 6,
    textAlign: 'center',
  },
  fileMeta: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 6,
  },
  actionRowCenter: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    marginTop: 20,
    flexWrap: 'wrap',
  },
  primaryBtn: {
    marginTop: 20,
    backgroundColor: COLORS.googleBlue,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 6,
  },
  primaryBtnRow: {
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
  secondaryBtnRow: {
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
