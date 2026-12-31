# COMMON — Independent GCP & Firebase Deployment Guide

COMMON must always be deployed **independently** from the Arkay website — separate project/service, separate domain/URL, separate environment variables, and separate source repository.

## Why Deployment Was Not Executed Automatically

During the environment audit:
- `gcloud` CLI is authenticated as `sreeragcp007@gmail.com`.
- Accessible projects are `docubrain-app-8472`, `hazel-stream-508113-h6`, `gen-lang-client-0023563075`, and four default `My First Project` IDs.
- **No dedicated COMMON GCP/Firebase project exists yet**, and `firebase` CLI is not installed.
- Per safety policy, no existing project was modified and no new billed project or API was created automatically.

## Option A — Firebase Hosting + Auth + Cloud Firestore (Recommended)

1. Create a new dedicated Firebase project (e.g., `common-india-prod`) in the Firebase Console — do **not** reuse Arkay or DocuBrain projects.
2. Enable **Authentication** → Sign-in methods:
   - Email/Password (enable email verification template)
   - Google (optional)
3. Enable **Cloud Firestore** in `asia-south1` (Mumbai) for low latency across India.
4. Register a **Web App** inside the project and copy the public config into `.env.local` (based on `.env.example`).
5. Add your deployed domain(s) under **Authentication → Settings → Authorized domains**.
6. Deploy rules, indexes, and hosting:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use common-india-prod
   npm run build
   firebase deploy --only firestore:rules,firestore:indexes,hosting
   ```

## Option B — Independent GCP Cloud Run (Static Container)

A multi-stage `deploy/Dockerfile` and SPA-aware `deploy/nginx.conf` (port `8080`, gzip, cache headers, security headers) are included.

After confirming your target `<COMMON_PROJECT_ID>`:

1. Validate leaf-level syntax first:
   ```bash
   gcloud help run deploy
   ```
2. Build and deploy an isolated Cloud Run service named `common-web` in `asia-south1`:
   ```bash
   gcloud run deploy common-web \
     --project=<COMMON_PROJECT_ID> \
     --region=asia-south1 \
     --source=. \
     --allow-unauthenticated
   ```
   (Pass `VITE_FIREBASE_*` build arguments as needed via Cloud Build config — never pass service-account keys or private secrets into the frontend build.)
3. Confirm the deployed HTTPS URL loads cleanly, refreshes on nested routes without 404s, and authorizes Firebase Auth redirects on the new hostname.

## Verification Checklist

- [ ] Arkay repository, routing, domain, and environment variables untouched
- [ ] HTTPS active on public URL
- [ ] Browser refresh works on `#/discover`, `#/communities/comm-robotics`, `#/profile`
- [ ] Firebase Authorized Domains include production URL and `localhost`
- [ ] `firestore.rules` deployed (default-deny verified)
- [ ] No secrets or `.env.local` committed to Git
