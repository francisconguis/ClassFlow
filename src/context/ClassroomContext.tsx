import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  Announcement,
  Attachment,
  ClassworkItem,
  ClassworkType,
  Course,
  NotificationItem,
  StudentSubmission,
  Topic,
  User,
} from '../types/classroom';
import { CourseThemeKey } from '../theme/classroomTheme';
import { createInitialSeedState, SeedState } from '../data/seedData';
import { isPastDue } from '../utils/dateUtils';
import { useAuth } from './AuthContext';
import { db, uploadFileToFirebaseStorage } from '../config/firebase';
import { uploadSharedAttachmentToFirestore } from '../utils/sharedFileStore';

const STORAGE_KEY = '@google_classroom_clone_v1';

/**
 * Prepares state for Cloud Firestore:
 * - Removes all `undefined` values (which make Firestore setDoc throw synchronously)
 * - Strips nested arrays (`previewData` sheets/rows) and oversized base64 `data:` URIs
 *   so Firestore never throws "Nested arrays are not supported" or exceeds the 1MB doc limit.
 */
function sanitizeAttachmentForCloud(att: Attachment): Attachment {
  const clean: Attachment = {
    id: att.id,
    type: att.type,
    name: att.name,
    addedAt: att.addedAt,
  };
  if (att.url) clean.url = att.url;
  // Never store dead browser-local blob: or file:// URIs in Firestore; only small data: URIs if no cloud URL
  if (!att.url && att.uri && att.uri.startsWith('data:') && att.uri.length < 350_000) {
    clean.uri = att.uri;
  }
  if (att.mimeType) clean.mimeType = att.mimeType;
  if (att.sizeBytes !== undefined) clean.sizeBytes = att.sizeBytes;
  if (att.docContent && att.docContent.length < 60_000) clean.docContent = att.docContent;
  return clean;
}

interface SharedCourseDoc {
  course: Course;
  topics: Topic[];
  classwork: ClassworkItem[];
  announcements: Announcement[];
  memberIds: string[];
  updatedAt: string;
}

function buildSharedCoursePayload(courseId: string, state: SeedState): SharedCourseDoc | null {
  const course = state.courses.find((c) => c.id === courseId);
  if (!course) return null;

  const memberSet = new Set<string>();
  for (const t of course.teachers || []) memberSet.add(t.id);
  for (const s of course.students || []) memberSet.add(s.id);

  const topics = state.topics.filter((t) => t.courseId === courseId);
  const announcements = state.announcements
    .filter((a) => a.courseId === courseId)
    .map((a) => ({
      ...a,
      attachments: (a.attachments || []).map(sanitizeAttachmentForCloud),
    }));
  const classwork = state.classwork
    .filter((cw) => cw.courseId === courseId)
    .map((cw) => {
      const cleanSubs: Record<string, StudentSubmission> = {};
      for (const [sid, sub] of Object.entries(cw.submissions || {})) {
        cleanSubs[sid] = {
          ...sub,
          attachments: (sub.attachments || []).map(sanitizeAttachmentForCloud),
        };
      }
      return {
        ...cw,
        attachments: (cw.attachments || []).map(sanitizeAttachmentForCloud),
        submissions: cleanSubs,
      };
    });

  return JSON.parse(
    JSON.stringify({
      course,
      topics,
      classwork,
      announcements,
      memberIds: Array.from(memberSet),
      updatedAt: new Date().toISOString(),
    })
  ) as SharedCourseDoc;
}

function sanitizeStateForCloud(state: SeedState): SeedState {
  const clone = JSON.parse(JSON.stringify(state)) as SeedState;
  clone.announcements = clone.announcements.map((a) => ({
    ...a,
    attachments: (a.attachments || []).map(sanitizeAttachmentForCloud),
  }));
  clone.classwork = clone.classwork.map((cw) => {
    const cleanSubs: Record<string, StudentSubmission> = {};
    for (const [sid, sub] of Object.entries(cw.submissions || {})) {
      cleanSubs[sid] = {
        ...sub,
        attachments: (sub.attachments || []).map(sanitizeAttachmentForCloud),
      };
    }
    return {
      ...cw,
      attachments: (cw.attachments || []).map(sanitizeAttachmentForCloud),
      submissions: cleanSubs,
    };
  });
  return clone;
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function generateClassCode(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < 7; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

interface ClassroomContextValue {
  ready: boolean;
  currentUser: User;
  courses: Course[];
  topics: Topic[];
  classwork: ClassworkItem[];
  announcements: Announcement[];
  notifications: NotificationItem[];
  unreadNotificationCount: number;
  liveAlert: NotificationItem | null;
  dismissLiveAlert: () => void;

  // Course actions
  createCourse: (input: {
    name: string;
    section: string;
    subject: string;
    room: string;
    theme: CourseThemeKey;
  }) => Course;
  joinCourse: (code: string) => Promise<{ ok: boolean; message: string; course?: Course }>;
  archiveCourse: (courseId: string, archived: boolean) => void;
  unenrollCourse: (courseId: string) => void;
  deleteCourse: (courseId: string) => void;

  // Stream / Announcements
  addAnnouncement: (courseId: string, text: string, attachments?: Attachment[]) => void;
  deleteAnnouncement: (announcementId: string) => void;
  addAnnouncementComment: (announcementId: string, text: string) => void;

  // Topics & Classwork
  createTopic: (courseId: string, name: string) => Topic;
  createClasswork: (input: {
    courseId: string;
    topicId?: string;
    type: ClassworkType;
    title: string;
    description: string;
    points?: number;
    dueDate?: string;
    attachments?: Attachment[];
    questionChoices?: string[];
  }) => ClassworkItem;
  updateClasswork: (
    classworkId: string,
    updates: {
      title: string;
      description: string;
      topicId?: string;
      points?: number;
      dueDate?: string;
      attachments: Attachment[];
    }
  ) => void;
  deleteClasswork: (classworkId: string) => void;
  addClassworkComment: (classworkId: string, text: string) => void;
  answerQuestion: (classworkId: string, answer: string) => void;

  // Student Submission (Your Work)
  addSubmissionAttachment: (classworkId: string, attachment: Attachment) => void;
  removeSubmissionAttachment: (classworkId: string, attachmentId: string) => void;
  turnInWork: (classworkId: string) => void;
  unsubmitWork: (classworkId: string) => void;
  addPrivateComment: (classworkId: string, studentId: string, text: string) => void;

  // Teacher Grading
  gradeAndReturnSubmission: (classworkId: string, studentId: string, grade: number) => void;

  // Notifications & Reset
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => Promise<void>;
}

const ClassroomContext = createContext<ClassroomContextValue | null>(null);

export const ClassroomProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user: authUser, isCloudEnabled } = useAuth();
  const [state, setState] = useState<SeedState>(() => createInitialSeedState());
  const [ready, setReady] = useState(false);
  const [liveAlert, setLiveAlert] = useState<NotificationItem | null>(null);
  const seenNotifIdsRef = useRef<Set<string>>(new Set());
  const initialNotifsLoadedRef = useRef(false);
  const skipNextCloudWriteRef = useRef(false);
  const sharedCourseIdsRef = useRef<Set<string>>(new Set());
  const dirtySharedCourseIdsRef = useRef<Set<string>>(new Set());

  const storageKey = authUser ? `${STORAGE_KEY}_${authUser.id}` : STORAGE_KEY;

  const markCourseDirtyForSharedSync = useCallback((courseId?: string) => {
    if (!courseId) return;
    if (sharedCourseIdsRef.current.has(courseId) || courseId.startsWith('course-')) {
      dirtySharedCourseIdsRef.current.add(courseId);
    }
  }, []);

  const sendCloudNotification = useCallback(
    async (recipientUid: string, notif: NotificationItem) => {
      if (!isCloudEnabled || !db || !recipientUid || recipientUid === authUser?.id) return;
      try {
        await setDoc(
          doc(db, 'user_notifications', recipientUid, 'items', notif.id),
          JSON.parse(JSON.stringify(notif))
        );
      } catch (e) {
        console.warn('Failed to send cloud notification:', e);
      }
    },
    [isCloudEnabled, authUser?.id]
  );

  // Keep currentUser synced with authenticated Google or Demo user
  useEffect(() => {
    if (!authUser) return;
    setState((prev) => ({
      ...prev,
      currentUser: authUser,
    }));
  }, [authUser]);

  // Load from AsyncStorage and subscribe to Cloud Firestore (personal + shared multi-user courses)
  useEffect(() => {
    let mounted = true;
    let unsubCloud: (() => void) | undefined;
    let unsubShared: (() => void) | undefined;
    let unsubNotifs: (() => void) | undefined;

    (async () => {
      try {
        const raw = await AsyncStorage.getItem(storageKey);
        if (raw && mounted) {
          const parsed = JSON.parse(raw) as SeedState;
          if (parsed && Array.isArray(parsed.courses)) {
            setState({
              ...parsed,
              currentUser: authUser ?? parsed.currentUser,
            });
          }
        }
      } catch (e) {
        console.warn('Failed to load saved classroom state:', e);
      } finally {
        if (mounted) setReady(true);
      }

      if (isCloudEnabled && db && authUser) {
        const userDocRef = doc(db, 'users', authUser.id, 'classroom', 'state');
        unsubCloud = onSnapshot(
          userDocRef,
          (snap) => {
            if (!mounted || !snap.exists() || snap.metadata.hasPendingWrites) return;
            const cloudData = snap.data() as SeedState;
            if (cloudData && Array.isArray(cloudData.courses)) {
              skipNextCloudWriteRef.current = true;
              setState((prev) => {
                // Keep any shared courses currently loaded from shared_courses as source of truth
                const sharedIds = sharedCourseIdsRef.current;
                const localAttMap = new Map<string, Attachment>();
                for (const cw of prev.classwork) {
                  for (const a of cw.attachments || []) localAttMap.set(a.id, a);
                  for (const sub of Object.values(cw.submissions || {})) {
                    for (const a of sub.attachments || []) localAttMap.set(a.id, a);
                  }
                }
                const mergeAtt = (a: Attachment): Attachment => {
                  const local = localAttMap.get(a.id);
                  if (!local) return a;
                  return {
                    ...a,
                    uri: a.uri || local.uri,
                    docContent: a.docContent || local.docContent,
                    previewData: a.previewData || local.previewData,
                  };
                };

                const sharedCourses = prev.courses.filter((c) => sharedIds.has(c.id));
                const sharedTopics = prev.topics.filter((t) => sharedIds.has(t.courseId));
                const sharedCw = prev.classwork.filter((cw) => sharedIds.has(cw.courseId));
                const sharedAnn = prev.announcements.filter((a) => sharedIds.has(a.courseId));

                const personalCourses = cloudData.courses.filter((c) => !sharedIds.has(c.id));
                const personalTopics = cloudData.topics.filter((t) => !sharedIds.has(t.courseId));
                const personalCw = cloudData.classwork
                  .filter((cw) => !sharedIds.has(cw.courseId))
                  .map((cw) => {
                    const mergedSubs: Record<string, StudentSubmission> = {};
                    for (const [sid, sub] of Object.entries(cw.submissions || {})) {
                      mergedSubs[sid] = {
                        ...sub,
                        attachments: (sub.attachments || []).map(mergeAtt),
                      };
                    }
                    return {
                      ...cw,
                      attachments: (cw.attachments || []).map(mergeAtt),
                      submissions: mergedSubs,
                    };
                  });
                const personalAnn = cloudData.announcements.filter((a) => !sharedIds.has(a.courseId));

                return {
                  ...cloudData,
                  currentUser: authUser,
                  courses: [...sharedCourses, ...personalCourses],
                  topics: [...sharedTopics, ...personalTopics],
                  classwork: [...sharedCw, ...personalCw],
                  announcements: [...sharedAnn, ...personalAnn],
                };
              });
            }
          },
          (err) => console.warn('Firestore snapshot error:', err)
        );

        // Subscribe to all real multi-user shared courses where this user is a teacher or student!
        const sharedQuery = query(
          collection(db, 'shared_courses'),
          where('memberIds', 'array-contains', authUser.id)
        );
        unsubShared = onSnapshot(
          sharedQuery,
          (snapshot) => {
            if (!mounted) return;
            const docs: SharedCourseDoc[] = [];
            snapshot.forEach((docSnap) => {
              const d = docSnap.data() as SharedCourseDoc;
              if (d && d.course) {
                docs.push(d);
                sharedCourseIdsRef.current.add(d.course.id);
              }
            });
            if (docs.length === 0) return;

            skipNextCloudWriteRef.current = true;
            setState((prev) => {
              const incomingIds = new Set(docs.map((d) => d.course.id));
              const localAttMap = new Map<string, Attachment>();
              for (const cw of prev.classwork) {
                for (const a of cw.attachments || []) localAttMap.set(a.id, a);
                for (const sub of Object.values(cw.submissions || {})) {
                  for (const a of sub.attachments || []) localAttMap.set(a.id, a);
                }
              }
              const mergeAtt = (a: Attachment): Attachment => {
                const local = localAttMap.get(a.id);
                if (!local) return a;
                return {
                  ...a,
                  uri: a.uri || local.uri,
                  docContent: a.docContent || local.docContent,
                  previewData: a.previewData || local.previewData,
                };
              };

              const mergedCourses: Course[] = docs.map((d) => {
                const isTeacher = (d.course.teachers || []).some((t) => t.id === authUser.id);
                return {
                  ...d.course,
                  role: isTeacher ? 'teacher' : 'student',
                };
              });

              const mergedTopics: Topic[] = docs.flatMap((d) => d.topics || []);
              const mergedAnnouncements: Announcement[] = docs.flatMap((d) =>
                (d.announcements || []).map((a) => ({
                  ...a,
                  attachments: (a.attachments || []).map(mergeAtt),
                }))
              );
              const mergedClasswork: ClassworkItem[] = docs.flatMap((d) =>
                (d.classwork || []).map((cw) => {
                  const subs: Record<string, StudentSubmission> = {};
                  for (const [sid, sub] of Object.entries(cw.submissions || {})) {
                    subs[sid] = {
                      ...sub,
                      attachments: (sub.attachments || []).map(mergeAtt),
                    };
                  }
                  return {
                    ...cw,
                    attachments: (cw.attachments || []).map(mergeAtt),
                    submissions: subs,
                  };
                })
              );

              return {
                ...prev,
                courses: [
                  ...mergedCourses,
                  ...prev.courses.filter((c) => !incomingIds.has(c.id)),
                ],
                topics: [
                  ...mergedTopics,
                  ...prev.topics.filter((t) => !incomingIds.has(t.courseId)),
                ],
                announcements: [
                  ...mergedAnnouncements,
                  ...prev.announcements.filter((a) => !incomingIds.has(a.courseId)),
                ],
                classwork: [
                  ...mergedClasswork,
                  ...prev.classwork.filter((cw) => !incomingIds.has(cw.courseId)),
                ],
              };
            });
          },
          (err) => console.warn('Shared courses snapshot error:', err)
        );

        // Subscribe to real-time cross-account notifications for this user
        const notifsCol = collection(db, 'user_notifications', authUser.id, 'items');
        unsubNotifs = onSnapshot(
          notifsCol,
          (snapshot) => {
            if (!mounted) return;
            const cloudNotifs: NotificationItem[] = [];
            snapshot.forEach((docSnap) => {
              const item = docSnap.data() as NotificationItem;
              if (item && item.id) cloudNotifs.push(item);
            });

            if (!initialNotifsLoadedRef.current) {
              cloudNotifs.forEach((n) => seenNotifIdsRef.current.add(n.id));
              initialNotifsLoadedRef.current = true;
            } else {
              // Trigger real-time in-app alert banner for newly arrived unread notifications!
              const brandNew = cloudNotifs
                .filter((n) => !n.read && !seenNotifIdsRef.current.has(n.id))
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
              brandNew.forEach((n) => seenNotifIdsRef.current.add(n.id));
              if (brandNew.length > 0) {
                setLiveAlert(brandNew[0]);
              }
            }

            if (cloudNotifs.length === 0) return;

            skipNextCloudWriteRef.current = true;
            setState((prev) => {
              const cloudIds = new Set(cloudNotifs.map((n) => n.id));
              const merged = [
                ...cloudNotifs,
                ...prev.notifications.filter((n) => !cloudIds.has(n.id)),
              ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
              return {
                ...prev,
                notifications: merged,
              };
            });
          },
          (err) => console.warn('Cloud notifications snapshot error:', err)
        );
      }
    })();

    return () => {
      mounted = false;
      if (unsubCloud) unsubCloud();
      if (unsubShared) unsubShared();
      if (unsubNotifs) unsubNotifs();
    };
  }, [storageKey, isCloudEnabled, authUser]);

  // Persist locally, to personal Firestore doc, and to any modified shared_courses docs
  useEffect(() => {
    if (!ready) return;

    (async () => {
      try {
        await AsyncStorage.setItem(storageKey, JSON.stringify(state));
      } catch {
        try {
          await AsyncStorage.setItem(storageKey, JSON.stringify(sanitizeStateForCloud(state)));
        } catch (e2) {
          console.warn('Failed to persist classroom state locally:', e2);
        }
      }

      if (isCloudEnabled && db && authUser) {
        // Sync any dirty shared courses to shared_courses/{courseId} so all teachers & students see changes live
        if (dirtySharedCourseIdsRef.current.size > 0) {
          const toSync = Array.from(dirtySharedCourseIdsRef.current);
          dirtySharedCourseIdsRef.current.clear();
          for (const cid of toSync) {
            const payload = buildSharedCoursePayload(cid, state);
            if (!payload) continue;
            try {
              await setDoc(doc(db, 'shared_courses', cid), payload);
              await setDoc(doc(db, 'course_codes', payload.course.code.toLowerCase()), {
                courseId: cid,
                updatedAt: payload.updatedAt,
              });
            } catch (e) {
              console.warn(`Failed to sync shared course ${cid}:`, e);
            }
          }
        }

        if (skipNextCloudWriteRef.current) {
          skipNextCloudWriteRef.current = false;
          return;
        }
        try {
          const userDocRef = doc(db, 'users', authUser.id, 'classroom', 'state');
          const cloudPayload = sanitizeStateForCloud(state);
          await setDoc(userDocRef, cloudPayload, { merge: true });
        } catch (e) {
          console.warn('Failed to sync state to Firestore:', e);
        }
      }
    })();
  }, [state, ready, storageKey, isCloudEnabled, authUser]);

  const createCourse = useCallback(
    (input: {
      name: string;
      section: string;
      subject: string;
      room: string;
      theme: CourseThemeKey;
    }): Course => {
      const newCourse: Course = {
        id: uid('course'),
        name: input.name.trim(),
        section: input.section.trim() || 'Section A',
        subject: input.subject.trim(),
        room: input.room.trim(),
        code: generateClassCode(),
        theme: input.theme,
        role: 'teacher',
        archived: false,
        teachers: [state.currentUser],
        // Real classes in cloud mode start with 0 students so real joined accounts appear cleanly
        students: isCloudEnabled
          ? []
          : [
              {
                id: 's-1',
                name: 'Bianca Villanueva',
                email: 'b.villanueva@pup.edu.ph',
                avatarColor: '#B80672',
              },
              {
                id: 's-2',
                name: 'Carlo Bautista',
                email: 'c.bautista@pup.edu.ph',
                avatarColor: '#C26401',
              },
            ],
        createdAt: new Date().toISOString(),
      };
      sharedCourseIdsRef.current.add(newCourse.id);
      markCourseDirtyForSharedSync(newCourse.id);
      setState((prev) => ({
        ...prev,
        courses: [newCourse, ...prev.courses],
      }));
      return newCourse;
    },
    [state.currentUser, isCloudEnabled, markCourseDirtyForSharedSync]
  );

  const joinCourse = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; message: string; course?: Course }> => {
      const code = rawCode.trim().toLowerCase();
      if (code.length < 5 || code.length > 8) {
        return { ok: false, message: 'Class codes are 5–8 letters or numbers with no spaces.' };
      }
      const existing = state.courses.find((c) => c.code.toLowerCase() === code);
      if (existing) {
        if (existing.archived) {
          markCourseDirtyForSharedSync(existing.id);
          setState((prev) => ({
            ...prev,
            courses: prev.courses.map((c) =>
              c.id === existing.id ? { ...c, archived: false } : c
            ),
          }));
          return { ok: true, message: `Restored and joined ${existing.name}`, course: existing };
        }
        return { ok: false, message: `You are already in "${existing.name}".` };
      }

      // 1. Real multi-user cloud lookup in Firestore (course_codes/{code} -> shared_courses/{courseId})
      if (isCloudEnabled && db && authUser) {
        try {
          const codeSnap = await getDoc(doc(db, 'course_codes', code));
          if (codeSnap.exists()) {
            const { courseId } = codeSnap.data() as { courseId?: string };
            if (courseId) {
              const sharedRef = doc(db, 'shared_courses', courseId);
              const sharedSnap = await getDoc(sharedRef);
              if (sharedSnap.exists()) {
                const sharedDoc = sharedSnap.data() as SharedCourseDoc;
                const isTeacher = (sharedDoc.course.teachers || []).some(
                  (t) => t.id === authUser.id
                );
                const alreadyStudent = (sharedDoc.course.students || []).some(
                  (s) => s.id === authUser.id
                );

                const updatedStudents =
                  isTeacher || alreadyStudent
                    ? sharedDoc.course.students || []
                    : [...(sharedDoc.course.students || []), authUser];

                const updatedMemberIds = Array.from(
                  new Set([...(sharedDoc.memberIds || []), authUser.id])
                );

                // Ensure student has an 'assigned' submission slot on every non-material classwork
                const updatedClasswork = (sharedDoc.classwork || []).map((cw) => {
                  if (isTeacher || cw.type === 'material' || cw.submissions?.[authUser.id]) {
                    return cw;
                  }
                  return {
                    ...cw,
                    submissions: {
                      ...(cw.submissions || {}),
                      [authUser.id]: {
                        studentId: authUser.id,
                        studentName: authUser.name,
                        studentAvatarColor: authUser.avatarColor,
                        state: 'assigned' as const,
                        attachments: [],
                        privateComments: [],
                      },
                    },
                  };
                });

                const updatedDoc: SharedCourseDoc = JSON.parse(
                  JSON.stringify({
                    ...sharedDoc,
                    course: {
                      ...sharedDoc.course,
                      students: updatedStudents,
                    },
                    classwork: updatedClasswork,
                    memberIds: updatedMemberIds,
                    updatedAt: new Date().toISOString(),
                  })
                );

                await setDoc(sharedRef, updatedDoc);
                sharedCourseIdsRef.current.add(courseId);

                const joinedCourse: Course = {
                  ...updatedDoc.course,
                  role: isTeacher ? 'teacher' : 'student',
                };

                setState((prev) => ({
                  ...prev,
                  courses: [
                    joinedCourse,
                    ...prev.courses.filter((c) => c.id !== courseId),
                  ],
                  topics: [
                    ...(updatedDoc.topics || []),
                    ...prev.topics.filter((t) => t.courseId !== courseId),
                  ],
                  announcements: [
                    ...(updatedDoc.announcements || []),
                    ...prev.announcements.filter((a) => a.courseId !== courseId),
                  ],
                  classwork: [
                    ...(updatedDoc.classwork || []),
                    ...prev.classwork.filter((cw) => cw.courseId !== courseId),
                  ],
                }));

                return {
                  ok: true,
                  message: `Joined ${joinedCourse.name}`,
                  course: joinedCourse,
                };
              }
            }
          } else if (code !== 'demo123') {
            return {
              ok: false,
              message: `No class found with code "${code}". Double-check the code with your teacher (or try "demo123").`,
            };
          }
        } catch (err) {
          console.warn('Firestore join lookup error:', err);
        }
      }

      // 2. Offline / Demo fallback (for "demo123" or Offline Demo Mode)
      const themes: CourseThemeKey[] = ['blue', 'teal', 'green', 'purple', 'orange', 'pink'];
      const theme = themes[code.charCodeAt(0) % themes.length];
      const newCourse: Course = {
        id: uid('course'),
        name:
          code === 'demo123'
            ? 'Cloud Native Architecture'
            : `Joined Class (${code.toUpperCase()})`,
        section: 'BSIT 3-1 • 1st Sem',
        subject: 'Elective',
        room: 'Room B-301',
        code,
        theme,
        role: 'student',
        archived: false,
        teachers: [
          {
            id: uid('t'),
            name: 'Prof. Adrian Navarro',
            email: 'a.navarro@pup.edu.ph',
            avatarColor: '#1967D2',
          },
        ],
        students: [state.currentUser],
        createdAt: new Date().toISOString(),
      };

      const welcomeAnnouncement: Announcement = {
        id: uid('ann'),
        courseId: newCourse.id,
        authorId: newCourse.teachers[0].id,
        authorName: newCourse.teachers[0].name,
        authorAvatarColor: newCourse.teachers[0].avatarColor,
        text: `Welcome to ${newCourse.name}! Check the Classwork tab for upcoming tasks and materials.`,
        attachments: [],
        comments: [],
        createdAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        courses: [newCourse, ...prev.courses],
        announcements: [welcomeAnnouncement, ...prev.announcements],
      }));
      return { ok: true, message: `Joined ${newCourse.name}`, course: newCourse };
    },
    [state.courses, state.currentUser, isCloudEnabled, authUser, markCourseDirtyForSharedSync]
  );

  const archiveCourse = useCallback(
    (courseId: string, archived: boolean) => {
      markCourseDirtyForSharedSync(courseId);
      setState((prev) => ({
        ...prev,
        courses: prev.courses.map((c) => (c.id === courseId ? { ...c, archived } : c)),
      }));
    },
    [markCourseDirtyForSharedSync]
  );

  const unenrollCourse = useCallback((courseId: string) => {
    setState((prev) => ({
      ...prev,
      courses: prev.courses.filter((c) => c.id !== courseId),
    }));
  }, []);

  const deleteCourse = useCallback((courseId: string) => {
    setState((prev) => ({
      ...prev,
      courses: prev.courses.filter((c) => c.id !== courseId),
      classwork: prev.classwork.filter((cw) => cw.courseId !== courseId),
      announcements: prev.announcements.filter((a) => a.courseId !== courseId),
      topics: prev.topics.filter((t) => t.courseId !== courseId),
    }));
  }, []);

  const addAnnouncement = useCallback(
    (courseId: string, text: string, attachments: Attachment[] = []) => {
      const trimmed = text.trim();
      if (!trimmed && attachments.length === 0) return;
      const newAnn: Announcement = {
        id: uid('ann'),
        courseId,
        authorId: state.currentUser.id,
        authorName: state.currentUser.name,
        authorAvatarColor: state.currentUser.avatarColor,
        text: trimmed,
        attachments,
        comments: [],
        createdAt: new Date().toISOString(),
      };
      markCourseDirtyForSharedSync(courseId);
      if (isCloudEnabled && attachments.length > 0) {
        attachments.forEach((att) => uploadSharedAttachmentToFirestore(att));
      }
      // Notify other class members about the new announcement
      const targetCourse = state.courses.find((c) => c.id === courseId);
      if (isCloudEnabled && targetCourse) {
        const recipients = [
          ...(targetCourse.teachers || []),
          ...(targetCourse.students || []),
        ].filter((u) => u.id !== state.currentUser.id);
        recipients.forEach((u) => {
          sendCloudNotification(u.id, {
            id: uid('notif'),
            title: `New announcement in ${targetCourse.name}`,
            body: `${state.currentUser.name}: ${trimmed || 'Shared an attachment'}`,
            courseId: targetCourse.id,
            courseName: targetCourse.name,
            courseTheme: targetCourse.theme,
            createdAt: new Date().toISOString(),
            read: false,
            kind: 'announcement',
          });
        });
      }
      setState((prev) => ({
        ...prev,
        announcements: [newAnn, ...prev.announcements],
      }));
    },
    [state.currentUser, state.courses, isCloudEnabled, markCourseDirtyForSharedSync, sendCloudNotification]
  );

  const deleteAnnouncement = useCallback(
    (announcementId: string) => {
      setState((prev) => {
        const target = prev.announcements.find((a) => a.id === announcementId);
        if (target) markCourseDirtyForSharedSync(target.courseId);
        return {
          ...prev,
          announcements: prev.announcements.filter((a) => a.id !== announcementId),
        };
      });
    },
    [markCourseDirtyForSharedSync]
  );

  const addAnnouncementComment = useCallback(
    (announcementId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setState((prev) => {
        const target = prev.announcements.find((a) => a.id === announcementId);
        if (target) markCourseDirtyForSharedSync(target.courseId);
        return {
          ...prev,
          announcements: prev.announcements.map((a) =>
            a.id === announcementId
              ? {
                  ...a,
                  comments: [
                    ...a.comments,
                    {
                      id: uid('ac'),
                      authorId: prev.currentUser.id,
                      authorName: prev.currentUser.name,
                      authorAvatarColor: prev.currentUser.avatarColor,
                      text: trimmed,
                      createdAt: new Date().toISOString(),
                    },
                  ],
                }
              : a
          ),
        };
      });
    },
    [markCourseDirtyForSharedSync]
  );

  const createTopic = useCallback(
    (courseId: string, name: string): Topic => {
      const newTopic: Topic = {
        id: uid('top'),
        courseId,
        name: name.trim(),
        order: Date.now(),
      };
      markCourseDirtyForSharedSync(courseId);
      setState((prev) => ({
        ...prev,
        topics: [...prev.topics, newTopic],
      }));
      return newTopic;
    },
    [markCourseDirtyForSharedSync]
  );

  const createClasswork = useCallback(
    (input: {
      courseId: string;
      topicId?: string;
      type: ClassworkType;
      title: string;
      description: string;
      points?: number;
      dueDate?: string;
      attachments?: Attachment[];
      questionChoices?: string[];
    }): ClassworkItem => {
      const course = state.courses.find((c) => c.id === input.courseId);
      const submissions: Record<string, StudentSubmission> = {};
      if (input.type !== 'material' && course) {
        for (const student of course.students) {
          submissions[student.id] = {
            studentId: student.id,
            studentName: student.name,
            studentAvatarColor: student.avatarColor,
            state: 'assigned',
            attachments: [],
            privateComments: [],
          };
        }
      }
      const newItem: ClassworkItem = {
        id: uid('cw'),
        courseId: input.courseId,
        topicId: input.topicId,
        type: input.type,
        title: input.title.trim(),
        description: input.description.trim(),
        points: input.type === 'material' ? undefined : input.points,
        dueDate: input.type === 'material' ? undefined : input.dueDate,
        createdAt: new Date().toISOString(),
        authorId: state.currentUser.id,
        authorName: state.currentUser.name,
        attachments: input.attachments ?? [],
        classComments: [],
        submissions,
        questionChoices: input.questionChoices,
        studentAnswers: input.type === 'question' ? {} : undefined,
      };

      markCourseDirtyForSharedSync(input.courseId);
      // Send live in-app notification ONLY to enrolled students (never to the teacher who posted it)
      if (isCloudEnabled && db && course && authUser) {
        const localStudentIds = (course.students || [])
          .map((u) => u.id)
          .filter((id) => id && id !== authUser.id);

        (async () => {
          const recipientSet = new Set<string>(localStudentIds);
          try {
            // Also fetch latest memberIds from shared_courses so recently-joined students always get notified
            const sharedSnap = await getDoc(doc(db!, 'shared_courses', course.id));
            if (sharedSnap.exists()) {
              const shared = sharedSnap.data() as SharedCourseDoc;
              const teacherIds = new Set((shared.course?.teachers || []).map((t) => t.id));
              for (const mid of shared.memberIds || []) {
                if (mid && mid !== authUser.id && !teacherIds.has(mid)) {
                  recipientSet.add(mid);
                }
              }
            }
          } catch {
            // fall back to localStudentIds
          }

          for (const recipientId of recipientSet) {
            await sendCloudNotification(recipientId, {
              id: uid('notif'),
              title: `New ${input.type}: "${newItem.title}"`,
              body: `${state.currentUser.name} posted a new ${input.type} in ${course.name} that needs your attention.`,
              courseId: course.id,
              courseName: course.name,
              courseTheme: course.theme,
              classworkId: newItem.id,
              createdAt: new Date().toISOString(),
              read: false,
              kind: 'assignment',
            });
          }
        })();
      }
      if (isCloudEnabled && input.attachments && input.attachments.length > 0) {
        input.attachments.forEach((att) => {
          uploadSharedAttachmentToFirestore(att).then((cloudUrl) => {
            if (!cloudUrl) return;
            markCourseDirtyForSharedSync(input.courseId);
            setState((prev) => ({
              ...prev,
              classwork: prev.classwork.map((cw) =>
                cw.id === newItem.id
                  ? {
                      ...cw,
                      attachments: cw.attachments.map((a) =>
                        a.id === att.id ? { ...a, url: cloudUrl } : a
                      ),
                    }
                  : cw
              ),
            }));
          });
        });
      }
      setState((prev) => ({
        ...prev,
        classwork: [newItem, ...prev.classwork],
      }));
      return newItem;
    },
    [state.courses, state.currentUser, isCloudEnabled, authUser, markCourseDirtyForSharedSync, sendCloudNotification]
  );

  const updateClasswork = useCallback(
    (
      classworkId: string,
      updates: {
        title: string;
        description: string;
        topicId?: string;
        points?: number;
        dueDate?: string;
        attachments: Attachment[];
      }
    ) => {
      if (isCloudEnabled && updates.attachments.length > 0) {
        updates.attachments.forEach((att) => uploadSharedAttachmentToFirestore(att));
      }
      setState((prev) => {
        const target = prev.classwork.find((cw) => cw.id === classworkId);
        if (target) markCourseDirtyForSharedSync(target.courseId);
        return {
          ...prev,
          classwork: prev.classwork.map((cw) =>
            cw.id === classworkId
              ? {
                  ...cw,
                  title: updates.title.trim(),
                  description: updates.description.trim(),
                  topicId: updates.topicId,
                  points: cw.type === 'material' ? undefined : updates.points,
                  dueDate: cw.type === 'material' ? undefined : updates.dueDate,
                  attachments: updates.attachments,
                  updatedAt: new Date().toISOString(),
                }
              : cw
          ),
        };
      });
    },
    [markCourseDirtyForSharedSync]
  );

  const deleteClasswork = useCallback(
    (classworkId: string) => {
      setState((prev) => {
        const target = prev.classwork.find((cw) => cw.id === classworkId);
        if (target) markCourseDirtyForSharedSync(target.courseId);
        return {
          ...prev,
          classwork: prev.classwork.filter((cw) => cw.id !== classworkId),
        };
      });
    },
    [markCourseDirtyForSharedSync]
  );

  const addClassworkComment = useCallback(
    (classworkId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setState((prev) => {
        const target = prev.classwork.find((cw) => cw.id === classworkId);
        if (target) markCourseDirtyForSharedSync(target.courseId);
        return {
          ...prev,
          classwork: prev.classwork.map((cw) =>
            cw.id === classworkId
              ? {
                  ...cw,
                  classComments: [
                    ...cw.classComments,
                    {
                      id: uid('cc'),
                      authorId: prev.currentUser.id,
                      authorName: prev.currentUser.name,
                      authorAvatarColor: prev.currentUser.avatarColor,
                      text: trimmed,
                      createdAt: new Date().toISOString(),
                    },
                  ],
                }
              : cw
          ),
        };
      });
    },
    [markCourseDirtyForSharedSync]
  );

  const answerQuestion = useCallback(
    (classworkId: string, answer: string) => {
      setState((prev) => {
        const target = prev.classwork.find((cw) => cw.id === classworkId);
        if (target) markCourseDirtyForSharedSync(target.courseId);
        const me = prev.currentUser;
        return {
          ...prev,
          classwork: prev.classwork.map((cw) => {
            if (cw.id !== classworkId) return cw;
            const existing = cw.submissions[me.id] ?? {
              studentId: me.id,
              studentName: me.name,
              studentAvatarColor: me.avatarColor,
              state: 'assigned' as const,
              attachments: [],
              privateComments: [],
            };
            const late = isPastDue(cw.dueDate);
            return {
              ...cw,
              studentAnswers: { ...(cw.studentAnswers ?? {}), [me.id]: answer },
              submissions: {
                ...cw.submissions,
                [me.id]: {
                  ...existing,
                  state: late ? 'turned_in_late' : 'turned_in',
                  turnedInAt: new Date().toISOString(),
                },
              },
            };
          }),
        };
      });
    },
    [markCourseDirtyForSharedSync]
  );

  const ensureMySubmission = (
    cw: ClassworkItem,
    me: User
  ): StudentSubmission => {
    return (
      cw.submissions[me.id] ?? {
        studentId: me.id,
        studentName: me.name,
        studentAvatarColor: me.avatarColor,
        state: 'assigned',
        attachments: [],
        privateComments: [],
      }
    );
  };

  const addSubmissionAttachment = useCallback(
    (classworkId: string, attachment: Attachment) => {
      setState((prev) => {
        const target = prev.classwork.find((cw) => cw.id === classworkId);
        if (target) markCourseDirtyForSharedSync(target.courseId);
        return {
          ...prev,
          classwork: prev.classwork.map((cw) => {
            if (cw.id !== classworkId) return cw;
            const sub = ensureMySubmission(cw, prev.currentUser);
            return {
              ...cw,
              submissions: {
                ...cw.submissions,
                [prev.currentUser.id]: {
                  ...sub,
                  attachments: [...sub.attachments, attachment],
                },
              },
            };
          }),
        };
      });

      // Upload file to Cloudinary (if configured) or Firestore shared_files, then save HTTPS URL on submission
      if (isCloudEnabled) {
        uploadSharedAttachmentToFirestore(attachment).then((cloudUrl) => {
          if (!cloudUrl) return;
          setState((prev) => {
            const target = prev.classwork.find((cw) => cw.id === classworkId);
            if (target) markCourseDirtyForSharedSync(target.courseId);
            return {
              ...prev,
              classwork: prev.classwork.map((cw) => {
                if (cw.id !== classworkId) return cw;
                const sub = cw.submissions[prev.currentUser.id];
                if (!sub) return cw;
                return {
                  ...cw,
                  submissions: {
                    ...cw.submissions,
                    [prev.currentUser.id]: {
                      ...sub,
                      attachments: sub.attachments.map((a) =>
                        a.id === attachment.id ? { ...a, url: cloudUrl } : a
                      ),
                    },
                  },
                };
              }),
            };
          });
        });
      }

      // Also attempt Firebase Storage upload if enabled
      if (isCloudEnabled && attachment.uri && authUser) {
        const path = `submissions/${authUser.id}/${classworkId}/${attachment.id}_${attachment.name}`;
        uploadFileToFirebaseStorage(attachment.uri, path).then((cloudUrl) => {
          if (cloudUrl && cloudUrl !== attachment.uri) {
            setState((prev) => ({
              ...prev,
              classwork: prev.classwork.map((cw) => {
                if (cw.id !== classworkId) return cw;
                const sub = cw.submissions[prev.currentUser.id];
                if (!sub) return cw;
                return {
                  ...cw,
                  submissions: {
                    ...cw.submissions,
                    [prev.currentUser.id]: {
                      ...sub,
                      attachments: sub.attachments.map((a) =>
                        a.id === attachment.id ? { ...a, url: cloudUrl } : a
                      ),
                    },
                  },
                };
              }),
            }));
          }
        });
      }
    },
    [isCloudEnabled, authUser]
  );

  const removeSubmissionAttachment = useCallback(
    (classworkId: string, attachmentId: string) => {
      setState((prev) => {
        const target = prev.classwork.find((cw) => cw.id === classworkId);
        if (target) markCourseDirtyForSharedSync(target.courseId);
        return {
          ...prev,
          classwork: prev.classwork.map((cw) => {
            if (cw.id !== classworkId) return cw;
            const sub = ensureMySubmission(cw, prev.currentUser);
            return {
              ...cw,
              submissions: {
                ...cw.submissions,
                [prev.currentUser.id]: {
                  ...sub,
                  attachments: sub.attachments.filter((a) => a.id !== attachmentId),
                },
              },
            };
          }),
        };
      });
    },
    [markCourseDirtyForSharedSync]
  );

  const turnInWork = useCallback(
    (classworkId: string) => {
      setState((prev) => {
        const target = prev.classwork.find((cw) => cw.id === classworkId);
        if (target) {
          markCourseDirtyForSharedSync(target.courseId);
          const targetCourse = prev.courses.find((c) => c.id === target.courseId);
          if (isCloudEnabled && targetCourse) {
            (targetCourse.teachers || [])
              .filter((t) => t.id !== prev.currentUser.id)
              .forEach((teacher) => {
                sendCloudNotification(teacher.id, {
                  id: uid('notif'),
                  title: `${prev.currentUser.name} turned in "${target.title}"`,
                  body: `Submitted in ${targetCourse.name} — ready for review.`,
                  courseId: targetCourse.id,
                  courseName: targetCourse.name,
                  courseTheme: targetCourse.theme,
                  classworkId: target.id,
                  createdAt: new Date().toISOString(),
                  read: false,
                  kind: 'submission',
                });
              });
          }
        }
        return {
          ...prev,
          classwork: prev.classwork.map((cw) => {
            if (cw.id !== classworkId) return cw;
            const sub = ensureMySubmission(cw, prev.currentUser);
            const late = isPastDue(cw.dueDate);
            return {
              ...cw,
              submissions: {
                ...cw.submissions,
                [prev.currentUser.id]: {
                  ...sub,
                  state: late ? 'turned_in_late' : 'turned_in',
                  turnedInAt: new Date().toISOString(),
                },
              },
            };
          }),
        };
      });
    },
    [isCloudEnabled, markCourseDirtyForSharedSync, sendCloudNotification]
  );

  const unsubmitWork = useCallback(
    (classworkId: string) => {
      setState((prev) => {
        const target = prev.classwork.find((cw) => cw.id === classworkId);
        if (target) markCourseDirtyForSharedSync(target.courseId);
        return {
          ...prev,
          classwork: prev.classwork.map((cw) => {
            if (cw.id !== classworkId) return cw;
            const sub = ensureMySubmission(cw, prev.currentUser);
            return {
              ...cw,
              submissions: {
                ...cw.submissions,
                [prev.currentUser.id]: {
                  ...sub,
                  state: 'assigned',
                  turnedInAt: undefined,
                },
              },
            };
          }),
        };
      });
    },
    [markCourseDirtyForSharedSync]
  );

  const addPrivateComment = useCallback(
    (classworkId: string, studentId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setState((prev) => {
        const target = prev.classwork.find((cw) => cw.id === classworkId);
        if (target) markCourseDirtyForSharedSync(target.courseId);
        return {
          ...prev,
          classwork: prev.classwork.map((cw) => {
            if (cw.id !== classworkId) return cw;
            const existing = cw.submissions[studentId] ?? {
              studentId,
              studentName: prev.currentUser.name,
              studentAvatarColor: prev.currentUser.avatarColor,
              state: 'assigned' as const,
              attachments: [],
              privateComments: [],
            };
            return {
              ...cw,
              submissions: {
                ...cw.submissions,
                [studentId]: {
                  ...existing,
                  privateComments: [
                    ...existing.privateComments,
                    {
                      id: uid('pc'),
                      authorId: prev.currentUser.id,
                      authorName: prev.currentUser.name,
                      authorAvatarColor: prev.currentUser.avatarColor,
                      text: trimmed,
                      createdAt: new Date().toISOString(),
                    },
                  ],
                },
              },
            };
          }),
        };
      });
    },
    [markCourseDirtyForSharedSync]
  );

  const gradeAndReturnSubmission = useCallback(
    (classworkId: string, studentId: string, grade: number) => {
      setState((prev) => {
        const cwTarget = prev.classwork.find((c) => c.id === classworkId);
        if (cwTarget) markCourseDirtyForSharedSync(cwTarget.courseId);
        const course = cwTarget
          ? prev.courses.find((c) => c.id === cwTarget.courseId)
          : undefined;
        const studentSub = cwTarget?.submissions[studentId];

        if (isCloudEnabled && cwTarget && course) {
          sendCloudNotification(studentId, {
            id: uid('notif'),
            title: `Graded: "${cwTarget.title}"`,
            body: `${prev.currentUser.name} returned your work — ${grade}${
              cwTarget.points ? `/${cwTarget.points}` : ''
            }`,
            courseId: course.id,
            courseName: course.name,
            courseTheme: course.theme,
            classworkId: cwTarget.id,
            createdAt: new Date().toISOString(),
            read: false,
            kind: 'grade',
          });
        }

        const notif: NotificationItem | null =
          cwTarget && course && studentSub
            ? {
                id: uid('notif'),
                title: `Returned grade to ${studentSub.studentName}`,
                body: `${cwTarget.title} — ${grade}${cwTarget.points ? `/${cwTarget.points}` : ''}`,
                courseId: course.id,
                courseName: course.name,
                courseTheme: course.theme,
                classworkId: cwTarget.id,
                createdAt: new Date().toISOString(),
                read: false,
                kind: 'grade',
              }
            : null;

        return {
          ...prev,
          classwork: prev.classwork.map((cw) => {
            if (cw.id !== classworkId) return cw;
            const existing = cw.submissions[studentId];
            if (!existing) return cw;
            return {
              ...cw,
              submissions: {
                ...cw.submissions,
                [studentId]: {
                  ...existing,
                  state: 'graded',
                  grade,
                  returnedAt: new Date().toISOString(),
                },
              },
            };
          }),
          notifications: notif ? [notif, ...prev.notifications] : prev.notifications,
        };
      });
    },
    []
  );

  const markNotificationRead = useCallback(
    (notificationId: string) => {
      setState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === notificationId ? { ...n, read: true } : n
        ),
      }));
      if (isCloudEnabled && db && authUser) {
        setDoc(
          doc(db, 'user_notifications', authUser.id, 'items', notificationId),
          { read: true },
          { merge: true }
        ).catch(() => {});
      }
    },
    [isCloudEnabled, authUser]
  );

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => {
      if (isCloudEnabled && db && authUser) {
        prev.notifications
          .filter((n) => !n.read)
          .forEach((n) => {
            setDoc(
              doc(db!, 'user_notifications', authUser.id, 'items', n.id),
              { read: true },
              { merge: true }
            ).catch(() => {});
          });
      }
      return {
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, read: true })),
      };
    });
  }, [isCloudEnabled, authUser]);

  const resetDemoData = useCallback(async () => {
    const fresh = createInitialSeedState();
    setState(fresh);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  }, []);

  const dismissLiveAlert = useCallback(() => setLiveAlert(null), []);

  const unreadNotificationCount = state.notifications.filter((n) => !n.read).length;

  return (
    <ClassroomContext.Provider
      value={{
        ready,
        currentUser: state.currentUser,
        courses: state.courses,
        topics: state.topics,
        classwork: state.classwork,
        announcements: state.announcements,
        notifications: state.notifications,
        unreadNotificationCount,
        liveAlert,
        dismissLiveAlert,
        createCourse,
        joinCourse,
        archiveCourse,
        unenrollCourse,
        deleteCourse,
        addAnnouncement,
        deleteAnnouncement,
        addAnnouncementComment,
        createTopic,
        createClasswork,
        updateClasswork,
        deleteClasswork,
        addClassworkComment,
        answerQuestion,
        addSubmissionAttachment,
        removeSubmissionAttachment,
        turnInWork,
        unsubmitWork,
        addPrivateComment,
        gradeAndReturnSubmission,
        markNotificationRead,
        markAllNotificationsRead,
        resetDemoData,
      }}
    >
      {children}
    </ClassroomContext.Provider>
  );
};

export function useClassroom(): ClassroomContextValue {
  const ctx = useContext(ClassroomContext);
  if (!ctx) throw new Error('useClassroom must be used inside ClassroomProvider');
  return ctx;
}
