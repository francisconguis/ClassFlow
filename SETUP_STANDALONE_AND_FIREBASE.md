# Standalone App (APK / IPA) & Real Google Sign-In Setup Guide

Your Google Classroom mobile clone is now pre-configured with:
- Custom 1024x1024 **Classroom chalkboard app icon** & splash screen (`assets/icon.png`, `assets/android-icon-foreground.png`, `assets/splash-icon.png`)
- Standalone build configuration in `app.json` (`com.pup.classroomclone`) and `eas.json`
- Real **Sign in with Google** + **Firebase Auth / Firestore / Storage** integration (`src/config/firebase.ts`, `src/context/AuthContext.tsx`, `src/screens/SignInScreen.tsx`)

---

## Part 1 — Build & Install as a Standalone App (No Expo Go)

### Android (Free, Direct `.apk` Install)
1. Create a free Expo account at https://expo.dev if you don't have one yet.
2. Double-click **`build-apk.bat`** (or run `npx.cmd eas-cli build --platform android --profile preview`).
3. Log in when prompted and let EAS build your `.apk` in the cloud (~5–10 minutes).
4. When finished, EAS prints a **QR code and download link** — open it on your Android phone, download the `.apk`, and tap **Install**.
5. The app now appears on your home screen with its own **Google Classroom icon** and runs completely independently of Expo Go.

### iOS (TestFlight / Physical iPhone)
- Run `npx.cmd eas-cli build --platform ios --profile preview` (requires an Apple Developer account).

---

## Part 2 — Activate Real "Sign in with Google" & Cloud Sync

Right now the app works immediately in **Offline Demo Mode**. To activate real Google accounts + cloud file uploads + Firestore sync:

1. Go to https://console.firebase.google.com and click **Add project**.
2. In your Firebase project:
   - **Authentication → Sign-in method → Google → Enable**
   - **Firestore Database → Create database** (start in test mode for development)
   - **Storage → Get started** (for real PDF / photo uploads)
   - **Project Settings → General → Your apps → Add Web App** to get your Firebase config keys.
3. In **Google Cloud Console → APIs & Services → Credentials**, create OAuth 2.0 Client IDs for:
   - **Web** (automatically created when you enable Google Auth in Firebase)
   - **Android** (package name: `com.pup.classroomclone` + SHA-1 from `npx.cmd eas-cli credentials`)
   - **iOS** (bundle ID: `com.pup.classroomclone`)
4. Copy `.env.example` to `.env` in the `mobile app` folder and paste your keys:
   ```env
   EXPO_PUBLIC_FIREBASE_API_KEY=...
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=...
   EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=...
   EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
   EXPO_PUBLIC_FIREBASE_APP_ID=...

   EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=...
   EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=...
   EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=...
   ```
5. Rebuild your APK with **`build-apk.bat`** (or restart `start-classroom.bat`). The **Sign in with Google** button will now sign in with real Google accounts and sync classes & submitted files to Firebase!
