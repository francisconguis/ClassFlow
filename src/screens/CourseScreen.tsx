import React, { useMemo, useState } from 'react';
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
import * as Clipboard from 'expo-clipboard';
import { useClassroom } from '../context/ClassroomContext';
import {
  Announcement,
  AppScreen,
  Attachment,
  ClassworkItem,
  ClassworkType,
} from '../types/classroom';
import { COLORS, COURSE_THEMES } from '../theme/classroomTheme';
import { Avatar } from '../components/Avatar';
import { CourseBannerPattern } from '../components/CourseBannerPattern';
import { AttachmentChip } from '../components/AttachmentChip';
import { AttachmentPreviewModal } from '../components/AttachmentPreviewModal';
import { AddAttachmentSheet } from '../components/AddAttachmentSheet';
import { CreateClassworkModal } from '../components/CreateClassworkModal';
import { formatDueDate, formatShortDate, getSubmissionBadge } from '../utils/dateUtils';
import { showConfirm, showNotice } from '../utils/confirmAlert';

interface Props {
  courseId: string;
  initialTab?: 'stream' | 'classwork' | 'people';
  onBack: () => void;
  onOpenDrawer: () => void;
  onNavigate: (screen: AppScreen) => void;
}

type CourseTab = 'stream' | 'classwork' | 'people';

export const CourseScreen: React.FC<Props> = ({
  courseId,
  initialTab = 'stream',
  onBack,
  onNavigate,
}) => {
  const {
    currentUser,
    courses,
    topics,
    classwork,
    announcements,
    addAnnouncement,
    deleteAnnouncement,
    addAnnouncementComment,
    createTopic,
    deleteClasswork,
  } = useClassroom();

  const course = courses.find((c) => c.id === courseId);
  const [activeTab, setActiveTab] = useState<CourseTab>(initialTab);
  const [infoOpen, setInfoOpen] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [previewAttachment, setPreviewAttachment] = useState<Attachment | null>(null);

  // Announcement composer state
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerText, setComposerText] = useState('');
  const [composerAttachments, setComposerAttachments] = useState<Attachment[]>([]);
  const [composerAttachSheetOpen, setComposerAttachSheetOpen] = useState(false);

  // Announcement comments modal
  const [commentingAnnouncementId, setCommentingAnnouncementId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');

  // Classwork filters & teacher create/edit/delete menu
  const [topicFilter, setTopicFilter] = useState<string | null>(null);
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const [createType, setCreateType] = useState<ClassworkType | null>(null);
  const [menuClasswork, setMenuClasswork] = useState<ClassworkItem | null>(null);
  const [editingClasswork, setEditingClasswork] = useState<ClassworkItem | null>(null);
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [newTopicName, setNewTopicName] = useState('');

  const courseTopics = useMemo(
    () => topics.filter((t) => t.courseId === courseId).sort((a, b) => a.order - b.order),
    [topics, courseId]
  );

  const courseClasswork = useMemo(
    () =>
      classwork
        .filter((cw) => cw.courseId === courseId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [classwork, courseId]
  );

  const courseAnnouncements = useMemo(
    () =>
      announcements
        .filter((a) => a.courseId === courseId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [announcements, courseId]
  );

  // Unified chronological stream (just like Google Classroom!)
  const streamFeed = useMemo(() => {
    type FeedEntry =
      | { kind: 'announcement'; date: string; item: Announcement }
      | { kind: 'classwork'; date: string; item: ClassworkItem };

    const combined: FeedEntry[] = [
      ...courseAnnouncements.map((item) => ({
        kind: 'announcement' as const,
        date: item.createdAt,
        item,
      })),
      ...courseClasswork.map((item) => ({
        kind: 'classwork' as const,
        date: item.createdAt,
        item,
      })),
    ];
    return combined.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [courseAnnouncements, courseClasswork]);

  if (!course) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={onBack} style={styles.iconBtn}>
            <MaterialIcons name="arrow-back" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>Class not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const theme = COURSE_THEMES[course.theme];
  const commentingAnnouncement = courseAnnouncements.find(
    (a) => a.id === commentingAnnouncementId
  );

  const handlePostAnnouncement = () => {
    if (!composerText.trim() && composerAttachments.length === 0) return;
    addAnnouncement(course.id, composerText, composerAttachments);
    setComposerText('');
    setComposerAttachments([]);
    setComposerOpen(false);
  };

  const handleCreateTopic = () => {
    if (!newTopicName.trim()) return;
    createTopic(course.id, newTopicName);
    setNewTopicName('');
    setTopicModalOpen(false);
  };

  const handleCopyCode = async () => {
    try {
      await Clipboard.setStringAsync(course.code);
    } catch {
      // ignore clipboard errors on restricted browsers
    }
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2200);
  };

  const renderClassworkIcon = (type: ClassworkType): keyof typeof MaterialIcons.glyphMap => {
    if (type === 'material') return 'book';
    if (type === 'question') return 'help-outline';
    return 'assignment';
  };

  const renderClassworkRow = (cw: ClassworkItem) => {
    const isMaterial = cw.type === 'material';
    const sub = cw.submissions[currentUser.id];
    const badge = !isMaterial && course.role === 'student' ? getSubmissionBadge(cw, sub) : null;
    const iconBg = isMaterial || badge?.isSubmitted ? '#80868B' : theme.primary;

    return (
      <TouchableOpacity
        key={cw.id}
        style={styles.cwRow}
        activeOpacity={0.75}
        onPress={() =>
          onNavigate({ name: 'assignment', courseId: course.id, classworkId: cw.id })
        }
      >
        <View style={[styles.cwIconCircle, { backgroundColor: iconBg }]}>
          <MaterialIcons name={renderClassworkIcon(cw.type)} size={20} color="#FFFFFF" />
        </View>
        <View style={styles.cwInfo}>
          <Text style={styles.cwTitle} numberOfLines={1}>
            {cw.title}
          </Text>
          <View style={styles.cwMetaRow}>
            <Text style={styles.cwSub}>
              {isMaterial
                ? `Posted ${formatShortDate(cw.createdAt)}`
                : formatDueDate(cw.dueDate)}
            </Text>
            {badge && (
              <Text style={[styles.cwStatusPill, { color: badge.color }]}>
                • {badge.label}
              </Text>
            )}
            {course.role === 'teacher' && !isMaterial && (
              <Text style={styles.cwTeacherCount}>
                •{' '}
                {
                  Object.values(cw.submissions).filter(
                    (s) => s.state === 'turned_in' || s.state === 'turned_in_late'
                  ).length
                }{' '}
                turned in
              </Text>
            )}
          </View>
        </View>
        {cw.classComments.length > 0 && (
          <View style={styles.commentCountBadge}>
            <MaterialIcons name="chat-bubble-outline" size={14} color={COLORS.textSecondary} />
            <Text style={styles.commentCountText}>{cw.classComments.length}</Text>
          </View>
        )}
        {course.role === 'teacher' && (
          <TouchableOpacity
            onPress={() => setMenuClasswork(cw)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={styles.moreDotsBtn}
          >
            <MaterialIcons name="more-vert" size={22} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Top App Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onBack} style={styles.iconBtn}>
          <MaterialIcons name="arrow-back" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle} numberOfLines={1}>
          {activeTab === 'stream' ? '' : course.name}
        </Text>
        {activeTab === 'classwork' && course.role === 'student' && (
          <TouchableOpacity
            onPress={() => onNavigate({ name: 'todo', courseIdFilter: course.id })}
            style={styles.iconBtn}
          >
            <MaterialIcons name="assignment-ind" size={23} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}
        <TouchableOpacity onPress={() => setInfoOpen(true)} style={styles.iconBtn}>
          <MaterialIcons name="info-outline" size={23} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* TAB 1: STREAM */}
      {activeTab === 'stream' && (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Hero Banner */}
          <View style={styles.heroBanner}>
            <CourseBannerPattern theme={theme} />
            <View style={styles.heroContent}>
              <Text style={styles.heroTitle}>{course.name}</Text>
              <Text style={styles.heroSection}>{course.section}</Text>
            </View>
          </View>

          {/* Announce something to your class */}
          <TouchableOpacity
            style={styles.announcePrompt}
            activeOpacity={0.8}
            onPress={() => setComposerOpen(true)}
          >
            <Avatar name={currentUser.name} color={currentUser.avatarColor} size={36} />
            <Text style={styles.announcePromptText}>Announce something to your class</Text>
          </TouchableOpacity>

          {/* Unified Stream Feed */}
          {streamFeed.map((entry) => {
            if (entry.kind === 'classwork') {
              const cw = entry.item;
              const verb =
                cw.type === 'material'
                  ? 'posted a new material'
                  : cw.type === 'question'
                  ? 'posted a new question'
                  : 'posted a new assignment';
              return (
                <TouchableOpacity
                  key={cw.id}
                  style={styles.streamCard}
                  activeOpacity={0.8}
                  onPress={() =>
                    onNavigate({ name: 'assignment', courseId: course.id, classworkId: cw.id })
                  }
                >
                  <View style={styles.streamCwRow}>
                    <View style={[styles.cwIconCircle, { backgroundColor: theme.primary }]}>
                      <MaterialIcons name={renderClassworkIcon(cw.type)} size={20} color="#FFFFFF" />
                    </View>
                    <View style={{ flex: 1, marginLeft: 14 }}>
                      <Text style={styles.streamCwTitle} numberOfLines={2}>
                        {cw.authorName} {verb}: {cw.title}
                      </Text>
                      <Text style={styles.streamDate}>{formatShortDate(cw.createdAt)}</Text>
                    </View>
                    {course.role === 'teacher' && (
                      <TouchableOpacity
                        onPress={() => setMenuClasswork(cw)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        style={styles.moreDotsBtn}
                      >
                        <MaterialIcons name="more-vert" size={22} color={COLORS.textSecondary} />
                      </TouchableOpacity>
                    )}
                  </View>
                </TouchableOpacity>
              );
            }

            const ann = entry.item;
            return (
              <View key={ann.id} style={styles.streamCard}>
                <View style={styles.annHeader}>
                  <Avatar name={ann.authorName} color={ann.authorAvatarColor} size={36} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.annAuthor}>{ann.authorName}</Text>
                    <Text style={styles.streamDate}>{formatShortDate(ann.createdAt)}</Text>
                  </View>
                  {ann.authorId === currentUser.id && (
                    <TouchableOpacity
                      onPress={() =>
                        showConfirm(
                          'Delete announcement?',
                          'This post will be removed.',
                          'Delete',
                          () => deleteAnnouncement(ann.id),
                          true
                        )
                      }
                      style={{ padding: 4 }}
                    >
                      <MaterialIcons name="delete-outline" size={20} color={COLORS.textSecondary} />
                    </TouchableOpacity>
                  )}
                </View>

                {!!ann.text && <Text style={styles.annBody}>{ann.text}</Text>}

                {ann.attachments.length > 0 && (
                  <View style={{ marginTop: 10 }}>
                    {ann.attachments.map((att) => (
                      <AttachmentChip
                        key={att.id}
                        attachment={att}
                        compact
                        onPress={() => setPreviewAttachment(att)}
                      />
                    ))}
                  </View>
                )}

                <TouchableOpacity
                  style={styles.annFooter}
                  onPress={() => setCommentingAnnouncementId(ann.id)}
                >
                  <Text style={styles.annFooterText}>
                    {ann.comments.length > 0
                      ? `${ann.comments.length} class comment${ann.comments.length > 1 ? 's' : ''}`
                      : 'Add class comment'}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
          <View style={{ height: 32 }} />
        </ScrollView>
      )}

      {/* TAB 2: CLASSWORK */}
      {activeTab === 'classwork' && (
        <View style={{ flex: 1 }}>
          {/* Topic Filter Pills */}
          {courseTopics.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterBar}
              style={{ flexGrow: 0 }}
            >
              <TouchableOpacity
                onPress={() => setTopicFilter(null)}
                style={[
                  styles.filterChip,
                  !topicFilter && { backgroundColor: theme.light, borderColor: theme.primary },
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    !topicFilter && { color: theme.primary, fontWeight: '600' },
                  ]}
                >
                  All topics
                </Text>
              </TouchableOpacity>
              {courseTopics.map((t) => {
                const active = topicFilter === t.id;
                return (
                  <TouchableOpacity
                    key={t.id}
                    onPress={() => setTopicFilter(active ? null : t.id)}
                    style={[
                      styles.filterChip,
                      active && { backgroundColor: theme.light, borderColor: theme.primary },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        active && { color: theme.primary, fontWeight: '600' },
                      ]}
                    >
                      {t.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          <ScrollView contentContainerStyle={styles.cwScroll} showsVerticalScrollIndicator={false}>
            {/* Items without topic */}
            {!topicFilter &&
              courseClasswork
                .filter((cw) => !cw.topicId)
                .map((cw) => renderClassworkRow(cw))}

            {/* Grouped by Topic */}
            {courseTopics
              .filter((t) => !topicFilter || t.id === topicFilter)
              .map((topic) => {
                const items = courseClasswork.filter((cw) => cw.topicId === topic.id);
                if (items.length === 0 && topicFilter !== topic.id) return null;
                return (
                  <View key={topic.id} style={styles.topicBlock}>
                    <View style={[styles.topicHeader, { borderBottomColor: theme.primary }]}>
                      <Text style={[styles.topicTitle, { color: theme.primary }]}>
                        {topic.name}
                      </Text>
                    </View>
                    {items.length === 0 ? (
                      <Text style={styles.emptyTopic}>No items in this topic yet.</Text>
                    ) : (
                      items.map((cw) => renderClassworkRow(cw))
                    )}
                  </View>
                );
              })}

            {courseClasswork.length === 0 && (
              <View style={styles.emptyCw}>
                <MaterialIcons name="assignment" size={48} color={COLORS.border} />
                <Text style={styles.emptyCwTitle}>No classwork yet</Text>
              </View>
            )}
            <View style={{ height: 90 }} />
          </ScrollView>

          {/* Teacher FAB to create Assignment / Question / Material / Topic */}
          {course.role === 'teacher' && (
            <TouchableOpacity
              style={[styles.teacherFab, { backgroundColor: theme.primary }]}
              activeOpacity={0.85}
              onPress={() => setCreateMenuOpen(true)}
            >
              <MaterialIcons name="add" size={28} color="#FFFFFF" />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* TAB 3: PEOPLE */}
      {activeTab === 'people' && (
        <ScrollView contentContainerStyle={styles.peopleScroll}>
          <View style={[styles.peopleSectionHeader, { borderBottomColor: theme.primary }]}>
            <Text style={[styles.peopleSectionTitle, { color: theme.primary }]}>Teachers</Text>
          </View>
          {course.teachers.map((t) => (
            <View key={t.id} style={styles.personRow}>
              <Avatar name={t.name} color={t.avatarColor} size={38} />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={styles.personName}>{t.name}</Text>
                <Text style={styles.personEmail}>{t.email}</Text>
              </View>
            </View>
          ))}

          <View
            style={[
              styles.peopleSectionHeader,
              { borderBottomColor: theme.primary, marginTop: 28 },
            ]}
          >
            <Text style={[styles.peopleSectionTitle, { color: theme.primary }]}>
              {course.role === 'teacher' ? 'Students' : 'Classmates'}
            </Text>
            <Text style={[styles.studentCountText, { color: theme.primary }]}>
              {course.students.length} students
            </Text>
          </View>
          {course.students.map((s) => (
            <View key={s.id} style={styles.personRow}>
              <Avatar name={s.name} color={s.avatarColor} size={38} />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={styles.personName}>
                  {s.name}
                  {s.id === currentUser.id ? ' (You)' : ''}
                </Text>
                <Text style={styles.personEmail}>{s.email}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      {/* Exact 3-Tab Bottom Navigation Bar */}
      <SafeAreaView edges={['bottom']} style={styles.bottomBarWrap}>
        <View style={styles.bottomBar}>
          <BottomTab
            icon="forum"
            label="Stream"
            active={activeTab === 'stream'}
            color={theme.primary}
            onPress={() => setActiveTab('stream')}
          />
          <BottomTab
            icon="assignment"
            label="Classwork"
            active={activeTab === 'classwork'}
            color={theme.primary}
            onPress={() => setActiveTab('classwork')}
          />
          <BottomTab
            icon="people"
            label="People"
            active={activeTab === 'people'}
            color={theme.primary}
            onPress={() => setActiveTab('people')}
          />
        </View>
      </SafeAreaView>

      {/* Class Info Modal */}
      <Modal visible={infoOpen} transparent animationType="fade" onRequestClose={() => setInfoOpen(false)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.backdrop}
            activeOpacity={1}
            onPress={() => setInfoOpen(false)}
          />
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>{course.name}</Text>
            <InfoRow label="Section" value={course.section || '—'} />
            <InfoRow label="Subject" value={course.subject || '—'} />
            <InfoRow label="Room" value={course.room || '—'} />
            <View style={styles.codeBox}>
              <View>
                <Text style={styles.codeLabel}>Class code</Text>
                <Text style={[styles.codeValue, { color: theme.primary }]}>{course.code}</Text>
              </View>
              <TouchableOpacity onPress={handleCopyCode} style={styles.copyBtn}>
                <MaterialIcons
                  name={codeCopied ? 'check' : 'content-copy'}
                  size={20}
                  color={codeCopied ? COLORS.googleGreen : theme.primary}
                />
                <Text
                  style={[
                    styles.copyBtnText,
                    { color: codeCopied ? COLORS.googleGreen : theme.primary },
                  ]}
                >
                  {codeCopied ? 'Copied!' : 'Copy'}
                </Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity onPress={() => setInfoOpen(false)} style={styles.closeInfoBtn}>
              <Text style={styles.closeInfoText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Announcement Composer Modal */}
      <Modal
        visible={composerOpen}
        animationType="slide"
        onRequestClose={() => setComposerOpen(false)}
      >
        <SafeAreaView style={styles.container}>
          <View style={styles.topBar}>
            <TouchableOpacity onPress={() => setComposerOpen(false)} style={styles.iconBtn}>
              <MaterialIcons name="close" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.topBarTitle}>Share with your class</Text>
            <TouchableOpacity
              onPress={() => setComposerAttachSheetOpen(true)}
              style={styles.iconBtn}
            >
              <MaterialIcons name="attach-file" size={22} color={COLORS.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handlePostAnnouncement}
              disabled={!composerText.trim() && composerAttachments.length === 0}
              style={[
                styles.postActionBtn,
                {
                  backgroundColor:
                    composerText.trim() || composerAttachments.length > 0
                      ? theme.primary
                      : '#BDC1C6',
                },
              ]}
            >
              <Text style={styles.postActionText}>Post</Text>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 18 }}>
            <TextInput
              style={styles.composerInput}
              placeholder="Announce something to your class"
              placeholderTextColor={COLORS.textTertiary}
              value={composerText}
              onChangeText={setComposerText}
              multiline
              autoFocus
            />
            {composerAttachments.map((att) => (
              <AttachmentChip
                key={att.id}
                attachment={att}
                onPress={() => setPreviewAttachment(att)}
                onRemove={() =>
                  setComposerAttachments((prev) => prev.filter((a) => a.id !== att.id))
                }
              />
            ))}
          </ScrollView>
          <AddAttachmentSheet
            visible={composerAttachSheetOpen}
            title="Attach to announcement"
            onClose={() => setComposerAttachSheetOpen(false)}
            onAddAttachment={(att) => setComposerAttachments((prev) => [...prev, att])}
          />
        </SafeAreaView>
      </Modal>

      {/* Announcement Comments Modal */}
      <Modal
        visible={!!commentingAnnouncement}
        animationType="slide"
        onRequestClose={() => setCommentingAnnouncementId(null)}
      >
        <SafeAreaView style={styles.container}>
          <View style={styles.topBar}>
            <TouchableOpacity
              onPress={() => setCommentingAnnouncementId(null)}
              style={styles.iconBtn}
            >
              <MaterialIcons name="arrow-back" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.topBarTitle}>Class comments</Text>
          </View>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView contentContainerStyle={{ padding: 16 }}>
              {commentingAnnouncement?.comments.length === 0 && (
                <Text style={styles.noCommentsText}>No class comments yet.</Text>
              )}
              {commentingAnnouncement?.comments.map((c) => (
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
            <View style={styles.commentInputBar}>
              <TextInput
                style={styles.commentInput}
                placeholder="Add class comment..."
                placeholderTextColor={COLORS.textTertiary}
                value={commentDraft}
                onChangeText={setCommentDraft}
              />
              <TouchableOpacity
                onPress={() => {
                  if (commentingAnnouncement && commentDraft.trim()) {
                    addAnnouncementComment(commentingAnnouncement.id, commentDraft);
                    setCommentDraft('');
                  }
                }}
                style={styles.sendBtn}
              >
                <MaterialIcons name="send" size={22} color={theme.primary} />
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* Teacher Create Classwork Sheet */}
      <Modal
        visible={createMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCreateMenuOpen(false)}
      >
        <View style={styles.sheetOverlay}>
          <TouchableOpacity
            style={styles.backdrop}
            activeOpacity={1}
            onPress={() => setCreateMenuOpen(false)}
          />
          <View style={styles.createSheet}>
            <View style={styles.handle} />
            <Text style={styles.createSheetTitle}>Create</Text>
            <CreateOption
              icon="assignment"
              label="Assignment"
              onPress={() => {
                setCreateMenuOpen(false);
                setCreateType('assignment');
              }}
            />
            <CreateOption
              icon="help-outline"
              label="Question"
              onPress={() => {
                setCreateMenuOpen(false);
                setCreateType('question');
              }}
            />
            <CreateOption
              icon="book"
              label="Material"
              onPress={() => {
                setCreateMenuOpen(false);
                setCreateType('material');
              }}
            />
            <CreateOption
              icon="view-list"
              label="Topic"
              onPress={() => {
                setCreateMenuOpen(false);
                setTopicModalOpen(true);
              }}
            />
          </View>
        </View>
      </Modal>

      {/* Create Topic Dialog */}
      <Modal
        visible={topicModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setTopicModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.backdrop}
            activeOpacity={1}
            onPress={() => setTopicModalOpen(false)}
          />
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>Add topic</Text>
            <TextInput
              style={styles.topicInput}
              placeholder="Topic name (e.g., Week 7 — Testing)"
              placeholderTextColor={COLORS.textTertiary}
              value={newTopicName}
              onChangeText={setNewTopicName}
              autoFocus
            />
            <View style={styles.dialogBtns}>
              <TouchableOpacity onPress={() => setTopicModalOpen(false)} style={styles.dialogCancel}>
                <Text style={styles.dialogCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleCreateTopic}
                style={[styles.dialogConfirm, { backgroundColor: theme.primary }]}
              >
                <Text style={styles.dialogConfirmText}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Classwork Item 3-Dot Menu (Edit / Delete) */}
      <Modal
        visible={!!menuClasswork}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuClasswork(null)}
      >
        <View style={styles.sheetOverlay}>
          <TouchableOpacity
            style={styles.backdrop}
            activeOpacity={1}
            onPress={() => setMenuClasswork(null)}
          />
          {menuClasswork && (
            <View style={styles.createSheet}>
              <View style={styles.handle} />
              <Text style={styles.createSheetTitle} numberOfLines={1}>
                {menuClasswork.title}
              </Text>
              <TouchableOpacity
                style={styles.createOptionRow}
                onPress={() => {
                  const target = menuClasswork;
                  setMenuClasswork(null);
                  setEditingClasswork(target);
                }}
              >
                <MaterialIcons name="edit" size={22} color={COLORS.textSecondary} />
                <Text style={styles.createOptionLabel}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.createOptionRow}
                onPress={() => {
                  const targetId = menuClasswork.id;
                  setMenuClasswork(null);
                  deleteClasswork(targetId);
                }}
              >
                <MaterialIcons name="delete-outline" size={22} color={COLORS.googleRed} />
                <Text style={[styles.createOptionLabel, { color: COLORS.googleRed }]}>Delete</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>

      {(createType || editingClasswork) && (
        <CreateClassworkModal
          visible={Boolean(createType || editingClasswork)}
          courseId={course.id}
          initialType={editingClasswork?.type ?? createType ?? 'assignment'}
          topics={courseTopics}
          themeColor={theme.primary}
          editingItem={editingClasswork}
          onClose={() => {
            setCreateType(null);
            setEditingClasswork(null);
          }}
        />
      )}

      <AttachmentPreviewModal
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />
    </SafeAreaView>
  );
};

const BottomTab: React.FC<{
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  active: boolean;
  color: string;
  onPress: () => void;
}> = ({ icon, label, active, color, onPress }) => (
  <TouchableOpacity style={styles.bottomTab} onPress={onPress} activeOpacity={0.7}>
    <MaterialIcons name={icon} size={23} color={active ? color : COLORS.textSecondary} />
    <Text style={[styles.bottomTabLabel, { color: active ? color : COLORS.textSecondary }]}>
      {label}
    </Text>
  </TouchableOpacity>
);

const InfoRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value}</Text>
  </View>
);

const CreateOption: React.FC<{
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  onPress: () => void;
}> = ({ icon, label, onPress }) => (
  <TouchableOpacity style={styles.createOptionRow} onPress={onPress}>
    <MaterialIcons name={icon} size={22} color={COLORS.textSecondary} />
    <Text style={styles.createOptionLabel}>{label}</Text>
  </TouchableOpacity>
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
  scrollContent: {
    padding: 12,
  },
  heroBanner: {
    height: 132,
    borderRadius: 10,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    marginBottom: 12,
  },
  heroContent: {
    padding: 16,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  heroSection: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.92)',
    marginTop: 2,
  },
  announcePrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    backgroundColor: COLORS.surface,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
  },
  announcePromptText: {
    marginLeft: 12,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  streamCard: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    backgroundColor: COLORS.surface,
  },
  streamCwRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  streamCwTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
  streamDate: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  annHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  annAuthor: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  annBody: {
    fontSize: 14,
    color: COLORS.textPrimary,
    lineHeight: 21,
    marginTop: 12,
  },
  annFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  annFooterText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  filterBar: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  filterChip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  filterChipText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  cwScroll: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  topicBlock: {
    marginTop: 14,
    marginBottom: 8,
  },
  topicHeader: {
    borderBottomWidth: 1.5,
    paddingBottom: 8,
    marginBottom: 8,
  },
  topicTitle: {
    fontSize: 20,
    fontWeight: '500',
  },
  emptyTopic: {
    fontSize: 13,
    color: COLORS.textTertiary,
    paddingVertical: 10,
  },
  cwRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
  },
  cwIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cwInfo: {
    flex: 1,
    marginLeft: 14,
  },
  cwTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  cwMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    flexWrap: 'wrap',
    gap: 5,
  },
  cwSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  cwStatusPill: {
    fontSize: 12,
    fontWeight: '600',
  },
  cwTeacherCount: {
    fontSize: 12,
    color: COLORS.googleBlue,
    fontWeight: '500',
  },
  commentCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginLeft: 8,
  },
  commentCountText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  moreDotsBtn: {
    padding: 6,
    marginLeft: 4,
  },
  emptyCw: {
    alignItems: 'center',
    paddingVertical: 64,
  },
  emptyCwTitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginTop: 10,
  },
  teacherFab: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  peopleScroll: {
    padding: 18,
  },
  peopleSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    borderBottomWidth: 1.5,
    paddingBottom: 10,
    marginBottom: 8,
  },
  peopleSectionTitle: {
    fontSize: 22,
    fontWeight: '500',
  },
  studentCountText: {
    fontSize: 13,
    fontWeight: '500',
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
  },
  personName: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  personEmail: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  bottomBarWrap: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  bottomBar: {
    flexDirection: 'row',
    height: 58,
  },
  bottomTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomTabLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: COLORS.scrim,
  },
  infoCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 20,
    elevation: 8,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 14,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  infoLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceVariant,
    borderRadius: 10,
    padding: 14,
    marginTop: 14,
  },
  codeLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  codeValue: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: 2,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    padding: 8,
  },
  copyBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  closeInfoBtn: {
    alignSelf: 'flex-end',
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  closeInfoText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.googleBlue,
  },
  postActionBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    marginLeft: 4,
  },
  postActionText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  composerInput: {
    fontSize: 16,
    color: COLORS.textPrimary,
    minHeight: 140,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  noCommentsText: {
    textAlign: 'center',
    color: COLORS.textTertiary,
    marginTop: 32,
  },
  commentRow: {
    flexDirection: 'row',
    marginBottom: 16,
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
    marginTop: 3,
    lineHeight: 20,
  },
  commentInputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: COLORS.surface,
  },
  commentInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: COLORS.surfaceVariant,
    borderRadius: 20,
  },
  sendBtn: {
    padding: 10,
    marginLeft: 4,
  },
  createSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingTop: 10,
    paddingBottom: 28,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: 10,
  },
  createSheetTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    paddingHorizontal: 22,
    paddingBottom: 10,
  },
  createOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 22,
  },
  createOptionLabel: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginLeft: 18,
  },
  topicInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: COLORS.textPrimary,
    marginBottom: 16,
  },
  dialogBtns: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  dialogCancel: {
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  dialogCancelText: {
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  dialogConfirm: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 6,
  },
  dialogConfirmText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
