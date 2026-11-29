# ClassFlow — Mobile & Web LMS (iOS, Android & PWA)

A cross-platform **Learning Management System (LMS)** built with **React Native (Expo SDK 58)**, **TypeScript**, and **Firebase** (Auth, Cloud Firestore, and Storage), deployed on **Vercel** as a zero-watermark Progressive Web App.

Runs seamlessly as:
- **iOS Home-Screen App (PWA)** via Safari *Add to Home Screen* (full-screen, custom app icon)
- **Android Home-Screen App (PWA)** via Chrome *Install app* — or standalone `.apk` via Expo EAS Build
- **Desktop Web App** on Vercel & **Expo Go** during local development

---

## Features

- **Home & Navigation Drawer**: Top bar with ClassFlow wordmark, *"This week"* To-do summary card, illustrated themed Course Cards with upcoming due previews, **Create class** & **Join class** (`+` FAB), and full slide-out drawer (`Classes`, `Calendar`, `Notifications`, `Teaching`, `Enrolled`, `To-do`, `Archived classes`, `Classroom folders`, `Settings`).
- **Course View (Stream, Classwork, People)**:
  - **Stream**: Course hero banner, *"Announce something to your class"* composer with attachments, unified feed of announcements & classwork, and class comments.
  - **Classwork**: Topic filter pills, topic-grouped items with status-aware icons, plus a **Teacher `+` FAB** to create Assignments, Questions, Materials, and Topics.
  - **People**: Teachers & Classmates/Students roster and Class Info modal with one-tap class code copy.
- **Assignment Detail, File Viewer & "Your work" Sheet**:
  - Expandable **"Your work"** bottom sheet with live status badges (`Assigned`, `Missing`, `Turned in`, `Done late`, graded scores).
  - **`+ Add work`** supporting real file uploads (`expo-document-picker`), photo library & camera (`expo-image-picker`), web links, and an in-app **Create doc** editor.
  - **Built-in Viewer & Downloader** across iOS, Android, and Desktop:
    - **PDFs** rendered inline via **PDF.js** `<canvas>` with page navigation (`1 / N`) & zoom
    - **Word (`.docx`), PowerPoint (`.pptx`), Excel (`.xlsx`)** extracted client-side with `jszip` (plus Office Online embed for hosted files)
    - **Images (`.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`)** with thumbnails & full-screen preview
    - One-tap **Download** & **Open / Share** support
  - Exact submission flow: **Mark as done** (0 files) vs. **Turn in** (1+ files) → **Unsubmit** + **Private comments**.
  - **Teacher Grading View**: `Instructions` / `Student work` tabs with `Turned in / Assigned / Graded` counters, student attachment inspection, private feedback, and **Grade & Return**.
- **To-do, Calendar & Notifications**: Filterable `Assigned / Missing / Done` To-do list, 14-day interactive Calendar agenda, and activity Notifications feed.
- **Google Sign-In & Cloud Sync**: Real **Sign in with Google** + **Firebase Auth / Firestore / Storage** sync, plus an **Offline Demo Mode** fallback using `AsyncStorage`.

---

## Deployment on Vercel (Recommended)

This repository includes `vercel.json` pre-configured for automatic Vercel builds:
- **Build command:** `npx expo export --platform web && node scripts/inject-pwa-tags.js`
- **Output directory:** `dist`

### Setup Steps
1. Import **`francisconguis/ClassFlow`** on [Vercel](https://vercel.com).
2. Add your 6 `EXPO_PUBLIC_FIREBASE_*` keys under **Settings → Environment Variables** (see `.env.example`).
3. Deploy — Vercel automatically rebuilds and publishes on every push to `main`.
4. Add your `*.vercel.app` domain under **Firebase Console → Authentication → Settings → Authorized domains**.

### Install as a Mobile App
- **iPhone (Safari):** Open your Vercel link → tap **Share (`↑`)** → **Add to Home Screen** → **Add**.
- **Android (Chrome):** Open your Vercel link → tap **`⋮`** → **Install app**.

---

## Local Development

```bash
npm install
npx expo start
```
On Windows, you can also double-click **`start-classroom.bat`** (Expo Go) or **`build-apk.bat`** (standalone Android `.apk` via EAS Build).

---

## Project Structure

```text
├── App.tsx                         # Root auth gate & screen stack navigator
├── app.json                        # Expo iOS, Android & Web PWA config
├── eas.json                        # EAS Build profiles (preview APK, production)
├── vercel.json                     # Auto-build & SPA rewrite config for Vercel
├── public/                         # Web manifest & iOS apple-touch-icon assets
├── scripts/inject-pwa-tags.js      # Injects iOS PWA tags & MaterialIcons font path
└── src/
    ├── config/firebase.ts          # Firebase Auth, Firestore & Storage setup
    ├── context/                    # AuthContext & ClassroomContext (AsyncStorage + Firestore)
    ├── data/seedData.ts            # Initial demo courses, assignments & submissions
    ├── theme/classroomTheme.ts     # Material 3 colors & course banner themes
    ├── utils/                      # Date helpers, cross-platform alerts & Office preview
    ├── components/                 # Drawer, PDF.js viewer, Attachment sheet/preview, Modals
    └── screens/                    # SignIn, Home, Course, Assignment, Todo, Calendar, etc.
```
