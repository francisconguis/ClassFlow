import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useClassroom } from '../context/ClassroomContext';
import { useAuth } from '../context/AuthContext';
import { AppScreen, Course } from '../types/classroom';
import { COLORS, COURSE_THEMES } from '../theme/classroomTheme';
import { Avatar } from '../components/Avatar';
import { CourseBannerPattern } from '../components/CourseBannerPattern';
import {
  CreateClassModal,
  CreateOrJoinActionSheet,
  JoinClassModal,
} from '../components/CourseActionModals';
import { formatDueDate, getSubmissionBadge } from '../utils/dateUtils';
import { showConfirm, showNotice } from '../utils/confirmAlert';

interface Props {
  onOpenDrawer: () => void;
  onNavigate: (screen: AppScreen) => void;
}

export const HomeScreen: React.FC<Props> = ({ onOpenDrawer, onNavigate }) => {
  const {
    currentUser,
    courses,
    classwork,
    unreadNotificationCount,
    archiveCourse,
    unenrollCourse,
    resetDemoData,
  } = useClassroom();
  const { signOut, isCloudEnabled } = useAuth();

  const [fabSheetOpen, setFabSheetOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [menuCourse, setMenuCourse] = useState<Course | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const activeCourses = useMemo(() => courses.filter((c) => !c.archived), [courses]);

  // Compute "This week" summary (exact Google Classroom Home top widget)
  const todoSummary = useMemo(() => {
    let assigned = 0;
    let missing = 0;
    const enrolledIds = new Set(
      activeCourses.filter((c) => c.role === 'student').map((c) => c.id)
    );
    for (const cw of classwork) {
      if (!enrolledIds.has(cw.courseId) || cw.type === 'material') continue;
      const badge = getSubmissionBadge(cw, cw.submissions[currentUser.id]);
      if (badge.isMissing) missing += 1;
      else if (!badge.isSubmitted) assigned += 1;
    }
    return { assigned, missing };
  }, [activeCourses, classwork, currentUser.id]);

  const getNextDueItem = (courseId: string) => {
    const items = classwork
      .filter((cw) => cw.courseId === courseId && cw.type !== 'material' && cw.dueDate)
      .filter((cw) => {
        const sub = cw.submissions[currentUser.id];
        return !sub || sub.state === 'assigned';
      })
      .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime());
    return items[0];
  };

  const handleCopyCode = async (course: Course) => {
    try {
      await Clipboard.setStringAsync(course.code);
    } catch {
      // ignore
    }
    setMenuCourse(null);
    showToast(`Class code "${course.code}" copied`);
  };

  const handleUnenroll = (course: Course) => {
    setMenuCourse(null);
    showConfirm(
      `Unenroll from ${course.name}?`,
      'You will be removed from this class. Your files will remain in Classroom folders.',
      'Unenroll',
      () => unenrollCourse(course.id),
      true
    );
  };

  const handleArchive = (course: Course) => {
    setMenuCourse(null);
    archiveCourse(course.id, true);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Authentic Google Classroom App Bar */}
      <View style={styles.appBar}>
        <TouchableOpacity onPress={onOpenDrawer} style={styles.iconBtn}>
          <MaterialIcons name="menu" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
        <View style={styles.brandWrap}>
          <Text style={styles.brandPrimary}>Class</Text>
          <Text style={styles.brandSecondary}>Flow</Text>
        </View>
        <TouchableOpacity
          onPress={() => onNavigate({ name: 'notifications' })}
          style={styles.bellBtn}
          accessibilityLabel="Notifications"
        >
          <MaterialIcons
            name={unreadNotificationCount > 0 ? 'notifications' : 'notifications-none'}
            size={24}
            color={unreadNotificationCount > 0 ? COLORS.googleBlue : COLORS.textSecondary}
          />
          {unreadNotificationCount > 0 && (
            <View style={styles.bellBadge}>
              <Text style={styles.bellBadgeText}>
                {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setAccountModalOpen(true)} style={styles.avatarBtn}>
          <Avatar name={currentUser.name} color={currentUser.avatarColor} size={32} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* "This week" To-do Summary Card */}
        <TouchableOpacity
          style={styles.thisWeekCard}
          activeOpacity={0.8}
          onPress={() => onNavigate({ name: 'todo' })}
        >
          <View style={styles.thisWeekHeader}>
            <Text style={styles.thisWeekTitle}>This week</Text>
            <Text style={styles.viewTodoLink}>View to-do list</Text>
          </View>
          <View style={styles.thisWeekStats}>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{todoSummary.assigned}</Text>
              <Text style={styles.statLabel}>Assigned</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text
                style={[
                  styles.statNum,
                  todoSummary.missing > 0 && { color: COLORS.googleRed },
                ]}
              >
                {todoSummary.missing}
              </Text>
              <Text style={styles.statLabel}>Missing</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Course Cards */}
        {activeCourses.length === 0 ? (
          <View style={styles.emptyWrap}>
            <MaterialIcons name="school" size={56} color={COLORS.border} />
            <Text style={styles.emptyTitle}>No classes yet</Text>
            <Text style={styles.emptySub}>
              Tap the + button below to create or join a class.
            </Text>
          </View>
        ) : (
          activeCourses.map((course) => {
            const theme = COURSE_THEMES[course.theme];
            const nextDue = course.role === 'student' ? getNextDueItem(course.id) : undefined;
            return (
              <TouchableOpacity
                key={course.id}
                style={styles.courseCard}
                activeOpacity={0.88}
                onPress={() => onNavigate({ name: 'course', courseId: course.id })}
              >
                {/* Illustrated Banner */}
                <View style={styles.banner}>
                  <CourseBannerPattern theme={theme} />
                  <View style={styles.bannerTopRow}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={styles.courseTitle} numberOfLines={1}>
                        {course.name}
                      </Text>
                      <Text style={styles.courseSection} numberOfLines={1}>
                        {course.section}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => setMenuCourse(course)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      style={styles.cardMenuBtn}
                    >
                      <MaterialIcons name="more-vert" size={22} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.bannerFooter}>
                    <Text style={styles.teacherLabel} numberOfLines={1}>
                      {course.role === 'teacher'
                        ? `${course.students.length} students • Teaching`
                        : course.teachers[0]?.name || 'Instructor'}
                    </Text>
                  </View>
                </View>

                {/* Card Body (Upcoming Due Preview, just like Classroom mobile) */}
                {nextDue && (
                  <TouchableOpacity
                    style={styles.duePreview}
                    onPress={() =>
                      onNavigate({
                        name: 'assignment',
                        courseId: course.id,
                        classworkId: nextDue.id,
                      })
                    }
                  >
                    <Text style={styles.duePreviewDate}>{formatDueDate(nextDue.dueDate)}</Text>
                    <Text style={styles.duePreviewTitle} numberOfLines={1}>
                      {nextDue.title}
                    </Text>
                  </TouchableOpacity>
                )}
              </TouchableOpacity>
            );
          })
        )}

        <View style={{ height: 90 }} />
      </ScrollView>

      {/* Authentic Google Classroom Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.85}
        onPress={() => setFabSheetOpen(true)}
      >
        <MaterialIcons name="add" size={28} color={COLORS.googleBlue} />
      </TouchableOpacity>

      {!!toastMessage && (
        <View style={styles.toastBar} pointerEvents="none">
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      {/* Modals */}
      <CreateOrJoinActionSheet
        visible={fabSheetOpen}
        onClose={() => setFabSheetOpen(false)}
        onSelectCreate={() => setCreateOpen(true)}
        onSelectJoin={() => setJoinOpen(true)}
      />
      <CreateClassModal
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(courseId) => onNavigate({ name: 'course', courseId })}
      />
      <JoinClassModal
        visible={joinOpen}
        onClose={() => setJoinOpen(false)}
        onJoined={(courseId) => onNavigate({ name: 'course', courseId })}
      />

      {/* Course Card Overflow Menu */}
      <Modal
        visible={!!menuCourse}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuCourse(null)}
      >
        <View style={styles.menuOverlay}>
          <TouchableOpacity
            style={styles.menuBackdrop}
            activeOpacity={1}
            onPress={() => setMenuCourse(null)}
          />
          {menuCourse && (
            <View style={styles.menuSheet}>
              <Text style={styles.menuTitle} numberOfLines={1}>
                {menuCourse.name}
              </Text>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => handleCopyCode(menuCourse)}
              >
                <MaterialIcons name="content-copy" size={20} color={COLORS.textSecondary} />
                <Text style={styles.menuItemText}>Copy class code ({menuCourse.code})</Text>
              </TouchableOpacity>
              {menuCourse.role === 'teacher' ? (
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => handleArchive(menuCourse)}
                >
                  <MaterialIcons name="archive" size={20} color={COLORS.textSecondary} />
                  <Text style={styles.menuItemText}>Archive</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => handleUnenroll(menuCourse)}
                >
                  <MaterialIcons name="exit-to-app" size={20} color={COLORS.googleRed} />
                  <Text style={[styles.menuItemText, { color: COLORS.googleRed }]}>Unenroll</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </Modal>

      {/* Account Switcher / Reset Demo Data Modal */}
      <Modal
        visible={accountModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setAccountModalOpen(false)}
      >
        <View style={styles.accountOverlay}>
          <TouchableOpacity
            style={styles.menuBackdrop}
            activeOpacity={1}
            onPress={() => setAccountModalOpen(false)}
          />
          <View style={styles.accountDialog}>
            <View style={styles.accountDialogHeader}>
              <TouchableOpacity onPress={() => setAccountModalOpen(false)}>
                <MaterialIcons name="close" size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
              <Text style={styles.brandPrimarySmall}>
                Class<Text style={{ color: COLORS.textPrimary }}>Flow</Text>
              </Text>
              <View style={{ width: 22 }} />
            </View>

            <View style={styles.accountProfileRow}>
              <Avatar name={currentUser.name} color={currentUser.avatarColor} size={46} />
              <View style={{ marginLeft: 14, flex: 1 }}>
                <Text style={styles.profileName}>{currentUser.name}</Text>
                <Text style={styles.profileEmail}>{currentUser.email}</Text>
                <Text style={styles.profileRole}>
                  {isCloudEnabled ? 'Synced with Google Cloud' : 'Offline Demo Mode'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.dialogAction}
              onPress={() => {
                setAccountModalOpen(false);
                onNavigate({ name: 'settings' });
              }}
            >
              <MaterialIcons name="settings" size={20} color={COLORS.textSecondary} />
              <Text style={styles.dialogActionText}>Classroom settings</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dialogAction}
              onPress={() => {
                setAccountModalOpen(false);
                signOut();
              }}
            >
              <MaterialIcons name="logout" size={20} color={COLORS.textSecondary} />
              <Text style={styles.dialogActionText}>Sign out / Switch account</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dialogAction}
              onPress={() => {
                showConfirm(
                  'Reset demo data?',
                  'This restores all default courses, assignments, and submissions.',
                  'Reset',
                  async () => {
                    await resetDemoData();
                    setAccountModalOpen(false);
                  },
                  true
                );
              }}
            >
              <MaterialIcons name="restart-alt" size={20} color={COLORS.googleRed} />
              <Text style={[styles.dialogActionText, { color: COLORS.googleRed }]}>
                Reset demo data
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    backgroundColor: COLORS.surface,
  },
  iconBtn: {
    padding: 8,
  },
  brandWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 6,
  },
  brandPrimary: {
    fontSize: 21,
    fontWeight: '700',
    color: COLORS.googleBlue,
    letterSpacing: -0.4,
  },
  brandSecondary: {
    fontSize: 21,
    fontWeight: '500',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  avatarBtn: {
    padding: 6,
    marginRight: 4,
  },
  bellBtn: {
    padding: 8,
    marginRight: 2,
    position: 'relative',
  },
  bellBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: COLORS.googleRed,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  bellBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  scrollContent: {
    padding: 12,
  },
  thisWeekCard: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 14,
    marginBottom: 14,
    backgroundColor: COLORS.surface,
  },
  thisWeekHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  thisWeekTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  viewTodoLink: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.googleBlue,
  },
  thisWeekStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  statNum: {
    fontSize: 22,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  statLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: COLORS.borderLight,
    marginHorizontal: 14,
  },
  courseCard: {
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    backgroundColor: COLORS.surface,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
  },
  banner: {
    height: 124,
    padding: 16,
    justifyContent: 'space-between',
  },
  bannerTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  courseTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  courseSection: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.92)',
    marginTop: 2,
  },
  cardMenuBtn: {
    padding: 2,
  },
  bannerFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  teacherLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.92)',
    fontWeight: '500',
  },
  duePreview: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  duePreviewDate: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  duePreviewTitle: {
    fontSize: 14,
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.24,
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 72,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: 12,
  },
  emptySub: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  menuOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  menuBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: COLORS.scrim,
  },
  menuSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 16,
    paddingBottom: 28,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    paddingHorizontal: 20,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  menuItemText: {
    fontSize: 15,
    color: COLORS.textPrimary,
    marginLeft: 16,
  },
  accountOverlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  accountDialog: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    elevation: 10,
  },
  accountDialogHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  brandPrimarySmall: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.googleBlue,
  },
  accountProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    marginBottom: 8,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  profileEmail: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  profileRole: {
    fontSize: 12,
    color: COLORS.googleBlue,
    marginTop: 2,
    fontWeight: '500',
  },
  dialogAction: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 6,
  },
  dialogActionText: {
    fontSize: 15,
    color: COLORS.textPrimary,
    marginLeft: 14,
  },
  toastBar: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 92,
    backgroundColor: '#323232',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    elevation: 10,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
});
