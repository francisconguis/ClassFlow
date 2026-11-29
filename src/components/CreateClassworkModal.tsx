import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { Attachment, ClassworkType, Topic } from '../types/classroom';
import { COLORS } from '../theme/classroomTheme';
import { useClassroom } from '../context/ClassroomContext';
import { daysFromNowISO } from '../utils/dateUtils';
import { AttachmentChip } from './AttachmentChip';
import { AddAttachmentSheet } from './AddAttachmentSheet';

interface Props {
  visible: boolean;
  courseId: string;
  initialType: ClassworkType;
  topics: Topic[];
  themeColor: string;
  onClose: () => void;
}

const DUE_PRESETS = [
  { label: 'No due date', offset: null },
  { label: 'Tomorrow', offset: 1 },
  { label: 'In 3 days', offset: 3 },
  { label: 'Next week', offset: 7 },
];

export const CreateClassworkModal: React.FC<Props> = ({
  visible,
  courseId,
  initialType,
  topics,
  themeColor,
  onClose,
}) => {
  const { createClasswork } = useClassroom();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [pointsText, setPointsText] = useState('100');
  const [duePresetIdx, setDuePresetIdx] = useState(1);
  const [selectedTopicId, setSelectedTopicId] = useState<string | undefined>(topics[0]?.id);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [attachSheetOpen, setAttachSheetOpen] = useState(false);

  const reset = () => {
    setTitle('');
    setDescription('');
    setPointsText('100');
    setDuePresetIdx(1);
    setAttachments([]);
  };

  const handleSubmit = () => {
    if (!title.trim()) {
      Alert.alert('Title required', 'Please enter a title.');
      return;
    }
    const preset = DUE_PRESETS[duePresetIdx];
    const parsedPoints = parseInt(pointsText, 10);

    createClasswork({
      courseId,
      topicId: selectedTopicId,
      type: initialType,
      title,
      description,
      points:
        initialType === 'material'
          ? undefined
          : isNaN(parsedPoints)
          ? undefined
          : parsedPoints,
      dueDate:
        initialType === 'material' || preset.offset === null
          ? undefined
          : daysFromNowISO(preset.offset, 23, 59),
      attachments,
    });
    reset();
    onClose();
  };

  const labelMap: Record<ClassworkType, string> = {
    assignment: 'Assignment',
    quiz: 'Quiz assignment',
    question: 'Question',
    material: 'Material',
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
            <MaterialIcons name="close" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{labelMap[initialType]}</Text>
          <TouchableOpacity onPress={() => setAttachSheetOpen(true)} style={styles.iconBtn}>
            <MaterialIcons name="attach-file" size={22} color={COLORS.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={!title.trim()}
            style={[
              styles.postBtn,
              { backgroundColor: title.trim() ? themeColor : '#BDC1C6' },
            ]}
          >
            <Text style={styles.postBtnText}>
              {initialType === 'material' ? 'Post' : 'Assign'}
            </Text>
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.body}>
            <TextInput
              style={styles.titleInput}
              placeholder="Title (required)"
              placeholderTextColor={COLORS.textTertiary}
              value={title}
              onChangeText={setTitle}
              autoFocus
            />
            <TextInput
              style={styles.descInput}
              placeholder="Description (optional)"
              placeholderTextColor={COLORS.textTertiary}
              value={description}
              onChangeText={setDescription}
              multiline
              textAlignVertical="top"
            />

            {initialType !== 'material' && (
              <>
                <View style={styles.rowField}>
                  <MaterialIcons name="stars" size={20} color={COLORS.textSecondary} />
                  <Text style={styles.rowLabel}>Points</Text>
                  <TextInput
                    style={styles.pointsInput}
                    value={pointsText}
                    onChangeText={setPointsText}
                    keyboardType="numeric"
                    placeholder="Ungraded"
                  />
                </View>

                <View style={styles.sectionBlock}>
                  <Text style={styles.sectionLabel}>Due date</Text>
                  <View style={styles.chipRow}>
                    {DUE_PRESETS.map((p, idx) => {
                      const active = idx === duePresetIdx;
                      return (
                        <TouchableOpacity
                          key={p.label}
                          onPress={() => setDuePresetIdx(idx)}
                          style={[
                            styles.chip,
                            active && { backgroundColor: themeColor, borderColor: themeColor },
                          ]}
                        >
                          <Text style={[styles.chipText, active && { color: '#FFFFFF' }]}>
                            {p.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              </>
            )}

            {topics.length > 0 && (
              <View style={styles.sectionBlock}>
                <Text style={styles.sectionLabel}>Topic</Text>
                <View style={styles.chipRow}>
                  <TouchableOpacity
                    onPress={() => setSelectedTopicId(undefined)}
                    style={[
                      styles.chip,
                      !selectedTopicId && {
                        backgroundColor: themeColor,
                        borderColor: themeColor,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, !selectedTopicId && { color: '#FFFFFF' }]}>
                      No topic
                    </Text>
                  </TouchableOpacity>
                  {topics.map((t) => {
                    const active = selectedTopicId === t.id;
                    return (
                      <TouchableOpacity
                        key={t.id}
                        onPress={() => setSelectedTopicId(t.id)}
                        style={[
                          styles.chip,
                          active && { backgroundColor: themeColor, borderColor: themeColor },
                        ]}
                      >
                        <Text style={[styles.chipText, active && { color: '#FFFFFF' }]}>
                          {t.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {attachments.length > 0 && (
              <View style={styles.sectionBlock}>
                <Text style={styles.sectionLabel}>Attachments</Text>
                {attachments.map((att) => (
                  <AttachmentChip
                    key={att.id}
                    attachment={att}
                    onRemove={() =>
                      setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                    }
                  />
                ))}
              </View>
            )}

            <TouchableOpacity
              style={styles.addAttachBtn}
              onPress={() => setAttachSheetOpen(true)}
            >
              <MaterialIcons name="attach-file" size={18} color={themeColor} />
              <Text style={[styles.addAttachText, { color: themeColor }]}>Add attachment</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>

        <AddAttachmentSheet
          visible={attachSheetOpen}
          title="Attach to post"
          onClose={() => setAttachSheetOpen(false)}
          onAddAttachment={(att) => setAttachments((prev) => [...prev, att])}
        />
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  iconBtn: {
    padding: 8,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '500',
    color: COLORS.textPrimary,
    marginLeft: 6,
  },
  postBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    marginLeft: 4,
  },
  postBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  body: {
    padding: 18,
  },
  titleInput: {
    fontSize: 18,
    color: COLORS.textPrimary,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingVertical: 12,
    marginBottom: 14,
  },
  descInput: {
    fontSize: 15,
    color: COLORS.textPrimary,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingVertical: 10,
    minHeight: 90,
    marginBottom: 18,
  },
  rowField: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    marginBottom: 16,
  },
  rowLabel: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
    marginLeft: 12,
  },
  pointsInput: {
    width: 90,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    textAlign: 'right',
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  sectionBlock: {
    marginBottom: 18,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 10,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  chipText: {
    fontSize: 13,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  addAttachBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    gap: 6,
  },
  addAttachText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
