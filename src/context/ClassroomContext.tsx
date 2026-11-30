import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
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
  if (att.uri && (!att.uri.startsWith('data:') || att.uri.length < 40_000)) {
    clean.uri = att.uri;
  }
  if (att.mimeType) clean.mimeType = att.mimeType;
  if (att.sizeBytes !== undefined) clean.sizeBytes = att.sizeBytes;
  if (att.docContent && att.docContent.length < 40_000) clean.docContent = att.docContent;
  return clean;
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

  // Course actions
  createCourse: (input: {
    name: string;
    section: string;
    subject: string;
    room: string;
    theme: CourseThemeKey;
  }) => Course;
  joinCourse: (code: string) => { ok: boolean; message: string; course?: Course };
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
  const skipNextCloudWriteRef = useRef(false);

  const storageKey = authUser ? `${STORAGE_KEY}_${authUser.id}` : STORAGE_KEY;

  // Keep currentUser synced with authenticated Google or Demo user
  useEffect(() => {
    if (!authUser) return;
    setState((prev) => ({
      ...prev,
      currentUser: authUser,
    }));
  }, [authUser]);

  // Load from AsyncStorage and subscribe to Cloud Firestore when Google Auth is active
  useEffect(() => {
    let mounted = true;
    let unsubCloud: (() => void) | undefined;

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
                // Preserve local in-memory file URIs & previewData that were stripped for Firestore's 1MB limit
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
                return {
                  ...cloudData,
                  currentUser: authUser,
                  classwork: cloudData.classwork.map((cw) => {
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
                  }),
                };
              });
            }
          },
          (err) => console.warn('Firestore snapshot error:', err)
        );
      }
    })();

    return () => {
      mounted = false;
      if (unsubCloud) unsubCloud();
    };
  }, [storageKey, isCloudEnabled, authUser]);

  // Persist locally & to Cloud Firestore safely (never throws synchronously)
  useEffect(() => {
    if (!ready) return;

    (async () => {
      try {
        await AsyncStorage.setItem(storageKey, JSON.stringify(state));
      } catch {
        // If browser localStorage exceeds 5MB quota due to large base64 files, save compact copy
        try {
          await AsyncStorage.setItem(storageKey, JSON.stringify(sanitizeStateForCloud(state)));
        } catch (e2) {
          console.warn('Failed to persist classroom state locally:', e2);
        }
      }

      if (isCloudEnabled && db && authUser) {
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
        students: [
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
      setState((prev) => ({
        ...prev,
        courses: [newCourse, ...prev.courses],
      }));
      return newCourse;
    },
    [state.currentUser]
  );

  const joinCourse = useCallback(
    (rawCode: string): { ok: boolean; message: string; course?: Course } => {
      const code = rawCode.trim().toLowerCase();
      if (code.length < 5 || code.length > 8) {
        return { ok: false, message: 'Class codes are 5–8 letters or numbers with no spaces.' };
      }
      const existing = state.courses.find((c) => c.code.toLowerCase() === code);
      if (existing) {
        if (existing.archived) {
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
    [state.courses, state.currentUser]
  );

  const archiveCourse = useCallback((courseId: string, archived: boolean) => {
    setState((prev) => ({
      ...prev,
      courses: prev.courses.map((c) => (c.id === courseId ? { ...c, archived } : c)),
    }));
  }, []);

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
      setState((prev) => ({
        ...prev,
        announcements: [newAnn, ...prev.announcements],
      }));
    },
    [state.currentUser]
  );

  const deleteAnnouncement = useCallback((announcementId: string) => {
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.filter((a) => a.id !== announcementId),
    }));
  }, []);

  const addAnnouncementComment = useCallback(
    (announcementId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setState((prev) => ({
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
      }));
    },
    []
  );

  const createTopic = useCallback((courseId: string, name: string): Topic => {
    const newTopic: Topic = {
      id: uid('top'),
      courseId,
      name: name.trim(),
      order: Date.now(),
    };
    setState((prev) => ({
      ...prev,
      topics: [...prev.topics, newTopic],
    }));
    return newTopic;
  }, []);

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

      const notif: NotificationItem | null = course
        ? {
            id: uid('notif'),
            title: `Posted ${input.type}: "${newItem.title}"`,
            body: `You created a new ${input.type} in ${course.name}.`,
            courseId: course.id,
            courseName: course.name,
            courseTheme: course.theme,
            classworkId: newItem.id,
            createdAt: new Date().toISOString(),
            read: false,
            kind: 'assignment',
          }
        : null;

      setState((prev) => ({
        ...prev,
        classwork: [newItem, ...prev.classwork],
        notifications: notif ? [notif, ...prev.notifications] : prev.notifications,
      }));
      return newItem;
    },
    [state.courses, state.currentUser]
  );

  const addClassworkComment = useCallback((classworkId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setState((prev) => ({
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
    }));
  }, []);

  const answerQuestion = useCallback((classworkId: string, answer: string) => {
    setState((prev) => {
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
  }, []);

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
      setState((prev) => ({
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
      }));

      // If signed into Firebase, upload local file/photo to Firebase Storage in background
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

  const removeSubmissionAttachment = useCallback((classworkId: string, attachmentId: string) => {
    setState((prev) => ({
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
    }));
  }, []);

  const turnInWork = useCallback((classworkId: string) => {
    setState((prev) => ({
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
    }));
  }, []);

  const unsubmitWork = useCallback((classworkId: string) => {
    setState((prev) => ({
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
    }));
  }, []);

  const addPrivateComment = useCallback(
    (classworkId: string, studentId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setState((prev) => ({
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
      }));
    },
    []
  );

  const gradeAndReturnSubmission = useCallback(
    (classworkId: string, studentId: string, grade: number) => {
      setState((prev) => {
        const cwTarget = prev.classwork.find((c) => c.id === classworkId);
        const course = cwTarget
          ? prev.courses.find((c) => c.id === cwTarget.courseId)
          : undefined;
        const studentSub = cwTarget?.submissions[studentId];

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

  const markNotificationRead = useCallback((notificationId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const resetDemoData = useCallback(async () => {
    const fresh = createInitialSeedState();
    setState(fresh);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  }, []);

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
