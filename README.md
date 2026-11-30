<p align="center">
  <img src="./assets/icon.png" alt="ClassFlow Logo" width="110" height="110" />
</p>

<h1 align="center">ClassFlow</h1>

<p align="center">
  <strong>A modern, cross-platform Learning Management System (LMS) for iOS, Android, and Web.</strong><br />
  Built with React Native (Expo), TypeScript, Firebase, and Supabase Storage — installable directly on your phone as a PWA or standalone app.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Expo-SDK%2058-000020?style=for-the-badge&logo=expo" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/React%20Native-TypeScript-1A73E8?style=for-the-badge&logo=react" alt="React Native TypeScript" />
  <img src="https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black" alt="Firebase" />
  <img src="https://img.shields.io/badge/Supabase-Storage%20(50MB)-3ECF8E?style=for-the-badge&logo=supabase&logoColor=black" alt="Supabase Storage" />
  <img src="https://img.shields.io/badge/Hosted%20on-Vercel-000000?style=for-the-badge&logo=vercel" alt="Vercel" />
</p>

---

## Try ClassFlow Live

> **Open the live app directly in your browser or install it on your phone:**
>
> 🔗 **Live App:** **[https://classflow-three-hazel.vercel.app](https://classflow-three-hazel.vercel.app)**

### How to Explore ClassFlow in 30 Seconds
1. **Sign in with Google** using your own Google account *(real-time multi-user sync via Firebase + Supabase Storage)* — or tap **Continue in Offline Demo Mode** to explore immediately with pre-loaded courses.
2. **Real Multi-User Teacher ↔ Student Flow:**
   - **Account 1 (Teacher):** Tap **`+` → Create class**, copy the class code (`ⓘ`), and post a Material or Assignment in **Classwork** (tap `⋮` anytime to **Edit** or **Delete**).
   - **Account 2 (Student):** Tap **`+` → Join class**, paste the class code, open the posted assignment, expand **"Your work"**, attach a `.pdf`, `.pptx`, `.docx`, `.xlsx`, `.csv`, `.png`, or `.jpg`, preview it inline, and tap **Turn in**.
   - **Back on Account 1:** Open the assignment’s **Student work** tab to preview & download Account 2’s submission in real time, add private feedback, enter a grade, and tap **Return**.
3. **Quick Demo Class:** Tap **`+` → Join class** and enter code **`demo123`**.

---

## Install ClassFlow on Your Phone (Free, No App Store Needed)

ClassFlow is a full-screen **Progressive Web App (PWA)** with its own home-screen icon and zero watermarks:

| Platform | How to Install |
| :--- | :--- |
| **iPhone / iPad (Safari)** | Open **[classflow-three-hazel.vercel.app](https://classflow-three-hazel.vercel.app)** in **Safari** → tap **Share (`↑`)** → **Add to Home Screen** → **Add** |
| **Android (Chrome)** | Open **[classflow-three-hazel.vercel.app](https://classflow-three-hazel.vercel.app)** in **Chrome** → tap **`⋮`** → **Install app** (or **Add to Home screen**) |
| **Android Standalone `.apk`** | Run `npx eas-cli build --platform android --profile preview` (or double-click `build-apk.bat`) |

---

## Features

| Area | Capabilities |
| :--- | :--- |
| **Multi-User Classes** | Create classes with unique codes, join real classes across different Google accounts, live roster & coursework sync via Firestore `shared_courses` |
| **Stream** | Course hero banner, *"Announce something to your class"* composer with previewable attachments, unified activity feed, and class comments |
| **Classwork & Management** | Topic filters, Assignments, Quizzes, Questions, and Materials — with a **3-dot (`⋮`) menu** for teachers to **Edit** (including files) or **Delete** uploads anytime |
| **"Your work" Submission Sheet** | Expandable bottom sheet with live status (`Assigned`, `Missing`, `Turned in`, `Done late`, graded score), instant one-tap **Mark as done / Turn in / Unsubmit**, and **Private comments** |
| **Universal File Viewer & Downloader** | **Microsoft PowerPoint Online** pixel-exact `.pptx` viewer (via Supabase Storage, up to 50 MB/file) + offline slide deck viewer, inline **PDF.js** `<canvas>` viewer with page controls & zoom, **Excel / CSV** spreadsheet grid with sheet tabs, **Word (`.docx`)** formatted document viewer, full-screen image viewer, and one-tap **Download** across iOS, Android & Desktop |
| **Teacher Grading** | `Instructions` & `Student work` tabs, `Turned in / Assigned / Graded` counters, student file preview & download, numeric grading, and **Return** |
| **Productivity Views** | **To-do** (`Assigned / Missing / Done`), 14-day **Calendar** agenda, **Notifications** feed, **Classroom folders**, and **Archived classes** |

### Supported Attachment Formats
- **Documents:** `.pdf`, `.docx`, `.doc`, `.txt`, `.md`, in-app Docs
- **Presentations & Spreadsheets:** `.pptx`, `.ppt`, `.xlsx`, `.xls`, `.csv`
- **Images:** `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, `.heic` (Gallery & Camera)
- **Links & Code:** Web URLs, `.js`, `.ts`, `.tsx`, `.html`, `.css`, `.json`, `.py`, `.java`

---

## Run Locally or Deploy Your Own

### Local Development (Expo Go / Web)
```bash
git clone https://github.com/francisconguis/ClassFlow.git
cd ClassFlow
npm install
npx expo start
```
> On Windows, you can also double-click **`start-classroom.bat`**.

### Deploy to Vercel (1-Click Auto-Deploy)
This repository includes `vercel.json` pre-configured for Expo Web + iOS PWA meta tags:
1. Import **`francisconguis/ClassFlow`** on [Vercel](https://vercel.com).
2. Add your environment variables from `.env.example` under **Vercel → Settings → Environment Variables**:
   - `EXPO_PUBLIC_FIREBASE_*` (Firebase Auth & Cloud Firestore)
   - `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_SUPABASE_BUCKET` (Supabase Storage — up to 50 MB per file, free)
   - *(Optional fallback)* `EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME` & `EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET`
3. Click **Deploy** — Vercel rebuilds `dist/` automatically on every push to `main`.
4. Add your `*.vercel.app` domain under **Firebase Console → Authentication → Settings → Authorized domains**.

For full setup details, see **[SETUP_STANDALONE_AND_FIREBASE.md](./SETUP_STANDALONE_AND_FIREBASE.md)**.

---

## Tech Stack & Project Structure

- **Framework:** React Native + Expo SDK 58 + TypeScript
- **Auth & Cloud Sync:** Firebase Auth (Google Sign-In), Cloud Firestore (`shared_courses`, `course_codes`, `shared_files`), AsyncStorage
- **File Storage & Viewing:** Supabase Storage (50 MB/file direct binary uploads), Cloudinary (optional fallback), Microsoft Office Online embed, `pdfjs-dist` (PDF.js canvas), `xlsx` (SheetJS), `jszip`, `expo-document-picker`, `expo-image-picker`, `expo-sharing`
- **Hosting:** Vercel (`vercel.json` + `scripts/inject-pwa-tags.js`)

```text
├── App.tsx                           # Auth gate, ErrorBoundary & navigation stack
├── app.json / eas.json               # Expo iOS, Android & Web PWA configuration
├── vercel.json                       # Vercel auto-build & SPA rewrite config
├── public/                           # Web manifest & iOS apple-touch-icon assets
├── scripts/inject-pwa-tags.js        # Injects iOS PWA tags & MaterialIcons font
└── src/
    ├── config/firebase.ts            # Firebase Auth & Firestore setup
    ├── context/                      # AuthContext & ClassroomContext (real-time sync)
    ├── data/seedData.ts              # Demo courses, assignments & submissions
    ├── theme/classroomTheme.ts       # Material 3 colors & course banner themes
    ├── utils/
    │   ├── supabaseStorage.ts        # Supabase Storage binary uploads (up to 50 MB/file)
    │   ├── cloudinaryUpload.ts       # Optional Cloudinary fallback uploader
    │   ├── sharedFileStore.ts        # Cross-account file sync (Supabase + Firestore fallback)
    │   ├── officePreview.ts          # Client-side PPTX, XLSX/CSV & DOCX parsers
    │   ├── confirmAlert.ts           # Cross-platform alerts
    │   └── dateUtils.ts              # Date & submission badge helpers
    ├── components/
    │   ├── PdfCanvasViewer.tsx       # Inline PDF.js canvas viewer (iOS, Android, Desktop)
    │   ├── OfficePreviewViewer.tsx   # Slides, Spreadsheet grid & Document viewer
    │   ├── AttachmentPreviewModal.tsx# Universal file viewer & downloader
    │   ├── AddAttachmentSheet.tsx    # File, photo, camera, link & doc picker
    │   ├── CreateClassworkModal.tsx  # Create & edit Assignments, Materials, Questions
    │   └── ClassroomDrawer.tsx       # Slide-out navigation drawer
    └── screens/                      # SignIn, Home, Course, Assignment, Todo, Calendar, etc.
```
