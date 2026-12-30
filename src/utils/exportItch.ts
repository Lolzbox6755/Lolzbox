import JSZip from 'jszip';
import { MAPS } from '../game/mapsData';

export interface ExportProgress {
  label: string;
  pct: number;
}

export const CAPACITOR_CONFIG = {
  appId: 'com.lolzbox.sandbox',
  appName: 'Lolzbox',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#0B0D10',
  },
};

export const GITHUB_ACTIONS_APK_WORKFLOW = `name: Build Android APK

on:
  push:
    branches: [main, master]
  workflow_dispatch:

jobs:
  build-apk:
    name: Build Lolzbox Debug APK
    runs-on: ubuntu-latest

    steps:
      - name: Check out repository
        uses: actions/checkout@v4

      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'

      - name: Set up Java 21
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '21'

      - name: Install web dependencies
        run: npm install --legacy-peer-deps

      - name: Build production web app
        run: npm run build

      - name: Install Capacitor Android packages
        run: npm install --no-save --legacy-peer-deps @capacitor/core@latest @capacitor/cli@latest @capacitor/android@latest

      - name: Add Android platform & sync web bundle
        run: |
          if [ ! -d "android" ]; then
            npx cap add android
          fi
          npx cap sync android

      - name: Configure landscape fullscreen orientation
        run: |
          MANIFEST="android/app/src/main/AndroidManifest.xml"
          if [ -f "$MANIFEST" ]; then
            python3 - << 'PYEOF'
          import re
          path = "android/app/src/main/AndroidManifest.xml"
          with open(path, "r", encoding="utf-8") as f:
              content = f.read()
          if "android:screenOrientation=" not in content:
              content = re.sub(
                  r'(<activity\\b[^>]*android:name="\\.MainActivity")',
                  r'\\1 android:screenOrientation="sensorLandscape"',
                  content,
                  count=1,
              )
          if "android:hardwareAccelerated=" not in content:
              content = re.sub(
                  r'(<application\\b)',
                  r'\\1 android:hardwareAccelerated="true"',
                  content,
                  count=1,
              )
          with open(path, "w", encoding="utf-8") as f:
              f.write(content)
          PYEOF
          fi

      - name: Grant Gradle execute permission
        run: chmod +x android/gradlew

      - name: Build Android debug APK
        working-directory: android
        run: ./gradlew assembleDebug --no-daemon

      - name: Upload Lolzbox APK artifact
        uses: actions/upload-artifact@v4
        with:
          name: Lolzbox-debug-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk
          if-no-files-found: error
          retention-days: 30
`;

const ANDROID_APK_GUIDE = `# Building Lolzbox as an Android APK

A signed native \`.apk\` binary cannot be compiled inside a web browser sandbox,
so choose any of these three real ways to get Lolzbox on Android:

## Option 1 — Cloud APK via GitHub Actions (Recommended, No Android Studio)
1. Push / sync this project to a GitHub repository.
2. GitHub automatically runs \`.github/workflows/build-android-apk.yml\` (~3-5 minutes).
3. Open the **Actions** tab on GitHub -> click the latest **Build Android APK** run.
4. Scroll to **Artifacts** -> download **Lolzbox-debug-apk**.
5. Unzip it to get \`app-debug.apk\`, transfer it to your Android phone, and install it.

(For Google Play publishing later, add a release keystore and run \`./gradlew assembleRelease\`.)

## Option 2 — Instant Android Install (No PC Required)
1. Open your deployed Lolzbox URL in Google Chrome on Android.
2. Tap **Install App on This Device** inside Export & Install (or Chrome menu -> **Install app**).
3. Lolzbox launches fullscreen offline with virtual touch controls.

## Option 3 — Local Build with Android Studio (Capacitor)
1. Ensure \`capacitor.config.json\` (included here) sits at the project root.
2. Run:
   \`\`\`bash
   npm install
   npm run build
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npx cap add android
   npx cap sync android
   npx cap open android
   \`\`\`
3. In Android Studio, click **Build -> Build Bundle(s) / APK(s) -> Build APK(s)**.
   The output file appears at \`android/app/build/outputs/apk/debug/app-debug.apk\`.

## Option 4 — Trusted Web Activity (Bubblewrap)
If your game is already hosted over HTTPS (for example on itch.io or GitHub Pages):
\`\`\`bash
npm install -g @bubblewrap/cli
bubblewrap init --manifest=https://YOUR_HOSTED_URL/manifest.json
bubblewrap build
\`\`\`
`;

const ITCH_README = `# Uploading Lolzbox to itch.io

1. Create a new project on https://itch.io/game/new
2. Set **Kind of project** to **HTML**.
3. Upload \`lolzbox-itch.zip\` and check **"This file will be played in the browser"**.
4. Recommended viewport: **1280 x 720** (check **Fullscreen button** and **Mobile friendly**).
5. Save and publish.

Note: If you exported this ZIP from a live development preview server rather than a production build,
run \`npm run build\` locally and zip the contents of \`dist/\` (relative asset paths are already enabled via \`base: './'\`).
`;

function toRelative(html: string): string {
  return html
    .replace(/(src|href)="\/(?!\/)/g, '$1="./')
    .replace(/(src|href)='\/(?!\/)/g, "$1='./");
}

function normalizeFetchPath(p: string): string {
  if (p.startsWith('./')) return '/' + p.slice(2);
  if (p.startsWith('/')) return p;
  return '/' + p;
}

export async function downloadItchZip(onProgress?: (p: ExportProgress) => void): Promise<void> {
  const zip = new JSZip();
  onProgress?.({ label: 'Collecting game entry files', pct: 15 });

  const indexRes = await fetch(window.location.origin + '/');
  const rawHtml = await indexRes.text();
  zip.file('index.html', toRelative(rawHtml));

  const assetUrls = new Set<string>();
  const attrRegex = /(?:src|href)=["'](\.?\/[^"']+)["']/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(rawHtml)) !== null) {
    const url = normalizeFetchPath(match[1]);
    if (!url.startsWith('//') && !url.includes('@vite') && !url.includes('@react-refresh')) {
      assetUrls.add(url);
    }
  }

  assetUrls.add('/manifest.json');
  assetUrls.add('/icon.svg');
  assetUrls.add('/sw.js');
  MAPS.forEach((m) => assetUrls.add(normalizeFetchPath(m.previewImage)));

  const list = Array.from(assetUrls);
  let done = 0;
  for (const assetPath of list) {
    try {
      const r = await fetch(assetPath);
      if (r.ok) {
        const blob = await r.blob();
        const zipPath = assetPath.replace(/^\/+/, '');
        zip.file(zipPath, blob);
      }
    } catch {
      // skip unreachable optional asset
    }
    done += 1;
    onProgress?.({
      label: `Bundling assets (${done}/${list.length})`,
      pct: 20 + Math.round((done / Math.max(1, list.length)) * 60),
    });
  }

  onProgress?.({ label: 'Adding APK & itch.io guides', pct: 86 });
  zip.file('capacitor.config.json', JSON.stringify(CAPACITOR_CONFIG, null, 2));
  zip.file('.github/workflows/build-android-apk.yml', GITHUB_ACTIONS_APK_WORKFLOW);
  zip.file('BUILD_ANDROID_APK.md', ANDROID_APK_GUIDE);
  zip.file('README_ITCH_IO.md', ITCH_README);

  onProgress?.({ label: 'Compressing archive', pct: 95 });
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'lolzbox-itch.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  onProgress?.({ label: 'Download complete', pct: 100 });
}

export async function downloadAndroidConfigPack(): Promise<void> {
  const zip = new JSZip();
  zip.file('capacitor.config.json', JSON.stringify(CAPACITOR_CONFIG, null, 2));
  zip.file('.github/workflows/build-android-apk.yml', GITHUB_ACTIONS_APK_WORKFLOW);
  zip.file('BUILD_ANDROID_APK.md', ANDROID_APK_GUIDE);

  const manifestRes = await fetch('/manifest.json');
  if (manifestRes.ok) zip.file('manifest.json', await manifestRes.blob());
  const iconRes = await fetch('/icon.svg');
  if (iconRes.ok) zip.file('icon.svg', await iconRes.blob());

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'lolzbox-android-apk-kit.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
