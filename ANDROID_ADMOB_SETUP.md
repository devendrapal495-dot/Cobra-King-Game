# Android APK Export Setup (Phone + PC)

This project is pre-wired with `@capacitor/core`, `@capacitor-community/admob`, `capacitor.config.ts`, and `.github/workflows/build-apk.yml` to show your bottom banner ad (`ca-app-pub-1133447970595283/7833765000`) on the Home screen.

## Build APK Using Only a Phone (GitHub Actions — No PC Needed)

1. Export/push this project to a GitHub repository (using AI Studio's GitHub export or by uploading the downloaded ZIP files to a new GitHub repo in your phone's browser).
2. Open your repository on GitHub in your phone browser and tap the **Actions** tab.
3. Tap **Build Android APK** → **Run workflow** (or it runs automatically on push).
4. Once finished (~2–3 minutes), scroll down to **Artifacts** and tap **CobraKing-Android-APK** to download `app-debug.apk` directly to your phone and install it.

## Build Manually on a PC (Optional)

1. Install Capacitor CLI & Android platform:
   ```bash
   npm install --legacy-peer-deps
   npm install --legacy-peer-deps @capacitor/cli@^9.0.0 @capacitor/android@^9.0.0
   npm run build --legacy-peer-deps
   npx cap add android
   ```
2. Add your AdMob **App ID** inside `android/app/src/main/AndroidManifest.xml` inside `<application>...</application>`:
   ```xml
   <meta-data
       android:name="com.google.android.gms.ads.APPLICATION_ID"
       android:value="ca-app-pub-1133447970595283~1072594733" />
   ```
3. Sync and open Android Studio:
   ```bash
   npx cap sync android
   npx cap open android
   ```
