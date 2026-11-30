import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Attachment, OfficePreviewData } from '../types/classroom';
import { COLORS } from '../theme/classroomTheme';
import { extractOfficePreviewData } from '../utils/officePreview';

interface Props {
  attachment: Attachment;
  onDownload: () => void;
}

function isDarkHex(hex?: string): boolean {
  if (!hex || !hex.startsWith('#') || hex.length !== 7) return false;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  return luminance < 130;
}

function columnLetter(idx: number): string {
  let out = '';
  let n = idx;
  while (n >= 0) {
    out = String.fromCharCode((n % 26) + 65) + out;
    n = Math.floor(n / 26) - 1;
  }
  return out;
}

export const OfficePreviewViewer: React.FC<Props> = ({ attachment, onDownload }) => {
  const [data, setData] = useState<OfficePreviewData | undefined>(attachment.previewData);
  const [loading, setLoading] = useState(!attachment.previewData);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [slideViewMode, setSlideViewMode] = useState<'deck' | 'single'>('deck');

  // If previewData wasn't cached yet (e.g. older attachment), parse it on-the-fly from uri/url
  useEffect(() => {
    setActiveSheetIdx(0);
    setActiveSlideIdx(0);
    if (attachment.previewData) {
      setData(attachment.previewData);
      setLoading(false);
      return;
    }
    const source = attachment.url || attachment.uri;
    if (!source) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const res = await fetch(source);
        const buf = await res.arrayBuffer();
        const parsed = await extractOfficePreviewData(buf, attachment.name);
        if (!cancelled) {
          setData(parsed);
        }
      } catch {
        // ignore
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [attachment]);

  if (loading) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator size="large" color={COLORS.googleBlue} />
        <Text style={styles.loadingText}>Preparing preview...</Text>
      </View>
    );
  }

  if (!data) {
    return (
      <View style={styles.centerBox}>
        <MaterialIcons name="insert-drive-file" size={44} color={COLORS.textSecondary} />
        <Text style={styles.emptyTitle}>Preview not available for this legacy format</Text>
        <Text style={styles.emptySub}>
          Tap Download to view {attachment.name} in your device&apos;s app.
        </Text>
        <TouchableOpacity style={styles.downloadBtn} onPress={onDownload}>
          <MaterialIcons name="download" size={18} color="#FFFFFF" />
          <Text style={styles.downloadBtnText}>Download file</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // 1. GOOGLE SLIDES-STYLE PRESENTATION VIEWER (.pptx)
  if (data.kind === 'slides') {
    const slides = data.slides;
    const currentSlide = slides[activeSlideIdx] ?? slides[0];

    return (
      <View style={styles.slidesContainer}>
        {/* Mode Switcher Bar */}
        <View style={styles.slidesTopBar}>
          <Text style={styles.slidesCountText}>
            {slides.length} slide{slides.length === 1 ? '' : 's'}
          </Text>
          <View style={styles.modePills}>
            <TouchableOpacity
              onPress={() => setSlideViewMode('deck')}
              style={[styles.modePill, slideViewMode === 'deck' && styles.modePillActive]}
            >
              <Text
                style={[
                  styles.modePillText,
                  slideViewMode === 'deck' && styles.modePillTextActive,
                ]}
              >
                All slides
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setSlideViewMode('single')}
              style={[styles.modePill, slideViewMode === 'single' && styles.modePillActive]}
            >
              <Text
                style={[
                  styles.modePillText,
                  slideViewMode === 'single' && styles.modePillTextActive,
                ]}
              >
                Present
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {slideViewMode === 'deck' ? (
          <ScrollView contentContainerStyle={styles.slidesScroll}>
            {slides.map((slide) => {
              const darkBg = isDarkHex(slide.bgColor);
              const textColor = darkBg ? '#FFFFFF' : COLORS.textPrimary;
              return (
                <TouchableOpacity
                  key={slide.index}
                  activeOpacity={0.92}
                  onPress={() => {
                    setActiveSlideIdx(slide.index - 1);
                    setSlideViewMode('single');
                  }}
                  style={[
                    styles.slideCard,
                    slide.bgColor ? { backgroundColor: slide.bgColor } : null,
                  ]}
                >
                  <View style={styles.slideAccentBar} />
                  <View style={styles.slideBody}>
                    <Text style={styles.slideNumberBadge}>Slide {slide.index}</Text>
                    <Text style={[styles.slideTitle, { color: textColor }]}>{slide.title}</Text>
                    {slide.images && slide.images.length > 0 && (
                      <View style={styles.slideImgRow}>
                        {slide.images.map((imgUri, imgIdx) => (
                          <Image
                            key={imgIdx}
                            source={{ uri: imgUri }}
                            style={styles.slideImage}
                            resizeMode="contain"
                          />
                        ))}
                      </View>
                    )}
                    {slide.bullets.length > 0 ? (
                      <View style={styles.bulletList}>
                        {slide.bullets.map((b, idx) => (
                          <View key={idx} style={styles.bulletRow}>
                            <Text style={styles.bulletDot}>•</Text>
                            <Text style={[styles.bulletText, { color: textColor }]}>{b}</Text>
                          </View>
                        ))}
                      </View>
                    ) : !slide.images?.length ? (
                      <Text style={styles.slideEmptyHint}>Title / visual slide</Text>
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : (
          <View style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={styles.singleSlideScroll}>
              {(() => {
                const darkBg = isDarkHex(currentSlide.bgColor);
                const textColor = darkBg ? '#FFFFFF' : COLORS.textPrimary;
                return (
                  <View
                    style={[
                      styles.slideCard,
                      styles.singleSlideCard,
                      currentSlide.bgColor ? { backgroundColor: currentSlide.bgColor } : null,
                    ]}
                  >
                    <View style={styles.slideAccentBar} />
                    <View style={styles.slideBody}>
                      <Text style={styles.slideNumberBadge}>
                        Slide {currentSlide.index} of {slides.length}
                      </Text>
                      <Text style={[styles.slideTitle, { fontSize: 22, color: textColor }]}>
                        {currentSlide.title}
                      </Text>
                      {currentSlide.images && currentSlide.images.length > 0 && (
                        <View style={styles.slideImgRow}>
                          {currentSlide.images.map((imgUri, imgIdx) => (
                            <Image
                              key={imgIdx}
                              source={{ uri: imgUri }}
                              style={[styles.slideImage, { height: 200 }]}
                              resizeMode="contain"
                            />
                          ))}
                        </View>
                      )}
                      {currentSlide.bullets.map((b, idx) => (
                        <View key={idx} style={styles.bulletRow}>
                          <Text style={styles.bulletDot}>•</Text>
                          <Text style={[styles.bulletText, { fontSize: 15, color: textColor }]}>
                            {b}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                );
              })()}
            </ScrollView>

            <View style={styles.slideNavBar}>
              <TouchableOpacity
                onPress={() => setActiveSlideIdx((i) => Math.max(0, i - 1))}
                disabled={activeSlideIdx <= 0}
                style={[styles.navBtn, activeSlideIdx <= 0 && { opacity: 0.35 }]}
              >
                <MaterialIcons name="chevron-left" size={26} color={COLORS.textPrimary} />
                <Text style={styles.navBtnText}>Prev</Text>
              </TouchableOpacity>
              <Text style={styles.slideNavCounter}>
                {activeSlideIdx + 1} / {slides.length}
              </Text>
              <TouchableOpacity
                onPress={() => setActiveSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
                disabled={activeSlideIdx >= slides.length - 1}
                style={[styles.navBtn, activeSlideIdx >= slides.length - 1 && { opacity: 0.35 }]}
              >
                <Text style={styles.navBtnText}>Next</Text>
                <MaterialIcons name="chevron-right" size={26} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    );
  }

  // 2. GOOGLE SHEETS-STYLE SPREADSHEET VIEWER (.xlsx, .xls, .csv)
  if (data.kind === 'spreadsheet') {
    const sheet = data.sheets[activeSheetIdx] ?? data.sheets[0];
    const maxCols = Math.max(
      1,
      ...sheet.rows.map((r) => r.length)
    );

    return (
      <View style={styles.sheetContainer}>
        <ScrollView style={{ flex: 1 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator>
            <View>
              {/* Column Letter Header Row (A, B, C...) */}
              <View style={styles.gridRow}>
                <View style={styles.rowNumHeader}>
                  <Text style={styles.colHeaderText}>#</Text>
                </View>
                {Array.from({ length: maxCols }).map((_, cIdx) => (
                  <View key={cIdx} style={styles.colHeaderCell}>
                    <Text style={styles.colHeaderText}>{columnLetter(cIdx)}</Text>
                  </View>
                ))}
              </View>

              {/* Data Rows */}
              {sheet.rows.length === 0 ? (
                <View style={styles.emptySheetRow}>
                  <Text style={styles.emptySub}>This sheet is empty.</Text>
                </View>
              ) : (
                sheet.rows.map((row, rIdx) => (
                  <View
                    key={rIdx}
                    style={[styles.gridRow, rIdx === 0 && styles.firstDataRow]}
                  >
                    <View style={styles.rowNumCell}>
                      <Text style={styles.rowNumText}>{rIdx + 1}</Text>
                    </View>
                    {Array.from({ length: maxCols }).map((_, cIdx) => (
                      <View key={cIdx} style={styles.dataCell}>
                        <Text
                          style={[styles.cellText, rIdx === 0 && styles.firstRowCellText]}
                          numberOfLines={3}
                        >
                          {row[cIdx] ?? ''}
                        </Text>
                      </View>
                    ))}
                  </View>
                ))
              )}
            </View>
          </ScrollView>
        </ScrollView>

        {/* Bottom Sheet Tabs (just like Google Sheets!) */}
        <View style={styles.sheetTabsBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {data.sheets.map((s, idx) => {
              const active = idx === activeSheetIdx;
              return (
                <TouchableOpacity
                  key={s.name}
                  onPress={() => setActiveSheetIdx(idx)}
                  style={[styles.sheetTab, active && styles.sheetTabActive]}
                >
                  <Text style={[styles.sheetTabText, active && styles.sheetTabTextActive]}>
                    {s.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>
    );
  }

  // 3. GOOGLE DOCS-STYLE DOCUMENT VIEWER (.docx)
  return (
    <ScrollView contentContainerStyle={styles.docScroll}>
      <View style={styles.docPaper}>
        <Text style={styles.docFileTitle}>{attachment.name}</Text>
        <View style={styles.docRule} />
        {data.blocks.map((block, idx) => (
          <Text
            key={idx}
            style={block.type === 'heading' ? styles.docHeading : styles.docParagraph}
          >
            {block.text}
          </Text>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: COLORS.surfaceVariant,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: 12,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 6,
    textAlign: 'center',
  },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.googleBlue,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 6,
    marginTop: 18,
  },
  downloadBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },

  // Slides styles
  slidesContainer: {
    flex: 1,
    backgroundColor: '#E8EAED',
  },
  slidesTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  slidesCountText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  modePills: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 16,
    padding: 2,
  },
  modePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
  },
  modePillActive: {
    backgroundColor: COLORS.surface,
    elevation: 1,
  },
  modePillText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  modePillTextActive: {
    color: COLORS.googleBlue,
    fontWeight: '600',
  },
  slidesScroll: {
    padding: 14,
    gap: 14,
  },
  singleSlideScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 16,
  },
  slideCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    minHeight: 190,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
  },
  singleSlideCard: {
    minHeight: 320,
  },
  slideAccentBar: {
    height: 6,
    backgroundColor: '#E37400',
  },
  slideBody: {
    padding: 18,
  },
  slideNumberBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E37400',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  slideTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 10,
    lineHeight: 24,
  },
  slideImgRow: {
    marginBottom: 12,
    gap: 8,
  },
  slideImage: {
    width: '100%',
    height: 160,
    borderRadius: 6,
    backgroundColor: 'rgba(0,0,0,0.04)',
  },
  bulletList: {
    gap: 6,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 5,
  },
  bulletDot: {
    fontSize: 15,
    color: COLORS.googleBlue,
    marginRight: 8,
    lineHeight: 20,
  },
  bulletText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
  slideEmptyHint: {
    fontSize: 13,
    color: COLORS.textTertiary,
    fontStyle: 'italic',
  },
  slideNavBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  navBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  slideNavCounter: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },

  // Spreadsheet styles
  sheetContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  gridRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  firstDataRow: {
    backgroundColor: '#F8F9FA',
  },
  rowNumHeader: {
    width: 42,
    backgroundColor: '#F1F3F4',
    borderRightWidth: 1,
    borderRightColor: '#DADCE0',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  colHeaderCell: {
    width: 132,
    backgroundColor: '#F1F3F4',
    borderRightWidth: 1,
    borderRightColor: '#DADCE0',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  colHeaderText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  rowNumCell: {
    width: 42,
    backgroundColor: '#F8F9FA',
    borderRightWidth: 1,
    borderRightColor: '#DADCE0',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  rowNumText: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  dataCell: {
    width: 132,
    borderRightWidth: 1,
    borderRightColor: '#E8EAED',
    paddingHorizontal: 8,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  cellText: {
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  firstRowCellText: {
    fontWeight: '600',
  },
  emptySheetRow: {
    padding: 24,
  },
  sheetTabsBar: {
    flexDirection: 'row',
    backgroundColor: '#F1F3F4',
    borderTopWidth: 1,
    borderTopColor: '#DADCE0',
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  sheetTab: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 6,
    marginRight: 6,
  },
  sheetTabActive: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DADCE0',
  },
  sheetTabText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  sheetTabTextActive: {
    color: '#137333',
    fontWeight: '600',
  },

  // Document styles
  docScroll: {
    padding: 16,
  },
  docPaper: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 22,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    minHeight: 420,
  },
  docFileTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  docRule: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: 14,
  },
  docHeading: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 14,
    marginBottom: 6,
  },
  docParagraph: {
    fontSize: 15,
    color: COLORS.textPrimary,
    lineHeight: 23,
    marginBottom: 10,
  },
});
