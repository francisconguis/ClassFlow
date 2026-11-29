import React from 'react';
import {
  Image,
  Linking,
  Modal,
  ScrollView,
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

interface Props {
  attachment: Attachment | null;
  onClose: () => void;
}

export const AttachmentPreviewModal: React.FC<Props> = ({ attachment, onClose }) => {
  if (!attachment) return null;

  const handleOpenExternal = () => {
    const target = attachment.url || attachment.uri;
    if (target) {
      Linking.openURL(target).catch(() => {});
    }
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
            <MaterialIcons name="arrow-back" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerText}>
            <Text style={styles.title} numberOfLines={1}>
              {attachment.name}
            </Text>
            <Text style={styles.sub}>
              {attachment.type.toUpperCase()}
              {attachment.sizeBytes ? ` • ${formatFileSize(attachment.sizeBytes)}` : ''}
            </Text>
          </View>
          {attachment.url && (
            <TouchableOpacity onPress={handleOpenExternal} style={styles.iconBtn}>
              <MaterialIcons name="open-in-new" size={22} color={COLORS.googleBlue} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          {attachment.type === 'image' && attachment.uri ? (
            <Image
              source={{ uri: attachment.uri }}
              style={styles.fullImage}
              resizeMode="contain"
            />
          ) : attachment.docContent ? (
            <View style={styles.docPage}>
              <Text style={styles.docTitle}>{attachment.name}</Text>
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
                <MaterialIcons name="insert-drive-file" size={40} color={COLORS.textSecondary} />
              </View>
              <Text style={styles.cardTitle}>{attachment.name}</Text>
              <Text style={styles.fileMeta}>
                {attachment.mimeType || 'Attached file'}
                {attachment.sizeBytes ? ` • ${formatFileSize(attachment.sizeBytes)}` : ''}
              </Text>
              {attachment.uri && (
                <Text style={styles.uriHint} numberOfLines={2}>
                  Stored locally: {attachment.uri}
                </Text>
              )}
            </View>
          )}
        </ScrollView>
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
  body: {
    flexGrow: 1,
    padding: 16,
  },
  fullImage: {
    width: '100%',
    height: 480,
    borderRadius: 8,
    backgroundColor: '#000000',
  },
  docPage: {
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    minHeight: 360,
  },
  docTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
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
  uriHint: {
    fontSize: 11,
    color: COLORS.textTertiary,
    marginTop: 12,
    textAlign: 'center',
  },
  primaryBtn: {
    marginTop: 20,
    backgroundColor: COLORS.googleBlue,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 6,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
});
