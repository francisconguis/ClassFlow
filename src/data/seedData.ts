import {
  Announcement,
  ClassworkItem,
  Course,
  NotificationItem,
  Topic,
  User,
} from '../types/classroom';
import { daysFromNowISO, hoursAgoISO } from '../utils/dateUtils';

export const CURRENT_USER: User = {
  id: 'user-me',
  name: 'Alex Rivera',
  email: 'alex.rivera@pup.edu.ph',
  avatarColor: '#1A73E8',
  roleLabel: 'Student & Peer Mentor',
};

const PROF_SANTOS: User = {
  id: 't-santos',
  name: 'Prof. Marco Santos',
  email: 'm.santos@pup.edu.ph',
  avatarColor: '#1967D2',
};

const DR_CRUZ: User = {
  id: 't-cruz',
  name: 'Dr. Elena Cruz',
  email: 'e.cruz@pup.edu.ph',
  avatarColor: '#007B83',
};

const ENGR_REYES: User = {
  id: 't-reyes',
  name: 'Engr. Paolo Reyes',
  email: 'p.reyes@pup.edu.ph',
  avatarColor: '#137333',
};

const PROF_MENDOZA: User = {
  id: 't-mendoza',
  name: 'Prof. Liza Mendoza',
  email: 'l.mendoza@pup.edu.ph',
  avatarColor: '#7627BB',
};

const CLASSMATES: User[] = [
  { id: 's-1', name: 'Bianca Villanueva', email: 'b.villanueva@pup.edu.ph', avatarColor: '#B80672' },
  { id: 's-2', name: 'Carlo Bautista', email: 'c.bautista@pup.edu.ph', avatarColor: '#C26401' },
  { id: 's-3', name: 'Danielle Lim', email: 'd.lim@pup.edu.ph', avatarColor: '#007B83' },
  { id: 's-4', name: 'Ethan Morales', email: 'e.morales@pup.edu.ph', avatarColor: '#137333' },
  { id: 's-5', name: 'Francesca Tan', email: 'f.tan@pup.edu.ph', avatarColor: '#7627BB' },
  { id: 's-6', name: 'Gabriel Aquino', email: 'g.aquino@pup.edu.ph', avatarColor: '#3C4043' },
];

export interface SeedState {
  currentUser: User;
  courses: Course[];
  topics: Topic[];
  classwork: ClassworkItem[];
  announcements: Announcement[];
  notifications: NotificationItem[];
}

export function createInitialSeedState(): SeedState {
  const courses: Course[] = [
    {
      id: 'c-sia',
      name: 'Systems Integration and Architecture 1',
      section: 'BSIT 3-1 • 1st Sem',
      subject: 'COMP 019',
      room: 'Room E-402 / Online',
      code: 'sia301a',
      theme: 'blue',
      role: 'student',
      archived: false,
      teachers: [PROF_SANTOS],
      students: [CURRENT_USER, ...CLASSMATES],
      createdAt: hoursAgoISO(720),
    },
    {
      id: 'c-ias',
      name: 'Information Assurance and Security 1',
      section: 'BSIT 3-1 • Lab & Lecture',
      subject: 'COMP 020',
      room: 'IT Lab 3',
      code: 'ias302b',
      theme: 'teal',
      role: 'student',
      archived: false,
      teachers: [DR_CRUZ],
      students: [CURRENT_USER, ...CLASSMATES.slice(0, 5)],
      createdAt: hoursAgoISO(700),
    },
    {
      id: 'c-web',
      name: 'Web Development & Cloud Systems',
      section: 'BSIT 3-1',
      subject: 'INTE 304',
      room: 'Room W-210',
      code: 'wdc303c',
      theme: 'green',
      role: 'student',
      archived: false,
      teachers: [ENGR_REYES],
      students: [CURRENT_USER, ...CLASSMATES.slice(1, 6)],
      createdAt: hoursAgoISO(680),
    },
    {
      id: 'c-qtm',
      name: 'Quantitative Methods',
      section: 'BSIT 3-1',
      subject: 'MATH 301',
      room: 'Room S-305',
      code: 'qtm304d',
      theme: 'purple',
      role: 'student',
      archived: false,
      teachers: [PROF_MENDOZA],
      students: [CURRENT_USER, ...CLASSMATES.slice(0, 4)],
      createdAt: hoursAgoISO(650),
    },
    {
      id: 'c-teach-mobile',
      name: 'Mobile App Dev Study Group',
      section: 'BSIT 3-1 • React Native & Expo',
      subject: 'Peer Workshop',
      room: 'Innovation Hub',
      code: 'dev2026',
      theme: 'orange',
      role: 'teacher',
      archived: false,
      teachers: [CURRENT_USER],
      students: CLASSMATES.slice(0, 4),
      createdAt: hoursAgoISO(500),
    },
    {
      id: 'c-archived-dsa',
      name: 'Data Structures and Algorithms',
      section: 'BSIT 2-1 • AY 2025-2026',
      subject: 'COMP 009',
      room: 'IT Lab 1',
      code: 'dsa201z',
      theme: 'slate',
      role: 'student',
      archived: true,
      teachers: [PROF_SANTOS],
      students: [CURRENT_USER, ...CLASSMATES.slice(0, 3)],
      createdAt: hoursAgoISO(2400),
    },
  ];

  const topics: Topic[] = [
    { id: 'top-sia-1', courseId: 'c-sia', name: 'Projects & Integrations', order: 0 },
    { id: 'top-sia-2', courseId: 'c-sia', name: 'Lab Exercises', order: 1 },
    { id: 'top-sia-3', courseId: 'c-sia', name: 'Lecture Materials', order: 2 },
    { id: 'top-ias-1', courseId: 'c-ias', name: 'Week 6 — Cryptography & Auth', order: 0 },
    { id: 'top-ias-2', courseId: 'c-ias', name: 'Weekly Assessments', order: 1 },
    { id: 'top-web-1', courseId: 'c-web', name: 'Cloud Deployment Milestones', order: 0 },
    { id: 'top-qtm-1', courseId: 'c-qtm', name: 'Problem Sets', order: 0 },
    { id: 'top-teach-1', courseId: 'c-teach-mobile', name: 'Expo Hands-on Labs', order: 0 },
  ];

  const classwork: ClassworkItem[] = [
    // SIA 1: Assigned (due tomorrow)
    {
      id: 'cw-sia-1',
      courseId: 'c-sia',
      topicId: 'top-sia-1',
      type: 'assignment',
      title: 'Project 3: Mobile Systems Integration Prototype',
      description:
        'Build a cross-platform mobile application prototype using React Native (Expo Go) that demonstrates client-side state persistence, file attachment workflows, and responsive mobile UI patterns.\n\nSubmission Requirements:\n1. Attach your architecture diagram (PDF or PNG) or project documentation.\n2. Include a link to your repository or demo recording.\n3. Click "Turn in" before the deadline.',
      points: 100,
      dueDate: daysFromNowISO(1, 23, 59),
      createdAt: hoursAgoISO(36),
      authorId: PROF_SANTOS.id,
      authorName: PROF_SANTOS.name,
      attachments: [
        {
          id: 'att-sia-1',
          type: 'file',
          name: 'SIA1_Project3_Rubric.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 428100,
          docContent:
            'PROJECT 3 GRADING RUBRIC (100 pts)\n\n• UI/UX Fidelity & Responsiveness — 30 pts\n• File Upload & Submission Workflow — 30 pts\n• Data Persistence & Architecture — 25 pts\n• Documentation & Demo Walkthrough — 15 pts',
          addedAt: hoursAgoISO(36),
        },
        {
          id: 'att-sia-2',
          type: 'link',
          name: 'Expo Documentation — Getting Started',
          url: 'https://docs.expo.dev',
          addedAt: hoursAgoISO(36),
        },
      ],
      classComments: [
        {
          id: 'cc-1',
          authorId: CLASSMATES[0].id,
          authorName: CLASSMATES[0].name,
          authorAvatarColor: CLASSMATES[0].avatarColor,
          text: 'Sir, can we submit multiple screenshots together with our PDF report?',
          createdAt: hoursAgoISO(14),
        },
        {
          id: 'cc-2',
          authorId: PROF_SANTOS.id,
          authorName: PROF_SANTOS.name,
          authorAvatarColor: PROF_SANTOS.avatarColor,
          text: 'Yes Bianca! You can attach multiple files, images, and links under "Your work" before tapping Turn in.',
          createdAt: hoursAgoISO(12),
        },
      ],
      submissions: {
        [CURRENT_USER.id]: {
          studentId: CURRENT_USER.id,
          studentName: CURRENT_USER.name,
          studentAvatarColor: CURRENT_USER.avatarColor,
          state: 'assigned',
          attachments: [],
          privateComments: [],
        },
      },
    },
    // SIA 1: Missing (past due)
    {
      id: 'cw-sia-2',
      courseId: 'c-sia',
      topicId: 'top-sia-2',
      type: 'assignment',
      title: 'Exercise 2: Workato Integration Flow Reflection',
      description:
        'Upload your Workato Foundations Level 1 & 2 completion certificates along with a 1-page reflection on how iPaaS platforms simplify enterprise system integration.',
      points: 50,
      dueDate: daysFromNowISO(-2, 23, 59),
      createdAt: hoursAgoISO(140),
      authorId: PROF_SANTOS.id,
      authorName: PROF_SANTOS.name,
      attachments: [
        {
          id: 'att-sia-3',
          type: 'doc',
          name: 'Exercise_2_Guide.docx',
          docContent:
            'Exercise 2 Instructions:\n1. Export your Workato certificate as PDF.\n2. Attach it using "+ Add work" -> Upload file.\n3. Write a brief summary of triggers, actions, and connectors.',
          addedAt: hoursAgoISO(140),
        },
      ],
      classComments: [],
      submissions: {
        [CURRENT_USER.id]: {
          studentId: CURRENT_USER.id,
          studentName: CURRENT_USER.name,
          studentAvatarColor: CURRENT_USER.avatarColor,
          state: 'assigned',
          attachments: [],
          privateComments: [],
        },
      },
    },
    // SIA 1: Graded (96/100)
    {
      id: 'cw-sia-3',
      courseId: 'c-sia',
      topicId: 'top-sia-2',
      type: 'assignment',
      title: 'Exercise 1: REST & Webhook Integration Lab',
      description:
        'Connect Google Sheets to an EventPass webhook endpoint and verify end-to-end payload delivery.',
      points: 100,
      dueDate: daysFromNowISO(-8, 23, 59),
      createdAt: hoursAgoISO(300),
      authorId: PROF_SANTOS.id,
      authorName: PROF_SANTOS.name,
      attachments: [],
      classComments: [],
      submissions: {
        [CURRENT_USER.id]: {
          studentId: CURRENT_USER.id,
          studentName: CURRENT_USER.name,
          studentAvatarColor: CURRENT_USER.avatarColor,
          state: 'graded',
          grade: 96,
          turnedInAt: hoursAgoISO(210),
          returnedAt: hoursAgoISO(48),
          attachments: [
            {
              id: 'att-sub-1',
              type: 'file',
              name: 'Rivera_EventPass_Webhook_Report.pdf',
              mimeType: 'application/pdf',
              sizeBytes: 812400,
              docContent:
                'EventPass Google Sheets Integration Report\nAuthor: Alex Rivera (BSIT 3-1)\n\nSuccessfully configured webhook triggers and validated JSON schema payloads with 200 OK responses.',
              addedAt: hoursAgoISO(211),
            },
          ],
          privateComments: [
            {
              id: 'pc-1',
              authorId: PROF_SANTOS.id,
              authorName: PROF_SANTOS.name,
              authorAvatarColor: PROF_SANTOS.avatarColor,
              text: 'Excellent architecture diagram and clean error-handling walkthrough!',
              createdAt: hoursAgoISO(48),
            },
          ],
        },
      },
    },
    // SIA 1: Material
    {
      id: 'cw-sia-4',
      courseId: 'c-sia',
      topicId: 'top-sia-3',
      type: 'material',
      title: 'Week 5 Slides: Event-Driven & API Gateway Patterns',
      description:
        'Reference deck covering synchronous REST vs asynchronous message brokers, API gateways, and mobile BFF (Backend for Frontend) architecture.',
      createdAt: hoursAgoISO(96),
      authorId: PROF_SANTOS.id,
      authorName: PROF_SANTOS.name,
      attachments: [
        {
          id: 'att-sia-4',
          type: 'file',
          name: 'Week5_API_Gateway_Patterns.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 2450000,
          docContent:
            'Week 5 Lecture Notes:\n• API Gateway handles auth, rate limiting, and routing.\n• Event-driven messaging decouples producers and consumers.\n• Mobile BFF aggregates payloads to reduce round-trips.',
          addedAt: hoursAgoISO(96),
        },
      ],
      classComments: [],
      submissions: {},
    },
    // IAS 1: Assigned (due in 3 days)
    {
      id: 'cw-ias-1',
      courseId: 'c-ias',
      topicId: 'top-ias-1',
      type: 'assignment',
      title: 'Lab 4: OAuth 2.0 & JWT Token Audit',
      description:
        'Inspect a sample OAuth 2.0 PKCE flow, identify 3 common misconfigurations, and propose mitigations based on OWASP Mobile Top 10.',
      points: 50,
      dueDate: daysFromNowISO(3, 18, 0),
      createdAt: hoursAgoISO(24),
      authorId: DR_CRUZ.id,
      authorName: DR_CRUZ.name,
      attachments: [
        {
          id: 'att-ias-1',
          type: 'link',
          name: 'OWASP Mobile Application Security Checklist',
          url: 'https://mas.owasp.org',
          addedAt: hoursAgoISO(24),
        },
      ],
      classComments: [],
      submissions: {
        [CURRENT_USER.id]: {
          studentId: CURRENT_USER.id,
          studentName: CURRENT_USER.name,
          studentAvatarColor: CURRENT_USER.avatarColor,
          state: 'assigned',
          attachments: [],
          privateComments: [],
        },
      },
    },
    // IAS 1: Question
    {
      id: 'cw-ias-2',
      courseId: 'c-ias',
      topicId: 'top-ias-2',
      type: 'question',
      title: 'Quick Check: Which flow is recommended for native mobile apps?',
      description: 'Select the most secure OAuth 2.0 authorization grant for iOS and Android clients.',
      points: 10,
      dueDate: daysFromNowISO(2, 23, 59),
      createdAt: hoursAgoISO(18),
      authorId: DR_CRUZ.id,
      authorName: DR_CRUZ.name,
      attachments: [],
      classComments: [],
      questionChoices: [
        'Authorization Code Flow with PKCE',
        'Implicit Grant Flow',
        'Resource Owner Password Credentials',
      ],
      studentAnswers: {},
      submissions: {
        [CURRENT_USER.id]: {
          studentId: CURRENT_USER.id,
          studentName: CURRENT_USER.name,
          studentAvatarColor: CURRENT_USER.avatarColor,
          state: 'assigned',
          attachments: [],
          privateComments: [],
        },
      },
    },
    // Web Dev: Turned in
    {
      id: 'cw-web-1',
      courseId: 'c-web',
      topicId: 'top-web-1',
      type: 'assignment',
      title: 'Milestone 2: Containerized API Deployment',
      description:
        'Deploy your Node.js REST API to a cloud provider and attach your live endpoint URL plus Postman test results.',
      points: 100,
      dueDate: daysFromNowISO(5, 23, 59),
      createdAt: hoursAgoISO(72),
      authorId: ENGR_REYES.id,
      authorName: ENGR_REYES.name,
      attachments: [],
      classComments: [],
      submissions: {
        [CURRENT_USER.id]: {
          studentId: CURRENT_USER.id,
          studentName: CURRENT_USER.name,
          studentAvatarColor: CURRENT_USER.avatarColor,
          state: 'turned_in',
          turnedInAt: hoursAgoISO(6),
          attachments: [
            {
              id: 'att-web-sub-1',
              type: 'link',
              name: 'Production API Health Endpoint',
              url: 'https://api.example.dev/health',
              addedAt: hoursAgoISO(6),
            },
          ],
          privateComments: [],
        },
      },
    },
    // QTM: Assigned (next week)
    {
      id: 'cw-qtm-1',
      courseId: 'c-qtm',
      topicId: 'top-qtm-1',
      type: 'assignment',
      title: 'Problem Set 4: Linear Programming & Simplex Method',
      description:
        'Solve items 1 to 5 showing complete tableau iterations. You may upload clear photos of your handwritten solutions or a compiled PDF.',
      points: 40,
      dueDate: daysFromNowISO(8, 23, 59),
      createdAt: hoursAgoISO(48),
      authorId: PROF_MENDOZA.id,
      authorName: PROF_MENDOZA.name,
      attachments: [],
      classComments: [],
      submissions: {
        [CURRENT_USER.id]: {
          studentId: CURRENT_USER.id,
          studentName: CURRENT_USER.name,
          studentAvatarColor: CURRENT_USER.avatarColor,
          state: 'assigned',
          attachments: [],
          privateComments: [],
        },
      },
    },
    // Teaching course: Assignment with student submissions to grade!
    {
      id: 'cw-teach-1',
      courseId: 'c-teach-mobile',
      topicId: 'top-teach-1',
      type: 'assignment',
      title: 'Lab 1: Build a Bottom Sheet Component in Expo',
      description:
        'Create a smooth bottom sheet component in React Native and upload your component file or screenshot.',
      points: 100,
      dueDate: daysFromNowISO(2, 23, 59),
      createdAt: hoursAgoISO(60),
      authorId: CURRENT_USER.id,
      authorName: CURRENT_USER.name,
      attachments: [],
      classComments: [],
      submissions: {
        [CLASSMATES[0].id]: {
          studentId: CLASSMATES[0].id,
          studentName: CLASSMATES[0].name,
          studentAvatarColor: CLASSMATES[0].avatarColor,
          state: 'turned_in',
          turnedInAt: hoursAgoISO(5),
          attachments: [
            {
              id: 'att-t-1',
              type: 'doc',
              name: 'YourWorkSheet.tsx',
              docContent:
                '// Bianca Villanueva submission\nexport function YourWorkSheet() {\n  return <View><Text>Animated Bottom Sheet</Text></View>;\n}',
              addedAt: hoursAgoISO(5),
            },
          ],
          privateComments: [
            {
              id: 'pc-t-1',
              authorId: CLASSMATES[0].id,
              authorName: CLASSMATES[0].name,
              authorAvatarColor: CLASSMATES[0].avatarColor,
              text: 'Hi Alex! Tested this on iOS Expo Go and it slides smoothly.',
              createdAt: hoursAgoISO(5),
            },
          ],
        },
        [CLASSMATES[1].id]: {
          studentId: CLASSMATES[1].id,
          studentName: CLASSMATES[1].name,
          studentAvatarColor: CLASSMATES[1].avatarColor,
          state: 'turned_in',
          turnedInAt: hoursAgoISO(9),
          attachments: [
            {
              id: 'att-t-2',
              type: 'link',
              name: 'Expo Snack Demo Link',
              url: 'https://snack.expo.dev',
              addedAt: hoursAgoISO(9),
            },
          ],
          privateComments: [],
        },
        [CLASSMATES[2].id]: {
          studentId: CLASSMATES[2].id,
          studentName: CLASSMATES[2].name,
          studentAvatarColor: CLASSMATES[2].avatarColor,
          state: 'assigned',
          attachments: [],
          privateComments: [],
        },
        [CLASSMATES[3].id]: {
          studentId: CLASSMATES[3].id,
          studentName: CLASSMATES[3].name,
          studentAvatarColor: CLASSMATES[3].avatarColor,
          state: 'graded',
          grade: 95,
          turnedInAt: hoursAgoISO(24),
          returnedAt: hoursAgoISO(12),
          attachments: [
            {
              id: 'att-t-3',
              type: 'file',
              name: 'Ethan_Lab1_Demo.pdf',
              mimeType: 'application/pdf',
              sizeBytes: 310200,
              addedAt: hoursAgoISO(24),
            },
          ],
          privateComments: [],
        },
      },
    },
  ];

  const announcements: Announcement[] = [
    {
      id: 'ann-1',
      courseId: 'c-sia',
      authorId: PROF_SANTOS.id,
      authorName: PROF_SANTOS.name,
      authorAvatarColor: PROF_SANTOS.avatarColor,
      text: 'Good morning BSIT 3-1! Reminder that Project 3 prototypes will be demoed live via Expo Go during our next session. Make sure all files and links are turned in on Google Classroom before the deadline.',
      attachments: [],
      comments: [
        {
          id: 'ac-1',
          authorId: CLASSMATES[1].id,
          authorName: CLASSMATES[1].name,
          authorAvatarColor: CLASSMATES[1].avatarColor,
          text: 'Noted po Sir! Thank you.',
          createdAt: hoursAgoISO(4),
        },
      ],
      createdAt: hoursAgoISO(8),
    },
    {
      id: 'ann-2',
      courseId: 'c-ias',
      authorId: DR_CRUZ.id,
      authorName: DR_CRUZ.name,
      authorAvatarColor: DR_CRUZ.avatarColor,
      text: 'Please review the OWASP Mobile Top 10 checklist before starting Lab 4. Reach out via private comments if you have questions about PKCE.',
      attachments: [],
      comments: [],
      createdAt: hoursAgoISO(22),
    },
    {
      id: 'ann-3',
      courseId: 'c-teach-mobile',
      authorId: CURRENT_USER.id,
      authorName: CURRENT_USER.name,
      authorAvatarColor: CURRENT_USER.avatarColor,
      text: 'Welcome to the Mobile App Dev Study Group! Submit your Lab 1 bottom sheet prototypes under Classwork so I can review and return feedback.',
      attachments: [],
      comments: [],
      createdAt: hoursAgoISO(55),
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'notif-1',
      title: 'New assignment: "Project 3: Mobile Systems Integration Prototype"',
      body: 'Prof. Marco Santos posted a new assignment due tomorrow.',
      courseId: 'c-sia',
      courseName: 'Systems Integration and Architecture 1',
      courseTheme: 'blue',
      classworkId: 'cw-sia-1',
      createdAt: hoursAgoISO(36),
      read: false,
      kind: 'assignment',
    },
    {
      id: 'notif-2',
      title: 'Graded: "Exercise 1: REST & Webhook Integration Lab"',
      body: 'Prof. Marco Santos returned your work — 96/100',
      courseId: 'c-sia',
      courseName: 'Systems Integration and Architecture 1',
      courseTheme: 'blue',
      classworkId: 'cw-sia-3',
      createdAt: hoursAgoISO(48),
      read: false,
      kind: 'grade',
    },
    {
      id: 'notif-3',
      title: 'Bianca Villanueva turned in Lab 1',
      body: 'Lab 1: Build a Bottom Sheet Component in Expo is ready for grading.',
      courseId: 'c-teach-mobile',
      courseName: 'Mobile App Dev Study Group',
      courseTheme: 'orange',
      classworkId: 'cw-teach-1',
      createdAt: hoursAgoISO(5),
      read: false,
      kind: 'submission',
    },
    {
      id: 'notif-4',
      title: 'New question in Information Assurance and Security 1',
      body: 'Dr. Elena Cruz posted: "Quick Check: Which flow is recommended for native mobile apps?"',
      courseId: 'c-ias',
      courseName: 'Information Assurance and Security 1',
      courseTheme: 'teal',
      classworkId: 'cw-ias-2',
      createdAt: hoursAgoISO(18),
      read: true,
      kind: 'assignment',
    },
  ];

  return {
    currentUser: CURRENT_USER,
    courses,
    topics,
    classwork,
    announcements,
    notifications,
  };
}
