# COMMON — Discover. Connect. Create. Experience.

Production-ready community social platform built with **React 18, Vite 6, TypeScript, Firebase (Auth, Cloud Firestore, Storage), and Capacitor Android (`in.common.app`)**.

## Core Features

- **Real Authentication & Account Management**: Email/Password sign-up (with unique username reservation + auto-generated searchable `COMMON ID` e.g. `CMN-8K4P2X`, confirm password, password requirements, email verification), Google Sign-In on web, Forgot Password, Change Password, Logout confirmation, and Account Deletion.
- **Simplified 5-Destination Navigation**: **Home**, **Explore**, **Communities**, **Messages**, and **Profile** (plus Challenges, Creator Analytics, Notifications, Settings, and Moderator queue).
- **Zero Dummy Content**: Production loads **strictly real Firestore data** with honest, helpful empty states.
- **Global User Search (Explore)**: Indexed prefix search across **Full Name**, **Username**, and **Unique COMMON ID** (never downloads the entire `users` collection or exposes emails).
- **Dedicated Real-Time Messaging**: Separate **Chats** and **Message Requests** (Accept/Decline), text & compressed image sharing, read status, unread badges, pagination, Block & Report.
- **Creative Activity Feed**: Multi-photo/video/progress/question/discovery posts linked to topics, hashtags, communities, projects, and challenges. Transparent chronological & interest-based ranking.
- **Creative Challenges**: Create challenges, join/leave, submit work with media/links/progress notes, like & comment.
- **Creator Analytics**: Genuine `analytics_events` aggregation over 7 / 30 / 90 days distinguishing **unique vs total views**, likes, comments, saves, shares, follows, and organizer totals.
- **Communities, Projects & Events**: Create/join/leave, announcements, guidelines, admin/moderator roles, collaborative projects with updates, and event RSVPs with capacity limits.
- **Safety & Moderation**: Report posts/comments/messages/users/communities, block users, and restricted moderator queue (`admins/{uid}`).

## Local Setup

```bash
npm install
cp .env.example .env.local   # Add your Firebase Web App config
npm run dev
```

Build for production & sync Android:

```bash
npm run build
npx cap sync android
```

## Required Firebase Console Setup (After Pushing Rules)

1. **Publish `firestore.rules`** in Firebase Console → Firestore Database → **Rules**.
2. **Deploy `firestore.indexes.json`** (or click the index creation links Firestore prints in console on first filtered query).
3. **Optional Media Uploads**: Enable **Firebase Storage** and publish **`storage.rules`** to allow photo/video uploads (requires Blaze plan on newer Firebase projects). Without Storage enabled, text posts and external `https://` image links still work cleanly.
4. **Moderator Access**: To grant yourself access to the **Moderation** queue, add a document `admins/<your_firebase_uid>` in Firestore Console.

## Honest Remaining External Setup / Testing Notes

- **Firebase Emulator / Rules Unit Tests**: Java JDK is not installed on this local host, so rules were carefully audited manually rather than executed inside the local Firebase Emulator.
- **Two-Account End-to-End Testing**: Automated headless QA cannot receive real email-verification inbox clicks. Verify end-to-end messaging, follows, challenges, and analytics with two real accounts on **`https://cp-sreerag.github.io/common/`** and the installed Android APK.
- **Native Android Google Sign-In**: Disabled inside Capacitor WebView to avoid OAuth `missing initial state` errors; Email & Password works natively. Adding native Google Sign-In requires Credential Manager / SHA-1 fingerprint setup in Firebase Console.
- **Push Notifications (FCM)**: In-app real-time notifications are active; background OS push notifications require Cloud Functions + FCM setup.
