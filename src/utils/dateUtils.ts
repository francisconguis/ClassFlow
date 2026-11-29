import { ClassworkItem, StudentSubmission } from '../types/classroom';

const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatTime12h(date: Date): string {
  let hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  const minStr = minutes < 10 ? `0${minutes}` : `${minutes}`;
  return `${hours}:${minStr} ${ampm}`;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function formatDueDate(iso?: string, prefix = 'Due '): string {
  if (!iso) return 'No due date';
  const date = new Date(iso);
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  const time = formatTime12h(date);

  if (isSameDay(date, now)) {
    return `${prefix}Today, ${time}`;
  }
  if (isSameDay(date, tomorrow)) {
    return `${prefix}Tomorrow, ${time}`;
  }
  if (isSameDay(date, yesterday)) {
    return `${prefix}Yesterday, ${time}`;
  }
  return `${prefix}${MONTHS_SHORT[date.getMonth()]} ${date.getDate()}, ${time}`;
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (isSameDay(date, now)) {
    return formatTime12h(date);
  }
  if (isSameDay(date, yesterday)) {
    return 'Yesterday';
  }
  return `${MONTHS_SHORT[date.getMonth()]} ${date.getDate()}`;
}

export function formatDayHeader(date: Date): string {
  return `${DAYS_SHORT[date.getDay()]}, ${MONTHS_SHORT[date.getMonth()]} ${date.getDate()}`;
}

export function isPastDue(iso?: string): boolean {
  if (!iso) return false;
  return new Date(iso).getTime() < Date.now();
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export interface ComputedSubmissionBadge {
  label: string;
  color: string;
  isMissing: boolean;
  isSubmitted: boolean;
  isGraded: boolean;
}

export function getSubmissionBadge(
  item: ClassworkItem,
  submission?: StudentSubmission
): ComputedSubmissionBadge {
  const pastDue = isPastDue(item.dueDate);

  if (!submission || submission.state === 'assigned') {
    if (pastDue) {
      return {
        label: 'Missing',
        color: '#D93025',
        isMissing: true,
        isSubmitted: false,
        isGraded: false,
      };
    }
    return {
      label: 'Assigned',
      color: '#137333',
      isMissing: false,
      isSubmitted: false,
      isGraded: false,
    };
  }

  if (submission.state === 'graded') {
    const scoreText =
      submission.grade !== undefined && item.points !== undefined
        ? `${submission.grade}/${item.points}`
        : 'Graded';
    return {
      label: scoreText,
      color: '#137333',
      isMissing: false,
      isSubmitted: true,
      isGraded: true,
    };
  }

  if (submission.state === 'turned_in_late') {
    return {
      label: 'Done late',
      color: '#5F6368',
      isMissing: false,
      isSubmitted: true,
      isGraded: false,
    };
  }

  return {
    label: 'Turned in',
    color: '#3C4043',
    isMissing: false,
    isSubmitted: true,
    isGraded: false,
  };
}

export function daysFromNowISO(daysOffset: number, hour = 23, minute = 59): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function hoursAgoISO(hoursAgo: number): string {
  const d = new Date(Date.now() - hoursAgo * 3600 * 1000);
  return d.toISOString();
}
