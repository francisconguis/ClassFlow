import React, { useMemo } from 'react';
import {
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
import { Attachment } from '../types/classroom';
import { COLORS } from '../theme/classroomTheme';
import { formatFileSize } from '../utils/dateUtils';
import { showNotice } from '../utils/confirmAlert';
import { getOfficeKind, isImageFile, isPdfFile } from '../utils/officePreview';

interface Props {
  attachment: Attachment | null;
  onClose: () => void;
}

export const AttachmentPreviewModal: React.FC<Props> = ({ attachment, onClose }) => {
  const fileSource = attachment?.url || attachment?.uri || '';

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

  if (!attachment) return null;

  const canDownload = Boolean(fileSource || attachment.docContent);

  const handleOpenExternal = () => {
    if (!fileSource) return;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      // For data: URLs, convert to a Blob URL so browsers allow opening in a new tab
      if (fileSource.startsWith('data:')) {
        fetch(fileSource)
          .then((r) => r.blob())
          .then((blob) => {
            const blobUrl = URL.createObjectURL(blob);
            window.open(blobUrl, '_blank', 'noopener,noreferrer');
          })
          .catch(() => window.open(fileSource, '_blank', 'noopener,noreferrer'));
        return;
      }
      window.open(fileSource, '_blank', 'noopener,noreferrer');
      return;
    }
    Linking.openURL(fileSource).catch(() => {});
  };

  const handleDownload = async () => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      try {
        let href = fileSource;
        let shouldRevoke = false;

        if (!href && attachment.docContent) {
          const blob = new Blob([attachment.docContent], { type: 'text/plain;charset=utf-8' });
          href = URL.createObjectURL(blob);
          shouldRevoke = true;
        } else if (href.startsWith('data:')) {
          const blob = await (await fetch(href)).blob();
          href = URL.createObjectURL(blob);
          shouldRevoke = true;
        }

        if (!href) {
          showNotice('Unavailable', 'This file has no downloadable content.');
          return;
        }

        const link = document.createElement('a');
        link.href = href;
        link.download = attachment.name || 'download';
        link.target = '_blank';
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

    // Native iOS / Android: open URL or share sheet
    if (fileSource) {
      try {
        await Share.share({
          title: attachment.name,
          url: fileSource,
          message: attachment.url ? `${attachment.name}\n${attachment.url}` : attachment.name,
        });
      } catch {
        Linking.openURL(fileSource).catch(() => {});
      }
    } else if (attachment.docContent) {
      await Share.share({
        title: attachment.name,
        message: `${attachment.name}\n\n${attachment.docContent}`,
      });
    }
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        {/* Google Classroom / Drive-style Preview Top Bar */}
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
              accessibilityLabel="Open in new tab"
            >
              <MaterialIcons name="open-in-new" size={21} color={COLORS.googleBlue} />
            </TouchableOpacity>
          )}
        </View>

        {/* Body */}
        {officeEmbedUrl && Platform.OS === 'web' ? (
          <View style={styles.pdfWrapper}>
            {/* @ts-ignore: iframe is valid in react-native-web */}
            <iframe
              src={officeEmbedUrl}
              title={attachment.name}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                backgroundColor: '#F1F3F4',
              }}
            />
            <View style={styles.pdfFooterBar}>
              <TouchableOpacity style={styles.primaryBtnRow} onPress={handleDownload}>
                <MaterialIcons name="download" size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Download {attachment.name.split('.').pop()?.toUpperCase()}</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : isPdf && fileSource && Platform.OS === 'web' ? (
          <View style={styles.pdfWrapper}>
            {/* @ts-ignore: iframe is valid in react-native-web */}
            <iframe
              src={fileSource}
              title={attachment.name}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                backgroundColor: '#525659',
              }}
            />
            <View style={styles.pdfFooterBar}>
              <TouchableOpacity style={styles.primaryBtnRow} onPress={handleDownload}>
                <MaterialIcons name="download" size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Download PDF</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryBtnRow} onPress={handleOpenExternal}>
                <MaterialIcons name="open-in-new" size={18} color={COLORS.googleBlue} />
                <Text style={styles.secondaryBtnText}>Open full screen</Text>
              </TouchableOpacity>
            </View>
          </View>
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
                  <TouchableOpacity style={styles.primaryBtnRow} onPress={handleDownload}>
                    <MaterialIcons name="download" size={18} color="#FFFFFF" />
                    <Text style={styles.primaryBtnText}>Download file</Text>
                  </TouchableOpacity>
                  {!!fileSource && (
                    <TouchableOpacity style={styles.secondaryBtnRow} onPress={handleOpenExternal}>
                      <MaterialIcons name="open-in-new" size={18} color={COLORS.googleBlue} />
                      <Text style={styles.secondaryBtnText}>Open</Text>
                    </TouchableOpacity>
                  )}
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
