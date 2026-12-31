# COMMON — Android Application (Capacitor) Build & Signing Guide

The web app is packaged with **Capacitor** using the independent application ID `in.common.app` and shares the same Firebase Authentication & Firestore backend as the web app.

## Option 1 — Cloud Build via GitHub Actions (No Local Install)

A ready-to-run workflow is included at `.github/workflows/android-apk.yml`:

1. Push this repository to GitHub (`main` branch).
2. *(Optional)* Add your `VITE_FIREBASE_*` public config values under **Settings → Secrets and variables → Actions** so the APK connects directly to your live Firebase Auth & Firestore project.
3. Open the **Actions** tab → **Build COMMON Android APK** (runs automatically on push to `main`, or trigger manually via **Run workflow**).
4. Download the **`COMMON-debug-apk`** artifact and install `app-debug.apk` on your Android phone.

---

## Option 2 — Local Prerequisites (Missing in current build host)

The current Windows build machine does not have Java JDK or Android SDK installed (`java`, `javac`, `gradle`, `adb`, and `ANDROID_HOME` are absent). Install:

1. **Android Studio** (includes Android SDK, platform-tools, build-tools, and JDK 17/21).
2. Set environment variables:
   - `JAVA_HOME` → Android Studio JBR path (e.g. `C:\Program Files\Android\Android Studio\jbr`)
   - `ANDROID_HOME` → `%LOCALAPPDATA%\Android\Sdk`
   - Add `%ANDROID_HOME%\platform-tools` to `PATH`.

## Generate & Build Debug APK

```powershell
cd C:\Users\luhar\.gemini\antigravity\scratch\common
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleDebug
```

Output debug APK location:

```text
android\app\build\outputs\apk\debug\app-debug.apk
```

Install on a connected phone (with USB Debugging enabled):

```powershell
adb install -r android\app\build\outputs\apk\debug\app-debug.apk
```

## Signed Release APK (Keep credentials outside Git!)

1. Generate a private release keystore **outside** the repository:
   ```powershell
   keytool -genkey -v -keystore C:\secure\common-release.jks -alias common -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Create `android\keystore.properties` (already git-ignored):
   ```properties
   storeFile=C:/secure/common-release.jks
   storePassword=YOUR_STORE_PASSWORD
   keyAlias=common
   keyPassword=YOUR_KEY_PASSWORD
   ```
3. Build release APK / Play Store bundle:
   ```powershell
   cd android
   .\gradlew.bat assembleRelease
   # or: .\gradlew.bat bundleRelease
   ```
4. Never commit `*.jks`, `*.keystore`, `keystore.properties`, or `google-services.json` to GitHub.
