import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Attachment } from '../types/classroom';
import { COLORS } from '../theme/classroomTheme';
import { formatFileSize } from '../utils/dateUtils';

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
  if (att.type === 'image') {
    return {
      icon: 'image',
      color: '#D93025',
      bg: '#FCE8E6',
      subtitle: formatFileSize(att.sizeBytes) || 'Image',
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
  if (att.type === 'doc') {
    return {
      icon: 'description',
      color: '#1A73E8',
      bg: '#E8F0FE',
      subtitle: 'Google Docs',
    };
  }
  const lower = att.name.toLowerCase();
  if (lower.endsWith('.pdf')) {
    return {
      icon: 'picture-as-pdf',
      color: '#D93025',
      bg: '#FCE8E6',
      subtitle: formatFileSize(att.sizeBytes) || 'PDF',
    };
  }
  return {
    icon: 'insert-drive-file',
    color: '#5F6368',
    bg: '#F1F3F4',
    subtitle: formatFileSize(att.sizeBytes) || 'File',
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
      {attachment.type === 'image' && attachment.uri ? (
        <Image source={{ uri: attachment.uri }} style={styles.thumb} />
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
