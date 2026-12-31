# COMMON — Discover. Connect. Create. Experience.

An India-first social and collaboration platform built around shared interests, knowledge exchange, communities, collaborative projects, real-world experiences, and contribution-based identity.

## Architecture

- **Frontend**: React 18 + Vite 6 + TypeScript + modular editorial CSS token system (`tokens.css`, `base.css`, `layout.css`, `components.css`).
- **Authentication & Backend**: Real **Firebase Authentication** (Email/Password, two-stage onboarding, email verification, password reset, optional Google Sign-In) + **Cloud Firestore** repository with cursor pagination and strict `firestore.rules`.
- **Guest Browsing**: Public communities, discussions, projects, events, and showcases are browsable without signing in. Protected actions (publish, comment, join, RSVP, save, follow, message, report/block) open a friendly sign-in modal.
- **Mobile & Android App**: Responsive mobile-first shell (`360×800`, `390×844`, `412×915`), safe-area insets, hardware back button, network status listener, and **Capacitor Android** project (`in.common.app`).
- **Independent Hosting**: Ready for **Firebase Hosting**, **GCP Cloud Run** (`deploy/Dockerfile`, `deploy/nginx.conf`), or **GitHub Pages** (`base: './'` + hash routing + `.github/workflows/deploy.yml`).

## Quick Start (Local)

```bash
npm install
cp .env.example .env.local   # Add your Firebase Web App config
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

> **Note**: If `.env.local` is not configured, guest browsing works immediately and the authentication modal clearly displays setup instructions — no simulated login is used.

## Documentation

- [Firestore Schema & Security Rules](docs/FIRESTORE_SCHEMA.md)
- [Android APK Build & Signing Guide](docs/ANDROID_BUILD.md)
- [Independent GCP & Firebase Deployment Guide](docs/GCP_FIREBASE_DEPLOY.md)
- Security Rules: `firestore.rules` · Composite Indexes: `firestore.indexes.json`
- Environment Example: `.env.example`

## Security Practices

- Never commit `.env`, `.env.local`, service-account JSONs, `google-services.json`, `*.jks`, `*.keystore`, or `keystore.properties` (all covered by `.gitignore`).
- Public `users` docs never store passwords, private tokens, or email addresses.
- Default-deny Firestore rules protect private communities, bookmarks, notifications, conversations, messages, blocks, and safety reports.

## Current Limitations

- **Live Backend Pending Project Keys**: Firebase Auth & Firestore SDKs are wired in code, awaiting a dedicated COMMON Firebase project ID and `.env.local` values.
- **APK Compilation Pending Local Android SDK**: Capacitor Android project is scaffolded; compiling the `.apk` requires installing Android Studio / JDK 17+ / Android SDK (`ANDROID_HOME`).
- **Payments**: Paid experience registration still uses a clearly labeled **simulated UPI preview sheet** until an RBI-compliant payment gateway (e.g., Razorpay/Cashfree) is integrated server-side.
- **Media Uploads**: Creation flows use curated local imagery until Cloud Storage upload + CDN resizing are connected.
- **Full Localization**: Language selector currently translates navigation and core taglines across 8 Indian languages; full screen-level i18n message catalogs remain a next-stage milestone.
