# Google Classroom Clone (iOS, Android & Web PWA)

A cross-platform **Google Classroom** mobile & web clone built with **React Native (Expo SDK 58)**, **TypeScript**, and **Firebase** (Auth, Cloud Firestore, and Storage). Designed to run as:

- **iOS Home-Screen App (PWA)** via Netlify / Safari *Add to Home Screen* (free, full-screen, custom app icon)
- **Standalone Android APK** via Expo EAS Cloud Build
- **Expo Go** on iOS & Android during local development

---

## Features

- **Home & Navigation Drawer**: Google Classroom top bar, *"This week"* To-do summary card, illustrated themed Course Cards with upcoming due previews, **Create class** & **Join class** (`+` FAB), and full slide-out drawer (`Classes`, `Calendar`, `Notifications`, `Teaching`, `Enrolled`, `To-do`, `Archived classes`, `Classroom folders`, `Settings`).
- **Course View (Stream, Classwork, People)**:
  - **Stream**: Course hero banner, *"Announce something to your class"* composer with file/photo/link/doc attachments, unified feed of announcements & classwork, and class comments.
  - **Classwork**: Topic filters, topic-grouped items with status-aware icons, plus a **Teacher `+` FAB** to create Assignments, Questions, Materials, and Topics.
  - **People**: Teachers & Classmates/Students roster and Class Info modal with one-tap class code copy.
- **Assignment Detail & "Your work" Sheet**:
  - Expandable **"Your work"** bottom sheet with live status badges (`Assigned`, `Missing`, `Turned in`, `Done late`, graded scores).
  - **`+ Add work`** supporting real file uploads (`expo-document-picker`), photo library & camera (`expo-image-picker`), web links, and an in-app **Create doc** editor with in-app preview.
  - Exact Google Classroom submission flow: **Mark as done** (0 files) vs. **Turn in** (1+ files) → **Unsubmit** + **Private comments**.
  - **Teacher Grading View**: `Instructions` / `Student work` tabs with `Turned in / Assigned / Graded` counters, student attachment inspection, private feedback, and **Grade & Return**.
- **To-do, Calendar & Notifications**: Filterable `Assigned / Missing / Done` To-do list, 14-day interactive Calendar agenda, and activity Notifications feed.
- **Google Sign-In & Cloud Sync**: Real **Sign in with Google** + **Firebase Auth / Firestore / Storage** sync, plus an **Offline Demo Mode** fallback using `AsyncStorage`.

---

## Quick Start

### 1. Local Development (Expo Go)
```bash
npm install
npx expo start
```
On Windows, you can also double-click **`start-classroom.bat`**.

### 2. Deploy as an iOS Home-Screen PWA (Netlify)
This repo includes `netlify.toml` configured for automatic Netlify builds:
- **Build command:** `npx expo export --platform web && node scripts/inject-pwa-tags.js`
- **Publish directory:** `dist`

Once deployed on Netlify:
1. Open the HTTPS URL in **Safari** on your iPhone.
2. Tap **Share → Add to Home Screen → Add**.

You can also generate the `dist/` folder locally by double-clicking **`build-ios-pwa.bat`**.

### 3. Build Standalone Android APK (No Expo Go)
Double-click **`build-apk.bat`** or run:
```bash
npx eas-cli build --platform android --profile preview
```

### 4. Enable Live Google Sign-In & Firebase Cloud Sync
Copy `.env.example` to `.env` (or add the variables in Netlify Site Settings → Environment Variables) and follow **[SETUP_STANDALONE_AND_FIREBASE.md](./SETUP_STANDALONE_AND_FIREBASE.md)**.

---

## Project Structure

```text
├── App.tsx                       # Root auth gate & screen stack navigator
├── app.json                      # Expo iOS, Android & Web PWA config
├── eas.json                      # EAS Build profiles (preview APK, production)
├── netlify.toml                  # Auto-build & SPA redirect config for Netlify
├── public/                       # Web manifest & iOS apple-touch-icon assets
├── scripts/inject-pwa-tags.js    # Injects iOS full-screen PWA meta tags
└── src/
    ├── config/firebase.ts        # Firebase Auth, Firestore & Storage setup
    ├── context/                  # AuthContext & ClassroomContext (AsyncStorage + Firestore)
    ├── data/seedData.ts          # Initial demo courses, assignments & submissions
    ├── theme/classroomTheme.ts   # Material 3 colors & course banner themes
    ├── components/               # Drawer, Attachment sheet/preview, Course modals
    └── screens/                  # SignIn, Home, Course, Assignment, Todo, Calendar, etc.
```
