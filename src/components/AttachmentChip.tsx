import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Attachment } from '../types/classroom';
import { COLORS } from '../theme/classroomTheme';
import { formatFileSize } from '../utils/dateUtils';
import { getOfficeKind, isImageFile, isPdfFile } from '../utils/officePreview';

interface AttachmentChipProps {
  attachment: Attachment;
  onPress?: () => void;
  onRemove?: () => void;
  compact?: boolean;
}

function getAttachmentMeta(att: Attachment): {
  icon: keyof typeof MaterialIcons.glyphMap;
  color: string;
  bg: string;
  subtitle: string;
} {
  const sizeStr = formatFileSize(att.sizeBytes);
  if (att.type === 'image' || isImageFile(att.name, att.mimeType)) {
    const ext = att.name.split('.').pop()?.toUpperCase() || 'Image';
    return {
      icon: 'image',
      color: '#D93025',
      bg: '#FCE8E6',
      subtitle: sizeStr ? `${ext} • ${sizeStr}` : ext,
    };
  }
  if (att.type === 'link') {
    let host = att.url ?? 'Web link';
    try {
      host = new URL(att.url ?? '').hostname.replace(/^www\./, '');
    } catch {
      // keep raw
    }
    return {
      icon: 'link',
      color: '#1A73E8',
      bg: '#E8F0FE',
      subtitle: host,
    };
  }
  if (isPdfFile(att.name, att.mimeType)) {
    return {
      icon: 'picture-as-pdf',
      color: '#D93025',
      bg: '#FCE8E6',
      subtitle: sizeStr ? `PDF • ${sizeStr}` : 'PDF',
    };
  }
  const officeKind = getOfficeKind(att.name, att.mimeType);
  if (officeKind === 'word' || att.type === 'doc') {
    return {
      icon: 'description',
      color: '#1A73E8',
      bg: '#E8F0FE',
      subtitle: sizeStr ? `Word / Doc • ${sizeStr}` : 'Document',
    };
  }
  if (officeKind === 'slides') {
    return {
      icon: 'slideshow',
      color: '#E37400',
      bg: '#FEF7E0',
      subtitle: sizeStr ? `Presentation • ${sizeStr}` : 'Presentation',
    };
  }
  if (officeKind === 'sheets') {
    return {
      icon: 'table-chart',
      color: '#137333',
      bg: '#E6F4EA',
      subtitle: sizeStr ? `Spreadsheet • ${sizeStr}` : 'Spreadsheet',
    };
  }
  return {
    icon: 'insert-drive-file',
    color: '#5F6368',
    bg: '#F1F3F4',
    subtitle: sizeStr || 'File',
  };
}

export const AttachmentChip: React.FC<AttachmentChipProps> = ({
  attachment,
  onPress,
  onRemove,
  compact = false,
}) => {
  const meta = getAttachmentMeta(attachment);

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      style={[styles.card, compact && styles.cardCompact]}
    >
      {(attachment.type === 'image' || isImageFile(attachment.name, attachment.mimeType)) &&
      (attachment.uri || attachment.url) ? (
        <Image source={{ uri: attachment.uri || attachment.url }} style={styles.thumb} />
      ) : (
        <View style={[styles.iconBox, { backgroundColor: meta.bg }]}>
          <MaterialIcons name={meta.icon} size={20} color={meta.color} />
        </View>
      )}
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {attachment.name}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {meta.subtitle}
        </Text>
      </View>
      {onRemove && (
        <TouchableOpacity
          onPress={onRemove}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.removeBtn}
        >
          <MaterialIcons name="close" size={18} color={COLORS.textSecondary} />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
    overflow: 'hidden',
    marginBottom: 8,
  },
  cardCompact: {
    marginBottom: 6,
  },
  thumb: {
    width: 52,
    height: 52,
    backgroundColor: COLORS.surfaceSubtle,
  },
  iconBox: {
    width: 48,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  name: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  removeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
});
