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

permissions:
  contents: write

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

      - name: Set up Java 21
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '21'

      - name: Install web dependencies
        run: npm install --legacy-peer-deps

      - name: Build production web app
        run: npm run build

      - name: Install Capacitor Android (v7)
        run: npm install --no-save --legacy-peer-deps @capacitor/core@7 @capacitor/cli@7 @capacitor/android@7

      - name: Add Android platform & sync web bundle
        run: |
          if [ ! -d "android" ]; then
            npx cap add android
          fi
          npx cap sync android

      - name: Embed custom Lolzbox launcher icon into APK
        run: |
          if [ -f "public/app-icon.jpg" ]; then
            python3 -m pip install --break-system-packages --quiet pillow || pip3 install --quiet pillow
            python3 - <<'PY'
          import os, shutil
          from PIL import Image, ImageDraw

          src = Image.open("public/app-icon.jpg").convert("RGBA")
          w, h = src.size
          side = min(w, h)
          src = src.crop(((w - side) // 2, (h - side) // 2, (w + side) // 2, (h + side) // 2))

          res_dir = "android/app/src/main/res"
          anydpi = os.path.join(res_dir, "mipmap-anydpi-v26")
          if os.path.isdir(anydpi):
              shutil.rmtree(anydpi)

          densities = {
              "mipmap-mdpi": (48, 108),
              "mipmap-hdpi": (72, 162),
              "mipmap-xhdpi": (96, 216),
              "mipmap-xxhdpi": (144, 324),
              "mipmap-xxxhdpi": (192, 432),
          }

          for folder, (size, fg_size) in densities.items():
              out_dir = os.path.join(res_dir, folder)
              os.makedirs(out_dir, exist_ok=True)

              sq = src.resize((size, size), Image.LANCZOS)
              sq.save(os.path.join(out_dir, "ic_launcher.png"))

              mask = Image.new("L", (size, size), 0)
              ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
              rd = Image.new("RGBA", (size, size), (0, 0, 0, 0))
              rd.paste(sq, (0, 0), mask)
              rd.save(os.path.join(out_dir, "ic_launcher_round.png"))

              fg = Image.new("RGBA", (fg_size, fg_size), (11, 13, 16, 255))
              inner = int(fg_size * 0.72)
              fg_icon = src.resize((inner, inner), Image.LANCZOS)
              off = (fg_size - inner) // 2
              fg.paste(fg_icon, (off, off), fg_icon)
              fg.save(os.path.join(out_dir, "ic_launcher_foreground.png"))
          PY
          fi

      - name: Configure landscape fullscreen orientation
        run: |
          node -e '
            const fs = require("fs");
            const p = "android/app/src/main/AndroidManifest.xml";
            if (!fs.existsSync(p)) process.exit(0);
            let xml = fs.readFileSync(p, "utf8");
            if (!xml.includes("android:screenOrientation=")) {
              xml = xml.replace(
                /(<activity\\b[^>]*android:name="\\.MainActivity")/,
                "$1 android:screenOrientation=\\"sensorLandscape\\""
              );
            }
            if (!xml.includes("android:hardwareAccelerated=")) {
              xml = xml.replace(
                /(<application\\b)/,
                "$1 android:hardwareAccelerated=\\"true\\""
              );
            }
            fs.writeFileSync(p, xml, "utf8");
          '

      - name: Build Android debug APK
        working-directory: android
        run: |
          chmod +x gradlew
          ./gradlew assembleDebug --no-daemon

      - name: Rename APK for download
        run: cp android/app/build/outputs/apk/debug/app-debug.apk Lolzbox.apk

      - name: Upload Lolzbox APK artifact
        uses: actions/upload-artifact@v4
        with:
          name: Lolzbox-debug-apk
          path: Lolzbox.apk
          if-no-files-found: error
          retention-days: 30

      - name: Publish APK to GitHub Releases page
        uses: softprops/action-gh-release@v2
        with:
          tag_name: latest
          name: Lolzbox Android APK (Latest)
          body: |
            Download **Lolzbox.apk** directly below and install it on your Android phone (allow unknown sources if prompted).
            To customize the app icon, replace \`public/app-icon.jpg\` and push to trigger a rebuild.
          files: Lolzbox.apk
          make_latest: true
          draft: false
          prerelease: false
`;

const ANDROID_APK_GUIDE = `# Building Lolzbox as an Android APK

A signed native \`.apk\` binary cannot be compiled inside a web browser sandbox,
so choose any of these real ways to get Lolzbox on Android:

## Option 1 — Cloud APK via GitHub Releases (Recommended, No Android Studio)
1. Push / sync this project to a GitHub repository.
2. GitHub automatically runs \`.github/workflows/build-android-apk.yml\` (~3-5 minutes), embeds \`public/app-icon.jpg\` as the launcher icon, and compiles the app.
3. Open your main GitHub repository page -> click **Releases** on the right sidebar -> download **Lolzbox.apk** directly! (It is also saved under **Actions** -> **Artifacts**.)
4. Transfer \`Lolzbox.apk\` to your Android phone and install it.

To swap the app icon anytime, replace \`public/app-icon.jpg\` and push to GitHub.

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
  assetUrls.add('/app-icon.jpg');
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
  const appIconRes = await fetch('/app-icon.jpg');
  if (appIconRes.ok) zip.file('public/app-icon.jpg', await appIconRes.blob());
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
