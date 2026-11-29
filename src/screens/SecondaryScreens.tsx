import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useClassroom } from '../context/ClassroomContext';
import { Attachment } from '../types/classroom';
import { COLORS, COURSE_THEMES } from '../theme/classroomTheme';
import { CourseBannerPattern } from '../components/CourseBannerPattern';
import { AttachmentChip } from '../components/AttachmentChip';
import { AttachmentPreviewModal } from '../components/AttachmentPreviewModal';
import { Avatar } from '../components/Avatar';

export const ArchivedClassesScreen: React.FC<{ onOpenDrawer: () => void }> = ({
  onOpenDrawer,
}) => {
  const { courses, archiveCourse, deleteCourse } = useClassroom();
  const archived = courses.filter((c) => c.archived);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onOpenDrawer} style={styles.iconBtn}>
          <MaterialIcons name="menu" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Archived classes</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 12 }}>
        {archived.length === 0 ? (
          <View style={styles.emptyWrap}>
            <MaterialIcons name="archive" size={50} color={COLORS.border} />
            <Text style={styles.emptyText}>No archived classes</Text>
          </View>
        ) : (
          archived.map((c) => {
            const theme = COURSE_THEMES[c.theme];
            return (
              <View key={c.id} style={styles.archivedCard}>
                <View style={styles.archivedBanner}>
                  <CourseBannerPattern theme={theme} />
                  <Text style={styles.archivedTitle}>{c.name}</Text>
                  <Text style={styles.archivedSection}>{c.section}</Text>
                </View>
                <View style={styles.archivedActions}>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => archiveCourse(c.id, false)}
                  >
                    <Text style={[styles.actionBtnText, { color: COLORS.googleBlue }]}>Restore</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() =>
                      Alert.alert('Delete class?', 'This cannot be undone.', [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Delete',
                          style: 'destructive',
                          onPress: () => deleteCourse(c.id),
                        },
                      ])
                    }
                  >
                    <Text style={[styles.actionBtnText, { color: COLORS.googleRed }]}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export const ClassroomFoldersScreen: React.FC<{ onOpenDrawer: () => void }> = ({
  onOpenDrawer,
}) => {
  const { currentUser, courses, classwork } = useClassroom();
  const [preview, setPreview] = useState<Attachment | null>(null);

  const grouped = useMemo(() => {
    return courses
      .map((c) => {
        const files: Attachment[] = [];
        for (const cw of classwork) {
          if (cw.courseId !== c.id) continue;
          files.push(...cw.attachments);
          const mySub = cw.submissions[currentUser.id];
          if (mySub) files.push(...mySub.attachments);
        }
        return { course: c, files };
      })
      .filter((g) => g.files.length > 0);
  }, [courses, classwork, currentUser.id]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onOpenDrawer} style={styles.iconBtn}>
          <MaterialIcons name="menu" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Classroom folders</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {grouped.length === 0 ? (
          <View style={styles.emptyWrap}>
            <MaterialIcons name="folder-open" size={50} color={COLORS.border} />
            <Text style={styles.emptyText}>No uploaded files yet</Text>
          </View>
        ) : (
          grouped.map(({ course, files }) => (
            <View key={course.id} style={{ marginBottom: 20 }}>
              <View style={styles.folderHeader}>
                <MaterialIcons
                  name="folder"
                  size={20}
                  color={COURSE_THEMES[course.theme].primary}
                />
                <Text style={styles.folderName}>{course.name}</Text>
              </View>
              {files.map((f) => (
                <AttachmentChip
                  key={f.id}
                  attachment={f}
                  onPress={() => setPreview(f)}
                />
              ))}
            </View>
          ))
        )}
      </ScrollView>

      <AttachmentPreviewModal attachment={preview} onClose={() => setPreview(null)} />
    </SafeAreaView>
  );
};

export const SettingsScreen: React.FC<{ onOpenDrawer: () => void }> = ({ onOpenDrawer }) => {
  const { currentUser, resetDemoData } = useClassroom();
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [dueReminders, setDueReminders] = useState(true);
  const [commentNotifs, setCommentNotifs] = useState(true);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onOpenDrawer} style={styles.iconBtn}>
          <MaterialIcons name="menu" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <View style={styles.profileCard}>
          <Avatar name={currentUser.name} color={currentUser.avatarColor} size={48} />
          <View style={{ marginLeft: 14 }}>
            <Text style={styles.profileName}>{currentUser.name}</Text>
            <Text style={styles.profileEmail}>{currentUser.email}</Text>
          </View>
        </View>

        <Text style={styles.sectionHeading}>Notifications</Text>
        <ToggleRow
          label="Email notifications"
          value={emailNotifs}
          onChange={setEmailNotifs}
        />
        <ToggleRow
          label="Due-date reminders"
          value={dueReminders}
          onChange={setDueReminders}
        />
        <ToggleRow
          label="Comments on your posts"
          value={commentNotifs}
          onChange={setCommentNotifs}
        />

        <Text style={[styles.sectionHeading, { marginTop: 24 }]}>Data</Text>
        <TouchableOpacity
          style={styles.resetRow}
          onPress={() =>
            Alert.alert(
              'Reset demo data?',
              'All local changes will be reset to the initial Google Classroom demo courses.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Reset',
                  style: 'destructive',
                  onPress: () => resetDemoData(),
                },
              ]
            )
          }
        >
          <MaterialIcons name="restart-alt" size={22} color={COLORS.googleRed} />
          <Text style={styles.resetText}>Reset Classroom demo data</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const ToggleRow: React.FC<{
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}> = ({ label, value, onChange }) => (
  <View style={styles.toggleRow}>
    <Text style={styles.toggleLabel}>{label}</Text>
    <Switch
      value={value}
      onValueChange={onChange}
      trackColor={{ false: '#DADCE0', true: '#A8C7FA' }}
      thumbColor={value ? COLORS.googleBlue : '#F1F3F4'}
    />
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  iconBtn: {
    padding: 8,
  },
  topBarTitle: {
    fontSize: 19,
    fontWeight: '500',
    color: COLORS.textPrimary,
    marginLeft: 8,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 72,
  },
  emptyText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    marginTop: 10,
  },
  archivedCard: {
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: 14,
    backgroundColor: COLORS.surface,
  },
  archivedBanner: {
    height: 96,
    padding: 16,
    justifyContent: 'flex-end',
  },
  archivedTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  archivedSection: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 2,
  },
  archivedActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 12,
  },
  actionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  folderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  folderName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceVariant,
    marginBottom: 22,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  profileEmail: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.googleBlue,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  toggleLabel: {
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  resetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
  },
  resetText: {
    fontSize: 15,
    color: COLORS.googleRed,
    fontWeight: '500',
  },
});
