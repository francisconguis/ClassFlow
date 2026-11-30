<p align="center">
  <img src="./assets/icon.png" alt="ClassFlow Logo" width="110" height="110" />
</p>

<h1 align="center">ClassFlow</h1>

<p align="center">
  <strong>A cross-platform Learning Management System (LMS) for iOS, Android, and Web.</strong><br />
  Create classes, post coursework, submit &amp; preview files (up to 50 MB), grade students, and receive real-time notifications — all synced live across devices.
</p>

<p align="center">
  <a href="https://classflow-three-hazel.vercel.app">
    <img src="https://img.shields.io/badge/Launch%20Live%20App-ClassFlow-1A73E8?style=for-the-badge&logo=vercel" alt="Launch ClassFlow Live" />
  </a>
  <img src="https://img.shields.io/badge/Expo-SDK%2058-000020?style=for-the-badge&logo=expo" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/React%20Native-TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black" alt="Firebase" />
  <img src="https://img.shields.io/badge/Supabase-Storage%20(50MB)-3ECF8E?style=for-the-badge&logo=supabase&logoColor=black" alt="Supabase Storage" />
</p>

---

## What Is ClassFlow?

**ClassFlow** is a full-featured Learning Management System (LMS) mobile and web application designed to feel familiar, fast, and effortless on **iPhone, Android, and Desktop**. Teachers and students can sign in with their own Google accounts, share classes via a class code, attach and preview documents directly inside the app (`.pdf`, `.pptx`, `.docx`, `.xlsx`, `.csv`, `.png`, `.jpg`), submit assignments with one tap, grade submissions, and receive **real-time in-app notifications**.

🔗 **Try it live right now:** **[https://classflow-three-hazel.vercel.app](https://classflow-three-hazel.vercel.app)**

---

## How to Use ClassFlow on Your End

### 1. Open or Install on Your Device (Free — No App Store Needed)
| Device | How to Use / Install |
| :--- | :--- |
| **Desktop / Laptop** | Open **[https://classflow-three-hazel.vercel.app](https://classflow-three-hazel.vercel.app)** in Chrome, Edge, or Safari |
| **iPhone / iPad (iOS)** | Open the link in **Safari** → tap **Share (`↑`)** → **Add to Home Screen** → **Add** (runs full-screen with its own ClassFlow icon) |
| **Android** | Open the link in **Chrome** → tap **`⋮`** → **Install app** (or **Add to Home screen**) |

### 2. Sign In
- Tap **Sign in with Google** to use your own Google account with real-time cloud sync across devices.
- Or tap **Continue in Offline Demo Mode** to explore immediately with sample courses (no account required).

### 3. Using ClassFlow as a Teacher
1. On the Home screen, tap **`+`** (bottom-right) → **Create class**, pick a banner theme, and tap **Create**.
2. Open your class and tap **`ⓘ`** (top-right) → **Copy** to share the **Class Code** with students.
3. Go to the **Classwork** tab → tap **`+`** to post an **Assignment**, **Question**, **Material**, or **Topic** (you can attach files up to **50 MB**, photos, links, or create a doc — and tap any attached file to preview it before posting).
4. Tap **`⋮`** on any posted material or assignment to **Edit** (including adding/removing files) or **Delete** it anytime.
5. Open any assignment → switch to **Student work** to preview/download student submissions, send private feedback, enter a grade, and tap **Return**.

### 4. Using ClassFlow as a Student
1. On the Home screen, tap **`+`** → **Join class** and enter your teacher’s class code *(or try **`demo123`** for a demo class)*.
2. Watch the **Bell icon (`🔔`)** in the top bar — you’ll get a **real-time alert banner and unread badge** the moment your teacher posts new coursework or returns a grade.
3. Open an assignment → tap **Your work** at the bottom to expand → tap **`+ Add work`** to upload files, photos, links, or create a doc.
4. Tap any attached file to **preview it inline** or **download** it, then tap **Turn in** (or **Unsubmit** anytime to update your work).

---

## Key Features

- **Real-Time Multi-User Sync**: Classes created on one Google account can be joined by code on another Google account — coursework, announcements, submissions, comments, and grades sync live via Cloud Firestore.
- **Real-Time In-App Notifications**: Dedicated per-user notification feed (`🔔` bell icon with unread counter + live floating alert banner) when a teacher posts coursework, a student turns in work, or a grade is returned.
- **Universal File Viewer & Downloader (iOS, Android & Desktop)**:
  - **PowerPoint (`.pptx`, `.ppt`)**: Pixel-exact **Microsoft PowerPoint Online** slide renderer (for cloud-hosted files) + offline slide deck & presentation viewer.
  - **PDF (`.pdf`)**: Inline **PDF.js** `<canvas>` viewer with page navigation (`1 / N`) and zoom controls.
  - **Excel & CSV (`.xlsx`, `.xls`, `.csv`)**: Scrollable spreadsheet grid with column letters (`A, B, C...`), row numbers, and multi-sheet tabs.
  - **Word & Docs (`.docx`, `.txt`, `.md`)**: Clean formatted document paper viewer.
  - **Images (`.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`)**: Live thumbnails & full-screen preview.
  - **One-Tap Download** for all file types across Web, iOS, and Android.
- **Full LMS Navigation**: Home course cards with *"This week"* To-do summary, **Stream / Classwork / People** tabs, **To-do** (`Assigned / Missing / Done`), 14-day **Calendar** agenda, **Classroom folders**, and **Archived classes**.

---

## Tech Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Framework & Language** | React Native `0.88`, Expo `SDK 58`, React `19`, TypeScript |
| **Authentication** | Firebase Authentication (Google Sign-In via Popup/Redirect on Web & `expo-auth-session` on Native) |
| **Real-Time Database** | Cloud Firestore (`shared_courses`, `course_codes`, `user_notifications`, `shared_files`) + `AsyncStorage` offline persistence |
| **Cloud File Storage** | **Supabase Storage** (primary — up to **50 MB/file**, direct public HTTPS URLs) + Cloudinary & chunked Firestore fallbacks |
| **In-App File Viewers** | **Microsoft Office Online Embed** (`.pptx`/`.docx`/`.xlsx`), **PDF.js** (`pdfjs-dist`), **SheetJS** (`xlsx`), **JSZip** (`jszip`), `expo-sharing` |
| **Device Integrations** | `expo-document-picker`, `expo-image-picker`, `expo-clipboard`, `react-native-svg`, `react-native-safe-area-context` |
| **Hosting & Builds** | **Vercel** (zero-watermark iOS/Android/Desktop PWA via `vercel.json`) & **Expo EAS Build** (`eas.json` for standalone Android `.apk`) |

---

## Run Locally or Deploy Your Own

### Local Development
```bash
git clone https://github.com/francisconguis/ClassFlow.git
cd ClassFlow
npm install
npx expo start
```
> On Windows, double-click **`start-classroom.bat`** for Expo Go or **`build-apk.bat`** to build a standalone Android `.apk`.

### Environment Variables (`.env` / Vercel)
Copy `.env.example` to `.env` (or add these in **Vercel → Settings → Environment Variables**):
- **Firebase:** `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`, `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `EXPO_PUBLIC_FIREBASE_APP_ID`
- **Supabase Storage:** `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_SUPABASE_BUCKET` (`classflow-files`)
- **Cloudinary *(optional fallback)*:** `EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME`, `EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET`

For detailed setup instructions, see **[SETUP_STANDALONE_AND_FIREBASE.md](./SETUP_STANDALONE_AND_FIREBASE.md)**.

---

## Project Structure

```text
├── App.tsx                             # Auth gate, ErrorBoundary, live alert banner & navigation
├── app.json / eas.json                 # Expo iOS, Android & Web PWA configuration
├── vercel.json                         # Vercel auto-build & SPA rewrite config
├── public/                             # Web manifest & iOS apple-touch-icon assets
├── scripts/inject-pwa-tags.js          # Injects iOS PWA tags & MaterialIcons font path
└── src/
    ├── config/firebase.ts              # Firebase Auth & Firestore initialization
    ├── context/                        # AuthContext & ClassroomContext (real-time multi-user sync)
    ├── data/seedData.ts                # Demo courses, assignments & submissions
    ├── theme/classroomTheme.ts         # Material 3 colors & course banner themes
    ├── utils/
    │   ├── supabaseStorage.ts          # Supabase Storage binary uploads (up to 50 MB/file)
    │   ├── cloudinaryUpload.ts         # Optional Cloudinary fallback uploader
    │   ├── sharedFileStore.ts          # Cross-account file sync (Supabase + Firestore fallback)
    │   ├── officePreview.ts            # Client-side PPTX, XLSX/CSV & DOCX parsers
    │   ├── confirmAlert.ts             # Cross-platform alerts
    │   └── dateUtils.ts                # Date & submission badge helpers
    ├── components/
    │   ├── PdfCanvasViewer.tsx         # Inline PDF.js canvas viewer
    │   ├── OfficePreviewViewer.tsx     # Slides, Spreadsheet grid & Document viewer
    │   ├── AttachmentPreviewModal.tsx  # Universal file viewer & downloader
    │   ├── AddAttachmentSheet.tsx      # File, photo, camera, link & doc uploader
    │   ├── CreateClassworkModal.tsx    # Create & edit Assignments, Materials, Questions
    │   └── ClassroomDrawer.tsx         # Slide-out navigation drawer
    └── screens/                        # SignIn, Home, Course, Assignment, Todo, Calendar, Notifications
```
