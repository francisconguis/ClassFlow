<p align="center">
  <img src="./assets/icon.png" alt="ClassFlow Logo" width="110" height="110" />
</p>

<h1 align="center">ClassFlow</h1>

<p align="center">
  <strong>A modern, cross-platform Learning Management System (LMS) for iOS, Android, and Web.</strong><br />
  Built with React Native (Expo), TypeScript, and Firebase — installable directly on your phone as a PWA or standalone app.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Expo-SDK%2058-000020?style=for-the-badge&logo=expo" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/React%20Native-TypeScript-1A73E8?style=for-the-badge&logo=react" alt="React Native TypeScript" />
  <img src="https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black" alt="Firebase" />
  <img src="https://img.shields.io/badge/Hosted%20on-Vercel-000000?style=for-the-badge&logo=vercel" alt="Vercel" />
</p>

---

## Try ClassFlow Live

> **Open the live web app directly in your browser or install it on your phone:**
>
> 🔗 **Live App:** Check the **Website link** in the GitHub *About* panel on the right (or open your Vercel deployment URL)

### How to Explore the App in 30 Seconds
1. **Sign in with Google** using your own Google account *(syncs your classes to Firebase)* — or tap **Continue in Offline Demo Mode** to explore instantly with pre-loaded courses.
2. **Try the Student Experience:**
   - Open **Systems Integration and Architecture 1** → go to **Classwork** → tap **Project 3**.
   - Expand **"Your work"** at the bottom → tap **`+ Add work`** to attach a `.pdf`, `.docx`, `.pptx`, `.png`, `.jpg`, link, or create a new document.
   - Tap any attached file to **preview it inline** or **download** it, then tap **Turn in** (and test **Unsubmit**).
3. **Try the Teacher Experience:**
   - Open **Mobile App Dev Study Group** (or tap **`+` → Create class** on Home).
   - Tap **`+`** on **Classwork** to post a new Assignment, Question, Material, or Topic.
   - Open **Lab 1** → switch to **Student work** to inspect submitted files, add private feedback, enter a grade, and tap **Return**.
4. **Join a Class:** Tap **`+` → Join class** on Home and enter code **`demo123`** (or any 5–8 character code).

---

## Install ClassFlow on Your Phone (Free, No App Store Needed)

ClassFlow is configured as a full-screen **Progressive Web App (PWA)** with its own home-screen icon:

| Platform | How to Install |
| :--- | :--- |
| **iPhone / iPad (Safari)** | Open the live Vercel link in **Safari** → tap **Share (`↑`)** → **Add to Home Screen** → **Add** |
| **Android (Chrome)** | Open the live Vercel link in **Chrome** → tap **`⋮`** → **Install app** (or **Add to Home screen**) |
| **Android Standalone `.apk`** | Run `npx eas-cli build --platform android --profile preview` (or double-click `build-apk.bat`) |

---

## What ClassFlow Can Do

| Area | Capabilities |
| :--- | :--- |
| **Courses & Home** | Illustrated themed course cards, *"This week"* To-do summary widget, Create class, Join by code, Archive/Restore, Unenroll |
| **Stream** | Course hero banner, *"Announce something to your class"* composer with file/photo/link attachments, unified activity feed, and class comments |
| **Classwork** | Topic filters, topic-grouped Assignments, Quizzes, Questions (with interactive choices), and Materials |
| **"Your work" Submission Sheet** | Expandable bottom sheet with live status (`Assigned`, `Missing`, `Turned in`, `Done late`, `96/100`), **Mark as done / Turn in / Unsubmit** flow, and **Private comments** |
| **Built-in File Viewer & Downloader** | Inline **PDF.js** `<canvas>` viewer with page switcher & zoom, client-side **`.docx` / `.pptx` / `.xlsx`** preview, full-screen image viewer, and one-tap **Download** across iOS, Android & Desktop |
| **Teacher Grading** | `Instructions` & `Student work` tabs, `Turned in / Assigned / Graded` counters, student file inspection, numeric grading, and **Return** |
| **Productivity Views** | **To-do** (`Assigned / Missing / Done`), 14-day **Calendar** agenda, **Notifications** feed, **Classroom folders**, and **Archived classes** |
| **Authentication & Sync** | Real **Sign in with Google** (Firebase Auth), real-time **Cloud Firestore** sync, **Firebase Storage** uploads, and offline `AsyncStorage` persistence |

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
This repository includes `vercel.json` pre-configured for Expo Web + iOS PWA tags:
1. Import **`francisconguis/ClassFlow`** on [Vercel](https://vercel.com).
2. Copy keys from `.env.example` into **Vercel → Settings → Environment Variables** (`EXPO_PUBLIC_FIREBASE_*`).
3. Click **Deploy** — Vercel builds `dist/` automatically on every push to `main`.
4. Add your `*.vercel.app` domain under **Firebase Console → Authentication → Settings → Authorized domains**.

For full Firebase & standalone APK setup instructions, see **[SETUP_STANDALONE_AND_FIREBASE.md](./SETUP_STANDALONE_AND_FIREBASE.md)**.

---

## Tech Stack & Project Structure

- **Framework:** React Native + Expo SDK 58 + TypeScript
- **Auth & Cloud:** Firebase Auth (Google), Cloud Firestore, Firebase Storage, AsyncStorage
- **File Viewing:** `pdfjs-dist` (PDF.js canvas), `jszip` (`.docx` / `.pptx` / `.xlsx` client-side preview), `expo-document-picker`, `expo-image-picker`, `expo-sharing`
- **Hosting:** Vercel (`vercel.json` + `scripts/inject-pwa-tags.js`)

```text
├── App.tsx                         # Auth gate & navigation stack
├── app.json / eas.json             # Expo iOS, Android & Web PWA configuration
├── vercel.json                     # Vercel auto-build & SPA rewrite config
├── public/                         # Web manifest & iOS apple-touch-icon assets
├── scripts/inject-pwa-tags.js      # Injects iOS PWA meta tags & MaterialIcons font
└── src/
    ├── config/firebase.ts          # Firebase Auth, Firestore & Storage setup
    ├── context/                    # AuthContext & ClassroomContext
    ├── data/seedData.ts            # Demo courses, assignments & submissions
    ├── theme/classroomTheme.ts     # Material 3 colors & course banner themes
    ├── utils/                      # Date helpers, cross-platform alerts & Office preview
    ├── components/                 # Drawer, PDF.js viewer, Attachment sheet/preview, Modals
    └── screens/                    # SignIn, Home, Course, Assignment, Todo, Calendar, etc.
```
