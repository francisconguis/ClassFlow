import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  LayoutAnimation,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useClassroom } from '../context/ClassroomContext';
import { Attachment, StudentSubmission } from '../types/classroom';
import { COLORS, COURSE_THEMES } from '../theme/classroomTheme';
import { Avatar } from '../components/Avatar';
import { AttachmentChip } from '../components/AttachmentChip';
import { AttachmentPreviewModal } from '../components/AttachmentPreviewModal';
import { AddAttachmentSheet } from '../components/AddAttachmentSheet';
import { CreateClassworkModal } from '../components/CreateClassworkModal';
import { formatDueDate, formatShortDate, getSubmissionBadge } from '../utils/dateUtils';
import { showConfirm, showNotice } from '../utils/confirmAlert';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface Props {
  courseId: string;
  classworkId: string;
  onBack: () => void;
}

export const AssignmentDetailScreen: React.FC<Props> = ({
  courseId,
  classworkId,
  onBack,
}) => {
  const {
    currentUser,
    courses,
    topics,
    classwork,
    deleteClasswork,
    addClassworkComment,
    addSubmissionAttachment,
    removeSubmissionAttachment,
    turnInWork,
    unsubmitWork,
    addPrivateComment,
    answerQuestion,
    gradeAndReturnSubmission,
  } = useClassroom();

  const course = courses.find((c) => c.id === courseId);
  const item = classwork.find((cw) => cw.id === classworkId);

  const [teacherTab, setTeacherTab] = useState<'instructions' | 'student_work'>('instructions');
  const [workExpanded, setWorkExpanded] = useState(false);
  const [addWorkOpen, setAddWorkOpen] = useState(false);
  const [previewAttachment, setPreviewAttachment] = useState<Attachment | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [teacherMenuOpen, setTeacherMenuOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  // Class comments modal
  const [classCommentsOpen, setClassCommentsOpen] = useState(false);
  const [classCommentDraft, setClassCommentDraft] = useState('');

  // Private comment draft (student)
  const [privateCommentDraft, setPrivateCommentDraft] = useState('');

  // Question choice selection
  const [selectedChoice, setSelectedChoice] = useState<string>('');

  // Teacher grading modal
  const [gradingStudentId, setGradingStudentId] = useState<string | null>(null);
  const [gradeInput, setGradeInput] = useState('');
  const [teacherPrivateDraft, setTeacherPrivateDraft] = useState('');

  const mySubmission: StudentSubmission | undefined = item?.submissions[currentUser.id];
  const myAttachments = mySubmission?.attachments ?? [];
  const myPrivateComments = mySubmission?.privateComments ?? [];

  const studentSubsList = useMemo(() => {
    if (!item || !course) return [];
    return course.students.map((s) => {
      return (
        item.submissions[s.id] ?? {
          studentId: s.id,
          studentName: s.name,
          studentAvatarColor: s.avatarColor,
          state: 'assigned' as const,
          attachments: [],
          privateComments: [],
        }
      );
    });
  }, [item, course]);

  if (!course || !item) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={onBack} style={styles.iconBtn}>
            <MaterialIcons name="arrow-back" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>Assignment not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const theme = COURSE_THEMES[course.theme];
  const isTeacher = course.role === 'teacher';
  const isMaterial = item.type === 'material';
  const isQuestion = item.type === 'question';
  const badge = !isMaterial ? getSubmissionBadge(item, mySubmission) : null;
  const isSubmitted = badge?.isSubmitted ?? false;

  const toggleWorkSheet = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setWorkExpanded((v) => !v);
  };

  const handleTurnInPress = () => {
    turnInWork(item.id);
    showToast(myAttachments.length > 0 ? 'Work turned in' : 'Marked as done');
  };

  const handleUnsubmitPress = () => {
    unsubmitWork(item.id);
    showToast('Work unsubmitted');
  };

  const handleSendPrivateComment = () => {
    if (!privateCommentDraft.trim()) return;
    addPrivateComment(item.id, currentUser.id, privateCommentDraft);
    setPrivateCommentDraft('');
  };

  const handleOpenGrading = (sub: StudentSubmission) => {
    setGradingStudentId(sub.studentId);
    setGradeInput(sub.grade !== undefined ? String(sub.grade) : '');
    setTeacherPrivateDraft('');
  };

  const gradingSub = gradingStudentId
    ? studentSubsList.find((s) => s.studentId === gradingStudentId)
    : undefined;

  const handleReturnGrade = () => {
    if (!gradingSub) return;
    const numeric = parseFloat(gradeInput);
    if (isNaN(numeric) || numeric < 0) {
      showNotice('Invalid grade', 'Please enter a valid numeric grade.');
      return;
    }
    gradeAndReturnSubmission(item.id, gradingSub.studentId, numeric);
    setGradingStudentId(null);
    showToast(
      `Returned ${numeric}${item.points ? `/${item.points}` : ''} to ${gradingSub.studentName}`
    );
  };

  const turnedInCount = studentSubsList.filter(
    (s) => s.state === 'turned_in' || s.state === 'turned_in_late'
  ).length;
  const gradedCount = studentSubsList.filter((s) => s.state === 'graded').length;
  const assignedCount = studentSubsList.length - turnedInCount - gradedCount;

  const myAnswer = item.studentAnswers?.[currentUser.id];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onBack} style={styles.iconBtn}>
          <MaterialIcons name="arrow-back" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle} numberOfLines={1}>
          {isTeacher ? item.title : ''}
        </Text>
        {isTeacher && (
          <TouchableOpacity onPress={() => setTeacherMenuOpen(true)} style={styles.iconBtn}>
            <MaterialIcons name="more-vert" size={23} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Teacher 2-Tab Bar: Instructions | Student work */}
      {isTeacher && !isMaterial && (
        <View style={styles.teacherTabBar}>
          <TouchableOpacity
            style={[
              styles.teacherTab,
              teacherTab === 'instructions' && { borderBottomColor: theme.primary },
            ]}
            onPress={() => setTeacherTab('instructions')}
          >
            <Text
              style={[
                styles.teacherTabText,
                teacherTab === 'instructions' && { color: theme.primary, fontWeight: '600' },
              ]}
            >
              Instructions
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.teacherTab,
              teacherTab === 'student_work' && { borderBottomColor: theme.primary },
            ]}
            onPress={() => setTeacherTab('student_work')}
          >
            <Text
              style={[
                styles.teacherTabText,
                teacherTab === 'student_work' && { color: theme.primary, fontWeight: '600' },
              ]}
            >
              Student work
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* MAIN CONTENT */}
      {!isTeacher || teacherTab === 'instructions' || isMaterial ? (
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            !isTeacher && !isMaterial && !isQuestion && { paddingBottom: 110 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {!isMaterial && (
            <Text style={styles.dueText}>{formatDueDate(item.dueDate)}</Text>
          )}
          <Text style={[styles.title, { color: theme.primary }]}>{item.title}</Text>

          {!isMaterial && (
            <Text style={styles.pointsText}>
              {badge?.isGraded && mySubmission?.grade !== undefined && item.points
                ? `${mySubmission.grade}/${item.points} points`
                : item.points !== undefined
                ? `${item.points} points`
                : 'Ungraded'}
            </Text>
          )}

          {/* Add Class Comment Row */}
          <TouchableOpacity
            style={styles.classCommentTrigger}
            onPress={() => setClassCommentsOpen(true)}
          >
            <MaterialIcons name="people-outline" size={20} color={COLORS.textSecondary} />
            <Text style={styles.classCommentTriggerText}>
              {item.classComments.length > 0
                ? `${item.classComments.length} class comment${
                    item.classComments.length > 1 ? 's' : ''
                  }`
                : 'Add class comment'}
            </Text>
          </TouchableOpacity>

          <View style={[styles.themeDivider, { backgroundColor: theme.primary }]} />

          {/* Instructions */}
          {!!item.description && (
            <Text style={styles.description}>{item.description}</Text>
          )}

          {/* Teacher Attachments */}
          {item.attachments.length > 0 && (
            <View style={styles.attachmentsSection}>
              <Text style={styles.sectionHeading}>Attachments</Text>
              {item.attachments.map((att) => (
                <AttachmentChip
                  key={att.id}
                  attachment={att}
                  onPress={() => setPreviewAttachment(att)}
                />
              ))}
            </View>
          )}

          {/* Question Answering UI (Student) */}
          {isQuestion && !isTeacher && item.questionChoices && (
            <View style={styles.questionBox}>
              <View style={styles.questionHeader}>
                <Text style={styles.sectionHeading}>Your answer</Text>
                {badge && (
                  <Text style={[styles.badgeText, { color: badge.color }]}>{badge.label}</Text>
                )}
              </View>
              {item.questionChoices.map((choice) => {
                const chosen = (myAnswer ?? selectedChoice) === choice;
                return (
                  <TouchableOpacity
                    key={choice}
                    disabled={!!myAnswer}
                    style={[
                      styles.choiceRow,
                      chosen && { borderColor: theme.primary, backgroundColor: theme.light },
                    ]}
                    onPress={() => setSelectedChoice(choice)}
                  >
                    <MaterialIcons
                      name={chosen ? 'radio-button-checked' : 'radio-button-unchecked'}
                      size={20}
                      color={chosen ? theme.primary : COLORS.textSecondary}
                    />
                    <Text style={styles.choiceText}>{choice}</Text>
                  </TouchableOpacity>
                );
              })}
              {!myAnswer && (
                <TouchableOpacity
                  disabled={!selectedChoice}
                  onPress={() => answerQuestion(item.id, selectedChoice)}
                  style={[
                    styles.turnInBtn,
                    {
                      backgroundColor: selectedChoice ? theme.primary : '#BDC1C6',
                      marginTop: 12,
                    },
                  ]}
                >
                  <Text style={styles.turnInBtnText}>Turn in</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </ScrollView>
      ) : (
        /* TEACHER: STUDENT WORK TAB */
        <ScrollView contentContainerStyle={styles.studentWorkScroll}>
          <View style={styles.statsRow}>
            <View style={styles.statCol}>
              <Text style={styles.statBigNum}>{turnedInCount}</Text>
              <Text style={styles.statSub}>Turned in</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCol}>
              <Text style={styles.statBigNum}>{assignedCount}</Text>
              <Text style={styles.statSub}>Assigned</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCol}>
              <Text style={styles.statBigNum}>{gradedCount}</Text>
              <Text style={styles.statSub}>Graded</Text>
            </View>
          </View>

          <Text style={styles.studentListHeading}>All students</Text>
          {studentSubsList.map((sub) => {
            const sb = getSubmissionBadge(item, sub);
            return (
              <TouchableOpacity
                key={sub.studentId}
                style={styles.studentRow}
                onPress={() => handleOpenGrading(sub)}
              >
                <Avatar name={sub.studentName} color={sub.studentAvatarColor} size={38} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.studentName}>{sub.studentName}</Text>
                  <Text style={styles.studentMeta}>
                    {sub.attachments.length} attachment
                    {sub.attachments.length === 1 ? '' : 's'}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.studentBadge, { color: sb.color }]}>{sb.label}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* SIGNATURE GOOGLE CLASSROOM "YOUR WORK" SLIDE-UP BOTTOM SHEET (Student) */}
      {!isTeacher && !isMaterial && !isQuestion && badge && (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.yourWorkContainer}
        >
          <SafeAreaView edges={['bottom']} style={styles.yourWorkSheet}>
            {/* Drag / Tap Header */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={toggleWorkSheet}
              style={styles.yourWorkHeader}
            >
              <MaterialIcons
                name={workExpanded ? 'keyboard-arrow-down' : 'keyboard-arrow-up'}
                size={24}
                color={COLORS.textSecondary}
                style={styles.chevron}
              />
              <View style={styles.yourWorkTitleRow}>
                <Text style={styles.yourWorkTitle}>Your work</Text>
                <Text style={[styles.yourWorkStatus, { color: badge.color }]}>
                  {badge.label}
                </Text>
              </View>
            </TouchableOpacity>

            {/* Expanded Body */}
            {workExpanded && (
              <ScrollView
                style={styles.yourWorkScroll}
                contentContainerStyle={{ paddingBottom: 12 }}
                showsVerticalScrollIndicator={false}
              >
                {/* Attachments */}
                {myAttachments.length === 0 ? (
                  <Text style={styles.noAttachmentsHint}>
                    You have no attachments yet. Tap &quot;+ Add work&quot; to attach files, photos, links, or a doc.
                  </Text>
                ) : (
                  <View style={{ marginBottom: 10 }}>
                    {myAttachments.map((att) => (
                      <AttachmentChip
                        key={att.id}
                        attachment={att}
                        onPress={() => setPreviewAttachment(att)}
                        onRemove={
                          !isSubmitted
                            ? () => removeSubmissionAttachment(item.id, att.id)
                            : undefined
                        }
                      />
                    ))}
                  </View>
                )}

                {/* + Add work button (only when not turned in) */}
                {!isSubmitted && (
                  <TouchableOpacity
                    style={[styles.addWorkBtn, { borderColor: COLORS.border }]}
                    activeOpacity={0.75}
                    onPress={() => setAddWorkOpen(true)}
                  >
                    <MaterialIcons name="add" size={20} color={theme.primary} />
                    <Text style={[styles.addWorkBtnText, { color: theme.primary }]}>
                      Add work
                    </Text>
                  </TouchableOpacity>
                )}

                {/* Primary Turn In / Mark as Done / Unsubmit Button */}
                {!isSubmitted ? (
                  <TouchableOpacity
                    style={[styles.turnInBtn, { backgroundColor: theme.primary }]}
                    activeOpacity={0.85}
                    onPress={handleTurnInPress}
                  >
                    <Text style={styles.turnInBtnText}>
                      {myAttachments.length > 0 ? 'Turn in' : 'Mark as done'}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={[styles.unsubmitBtn, { borderColor: COLORS.border }]}
                    activeOpacity={0.75}
                    onPress={handleUnsubmitPress}
                  >
                    <Text style={[styles.unsubmitBtnText, { color: theme.primary }]}>
                      {badge.isGraded ? 'Resubmit' : 'Unsubmit'}
                    </Text>
                  </TouchableOpacity>
                )}

                {/* Private Comments Section */}
                <View style={styles.privateSection}>
                  <Text style={styles.privateHeading}>Private comments</Text>
                  {myPrivateComments.map((pc) => (
                    <View key={pc.id} style={styles.commentRow}>
                      <Avatar name={pc.authorName} color={pc.authorAvatarColor} size={28} />
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <View style={styles.commentHeaderRow}>
                          <Text style={styles.commentAuthor}>{pc.authorName}</Text>
                          <Text style={styles.commentDate}>{formatShortDate(pc.createdAt)}</Text>
                        </View>
                        <Text style={styles.commentBody}>{pc.text}</Text>
                      </View>
                    </View>
                  ))}
                  <View style={styles.privateInputRow}>
                    <TextInput
                      style={styles.privateInput}
                      placeholder="Add private comment..."
                      placeholderTextColor={COLORS.textTertiary}
                      value={privateCommentDraft}
                      onChangeText={setPrivateCommentDraft}
                    />
                    <TouchableOpacity
                      onPress={handleSendPrivateComment}
                      style={styles.sendSmallBtn}
                    >
                      <MaterialIcons name="send" size={20} color={theme.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
              </ScrollView>
            )}
          </SafeAreaView>
        </KeyboardAvoidingView>
      )}

      {/* Add Work Bottom Sheet */}
      <AddAttachmentSheet
        visible={addWorkOpen}
        title="Add work"
        onClose={() => setAddWorkOpen(false)}
        onAddAttachment={(att) => {
          addSubmissionAttachment(item.id, att);
          if (!workExpanded) setWorkExpanded(true);
        }}
      />

      {/* Class Comments Modal */}
      <Modal
        visible={classCommentsOpen}
        animationType="slide"
        onRequestClose={() => setClassCommentsOpen(false)}
      >
        <SafeAreaView style={styles.container}>
          <View style={styles.topBar}>
            <TouchableOpacity onPress={() => setClassCommentsOpen(false)} style={styles.iconBtn}>
              <MaterialIcons name="arrow-back" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.topBarTitle}>Class comments</Text>
          </View>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView contentContainerStyle={{ padding: 16 }}>
              {item.classComments.length === 0 && (
                <Text style={styles.emptyCenterText}>No class comments yet.</Text>
              )}
              {item.classComments.map((c) => (
                <View key={c.id} style={styles.commentRow}>
                  <Avatar name={c.authorName} color={c.authorAvatarColor} size={32} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <View style={styles.commentHeaderRow}>
                      <Text style={styles.commentAuthor}>{c.authorName}</Text>
                      <Text style={styles.commentDate}>{formatShortDate(c.createdAt)}</Text>
                    </View>
                    <Text style={styles.commentBody}>{c.text}</Text>
                  </View>
                </View>
              ))}
            </ScrollView>
            <View style={styles.commentBar}>
              <TextInput
                style={styles.commentInput}
                placeholder="Add class comment..."
                placeholderTextColor={COLORS.textTertiary}
                value={classCommentDraft}
                onChangeText={setClassCommentDraft}
              />
              <TouchableOpacity
                onPress={() => {
                  if (classCommentDraft.trim()) {
                    addClassworkComment(item.id, classCommentDraft);
                    setClassCommentDraft('');
                  }
                }}
                style={styles.sendSmallBtn}
              >
                <MaterialIcons name="send" size={22} color={theme.primary} />
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* Teacher Grading Modal */}
      <Modal
        visible={!!gradingSub}
        animationType="slide"
        onRequestClose={() => setGradingStudentId(null)}
      >
        <SafeAreaView style={styles.container}>
          <View style={styles.topBar}>
            <TouchableOpacity onPress={() => setGradingStudentId(null)} style={styles.iconBtn}>
              <MaterialIcons name="arrow-back" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.topBarTitle} numberOfLines={1}>
              {gradingSub?.studentName}
            </Text>
            <TouchableOpacity
              onPress={handleReturnGrade}
              style={[styles.returnBtn, { backgroundColor: theme.primary }]}
            >
              <Text style={styles.returnBtnText}>Return</Text>
            </TouchableOpacity>
          </View>

          {gradingSub && (
            <KeyboardAvoidingView
              style={{ flex: 1 }}
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
              <ScrollView contentContainerStyle={{ padding: 18 }}>
                <View style={styles.gradeInputBox}>
                  <Text style={styles.gradeLabel}>Grade</Text>
                  <View style={styles.gradeScoreRow}>
                    <TextInput
                      style={styles.gradeScoreInput}
                      value={gradeInput}
                      onChangeText={setGradeInput}
                      keyboardType="numeric"
                      placeholder="0"
                    />
                    <Text style={styles.gradeMaxText}>
                      / {item.points ?? 100}
                    </Text>
                  </View>
                </View>

                <Text style={styles.sectionHeading}>Submitted attachments</Text>
                {gradingSub.attachments.length === 0 ? (
                  <Text style={styles.noAttachmentsHint}>No files attached.</Text>
                ) : (
                  gradingSub.attachments.map((att) => (
                    <AttachmentChip
                      key={att.id}
                      attachment={att}
                      onPress={() => setPreviewAttachment(att)}
                    />
                  ))
                )}

                <View style={styles.privateSection}>
                  <Text style={styles.privateHeading}>Private comments</Text>
                  {gradingSub.privateComments.map((pc) => (
                    <View key={pc.id} style={styles.commentRow}>
                      <Avatar name={pc.authorName} color={pc.authorAvatarColor} size={28} />
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <View style={styles.commentHeaderRow}>
                          <Text style={styles.commentAuthor}>{pc.authorName}</Text>
                          <Text style={styles.commentDate}>{formatShortDate(pc.createdAt)}</Text>
                        </View>
                        <Text style={styles.commentBody}>{pc.text}</Text>
                      </View>
                    </View>
                  ))}
                  <View style={styles.privateInputRow}>
                    <TextInput
                      style={styles.privateInput}
                      placeholder="Add private feedback..."
                      placeholderTextColor={COLORS.textTertiary}
                      value={teacherPrivateDraft}
                      onChangeText={setTeacherPrivateDraft}
                    />
                    <TouchableOpacity
                      onPress={() => {
                        if (teacherPrivateDraft.trim()) {
                          addPrivateComment(item.id, gradingSub.studentId, teacherPrivateDraft);
                          setTeacherPrivateDraft('');
                        }
                      }}
                      style={styles.sendSmallBtn}
                    >
                      <MaterialIcons name="send" size={20} color={theme.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
              </ScrollView>
            </KeyboardAvoidingView>
          )}
        </SafeAreaView>
      </Modal>

      <AttachmentPreviewModal
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />

      {/* Teacher 3-Dot Action Sheet (Edit / Delete) */}
      <Modal
        visible={teacherMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setTeacherMenuOpen(false)}
      >
        <View style={styles.actionSheetOverlay}>
          <TouchableOpacity
            style={styles.actionSheetBackdrop}
            activeOpacity={1}
            onPress={() => setTeacherMenuOpen(false)}
          />
          <View style={styles.actionSheetCard}>
            <View style={styles.actionSheetHandle} />
            <TouchableOpacity
              style={styles.actionSheetRow}
              onPress={() => {
                setTeacherMenuOpen(false);
                setEditModalOpen(true);
              }}
            >
              <MaterialIcons name="edit" size={22} color={COLORS.textSecondary} />
              <Text style={styles.actionSheetLabel}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionSheetRow}
              onPress={() => {
                setTeacherMenuOpen(false);
                deleteClasswork(item.id);
                onBack();
              }}
            >
              <MaterialIcons name="delete-outline" size={22} color={COLORS.googleRed} />
              <Text style={[styles.actionSheetLabel, { color: COLORS.googleRed }]}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {editModalOpen && (
        <CreateClassworkModal
          visible={editModalOpen}
          courseId={course.id}
          initialType={item.type}
          topics={topics.filter((t) => t.courseId === course.id)}
          themeColor={theme.primary}
          editingItem={item}
          onClose={() => setEditModalOpen(false)}
        />
      )}

      {!!toastMessage && (
        <View style={styles.toastBar} pointerEvents="none">
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}
    </SafeAreaView>
  );
};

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
    backgroundColor: COLORS.surface,
  },
  iconBtn: {
    padding: 8,
  },
  topBarTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '500',
    color: COLORS.textPrimary,
    marginLeft: 6,
  },
  teacherTabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    backgroundColor: COLORS.surface,
  },
  teacherTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  teacherTabText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  scrollContent: {
    padding: 20,
  },
  dueText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  title: {
    fontSize: 24,
    fontWeight: '500',
    lineHeight: 30,
  },
  pointsText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 6,
  },
  classCommentTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 10,
  },
  classCommentTriggerText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  themeDivider: {
    height: 1.5,
    marginBottom: 16,
  },
  description: {
    fontSize: 15,
    color: COLORS.textPrimary,
    lineHeight: 23,
    marginBottom: 20,
  },
  attachmentsSection: {
    marginTop: 4,
    marginBottom: 16,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 10,
  },
  questionBox: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 16,
  },
  questionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  choiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    marginBottom: 8,
    gap: 10,
  },
  choiceText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  yourWorkContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  yourWorkSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 20,
    paddingTop: 6,
    elevation: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    borderTopWidth: 1,
    borderColor: COLORS.borderLight,
    maxHeight: 500,
  },
  yourWorkHeader: {
    alignItems: 'center',
    paddingBottom: 14,
  },
  chevron: {
    marginBottom: 2,
  },
  yourWorkTitleRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  yourWorkTitle: {
    fontSize: 18,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  yourWorkStatus: {
    fontSize: 14,
    fontWeight: '600',
  },
  yourWorkScroll: {
    maxHeight: 380,
  },
  noAttachmentsHint: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 19,
    marginBottom: 14,
  },
  addWorkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 6,
    paddingVertical: 11,
    marginBottom: 10,
    gap: 6,
  },
  addWorkBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  turnInBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    paddingVertical: 12,
    marginBottom: 8,
  },
  turnInBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  unsubmitBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 6,
    paddingVertical: 11,
    marginBottom: 8,
  },
  unsubmitBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  privateSection: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  privateHeading: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 10,
  },
  privateInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  privateInput: {
    flex: 1,
    backgroundColor: COLORS.surfaceVariant,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  sendSmallBtn: {
    padding: 8,
    marginLeft: 4,
  },
  commentRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  commentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  commentAuthor: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  commentDate: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  commentBody: {
    fontSize: 14,
    color: COLORS.textPrimary,
    marginTop: 2,
    lineHeight: 20,
  },
  commentBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    padding: 10,
  },
  commentInput: {
    flex: 1,
    backgroundColor: COLORS.surfaceVariant,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  emptyCenterText: {
    textAlign: 'center',
    color: COLORS.textTertiary,
    marginTop: 32,
  },
  studentWorkScroll: {
    padding: 18,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceVariant,
    borderRadius: 10,
    paddingVertical: 16,
    marginBottom: 20,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  statBigNum: {
    fontSize: 24,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  statSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: COLORS.border,
  },
  studentListHeading: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  studentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  studentName: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  studentMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  studentBadge: {
    fontSize: 13,
    fontWeight: '600',
  },
  returnBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    marginRight: 4,
  },
  returnBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  gradeInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceVariant,
    borderRadius: 10,
    padding: 16,
    marginBottom: 20,
  },
  gradeLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  gradeScoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  gradeScoreInput: {
    width: 72,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.googleBlue,
    fontSize: 22,
    fontWeight: '600',
    textAlign: 'center',
    color: COLORS.textPrimary,
    paddingVertical: 4,
  },
  gradeMaxText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginLeft: 6,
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
  actionSheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  actionSheetBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: COLORS.scrim,
  },
  actionSheetCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingTop: 10,
    paddingBottom: 28,
  },
  actionSheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: 10,
  },
  actionSheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 22,
  },
  actionSheetLabel: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginLeft: 18,
  },
});
