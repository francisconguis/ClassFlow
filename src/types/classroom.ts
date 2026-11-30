import { CourseThemeKey } from '../theme/classroomTheme';

export interface User {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  roleLabel?: string;
}

export type AttachmentType = 'file' | 'image' | 'link' | 'doc';

export interface SlidePreviewItem {
  index: number;
  title: string;
  bullets: string[];
  bgColor?: string;
  images?: string[];
}

export interface SheetPreviewItem {
  name: string;
  rows: string[][];
}

export interface DocPreviewBlock {
  type: 'heading' | 'paragraph';
  text: string;
}

export type OfficePreviewData =
  | { kind: 'slides'; slides: SlidePreviewItem[] }
  | { kind: 'spreadsheet'; sheets: SheetPreviewItem[] }
  | { kind: 'document'; blocks: DocPreviewBlock[] };

export interface Attachment {
  id: string;
  type: AttachmentType;
  name: string;
  uri?: string;
  url?: string;
  mimeType?: string;
  sizeBytes?: number;
  docContent?: string;
  previewData?: OfficePreviewData;
  addedAt: string;
}

export interface Comment {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatarColor: string;
  text: string;
  createdAt: string;
}

export type SubmissionState =
  | 'assigned'
  | 'turned_in'
  | 'turned_in_late'
  | 'graded';

export interface StudentSubmission {
  studentId: string;
  studentName: string;
  studentAvatarColor: string;
  state: SubmissionState;
  attachments: Attachment[];
  turnedInAt?: string;
  grade?: number;
  returnedAt?: string;
  privateComments: Comment[];
}

export type ClassworkType = 'assignment' | 'quiz' | 'question' | 'material';

export interface Topic {
  id: string;
  courseId: string;
  name: string;
  order: number;
}

export interface ClassworkItem {
  id: string;
  courseId: string;
  topicId?: string;
  type: ClassworkType;
  title: string;
  description: string;
  points?: number; // undefined = ungraded
  dueDate?: string; // ISO string
  createdAt: string;
  updatedAt?: string;
  authorId: string;
  authorName: string;
  attachments: Attachment[];
  classComments: Comment[];
  // Keyed by studentId
  submissions: Record<string, StudentSubmission>;
  // For 'question' type
  questionChoices?: string[];
  studentAnswers?: Record<string, string>;
}

export interface Announcement {
  id: string;
  courseId: string;
  authorId: string;
  authorName: string;
  authorAvatarColor: string;
  text: string;
  attachments: Attachment[];
  comments: Comment[];
  createdAt: string;
}

export interface Course {
  id: string;
  name: string;
  section: string;
  subject: string;
  room: string;
  code: string;
  theme: CourseThemeKey;
  role: 'student' | 'teacher';
  archived: boolean;
  teachers: User[];
  students: User[];
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  courseId: string;
  courseName: string;
  courseTheme: CourseThemeKey;
  classworkId?: string;
  createdAt: string;
  read: boolean;
  kind: 'assignment' | 'grade' | 'comment' | 'announcement' | 'submission';
}

export type AppScreen =
  | { name: 'home' }
  | { name: 'course'; courseId: string; initialTab?: 'stream' | 'classwork' | 'people' }
  | { name: 'assignment'; courseId: string; classworkId: string }
  | { name: 'todo'; courseIdFilter?: string }
  | { name: 'calendar' }
  | { name: 'notifications' }
  | { name: 'archived' }
  | { name: 'folders' }
  | { name: 'settings' };
