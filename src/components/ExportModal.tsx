import { useState } from 'react';
import { ArrowLeft, Check, Cloud, Copy, Download, Package, Smartphone } from 'lucide-react';
import { downloadAndroidConfigPack, downloadItchZip, type ExportProgress } from '../utils/exportItch';
import { usePWAInstall } from '../utils/usePWAInstall';

interface Props {
  onBack: () => void;
}

type ExportTab = 'cloud' | 'install' | 'local';

const LOCAL_CAPACITOR_CMD = `npm install
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npx cap open android`;

const BUBBLEWRAP_CMD = `npm install -g @bubblewrap/cli
bubblewrap init --manifest=https://YOUR_HOSTED_URL/manifest.json
bubblewrap build`;

function CopyBlock({ label, command }: { label: string; command: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked
    }
  };

  return (
    <div className="rounded-lg bg-[#0d1015] border border-white/10 overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-white/8">
        <span className="text-xs font-medium text-[#9ca3af]">{label}</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold text-white bg-[#1b212b] hover:bg-[#252d3b] transition-colors whitespace-nowrap shrink-0"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="p-4 text-xs leading-relaxed font-mono-num text-[#e5e7eb] overflow-x-auto scroll-sleek">
        {command}
      </pre>
    </div>
  );
}

export function ExportModal({ onBack }: Props) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [tab, setTab] = useState<ExportTab>('cloud');
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleItchExport = async () => {
    setBusy(true);
    setError(null);
    try {
      await downloadItchZip((p) => setProgress(p));
    } catch {
      setError('Could not bundle assets automatically. Run "npm run build" and zip the dist/ folder for itch.io.');
    } finally {
      setBusy(false);
    }
  };

  const handleAndroidKit = async () => {
    setError(null);
    try {
      await downloadAndroidConfigPack();
    } catch {
      setError('Failed to create Android APK kit.');
    }
  };

  const steps = [
    {
      num: '01.',
      title: 'Sync Lolzbox to GitHub',
      desc: 'Open the GitHub panel in your workspace toolbar (or use the button in chat) to connect and push this project to a repository.',
    },
    {
      num: '02.',
      title: 'Auto-Build & Publish to GitHub Releases',
      desc: 'GitHub compiles the app on Ubuntu with Java 21, embeds the custom Lolzbox icon into every Android density, locks landscape fullscreen, and posts Lolzbox.apk directly on your repo page under Releases (~3–5 min).',
    },
    {
      num: '03.',
      title: 'Download Straight From the Repo Page',
      desc: 'Open your GitHub repository homepage, click Releases on the right side, and tap Lolzbox.apk to download directly (also available under Actions → Artifacts).',
    },
    {
      num: '04.',
      title: 'Install on Your Android Phone',
      desc: 'Tap Lolzbox.apk on your phone and allow installing from unknown sources if prompted.',
    },
  ];

  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-[#0b0d10]/96 animate-panel-in">
      <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onBack}
            className="p-2 -ml-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md text-[#9ca3af] hover:text-white hover:bg-white/6 transition-colors shrink-0"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-none truncate">
              Export & Install
            </h2>
            <p className="text-xs text-[#8b949e] mt-1 truncate">
              Build a downloadable Android APK, install directly, or upload to itch.io
            </p>
          </div>
        </div>
      </div>

      {/* Method Tabs */}
      <div className="px-6 pt-4 border-b border-white/8">
        <div className="max-w-[960px] mx-auto flex items-center gap-1.5 overflow-x-auto scroll-sleek pb-4">
          {([
            { id: 'cloud', label: 'Cloud APK (GitHub)', icon: Cloud },
            { id: 'install', label: 'Instant Phone Install', icon: Smartphone },
            { id: 'local', label: 'itch.io & Local Studio', icon: Package },
          ] as { id: ExportTab; label: string; icon: typeof Cloud }[]).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2 px-4 min-h-[44px] rounded-md text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#e85d04] border-[#e85d04] text-white'
                    : 'bg-[#12151b] border-white/10 text-[#9ca3af] hover:text-white hover:border-white/25'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scroll-sleek px-6 py-7">
        <div className="max-w-[960px] mx-auto animate-panel-in" key={tab}>
          {error && (
            <div className="mb-5 p-3.5 rounded-md bg-red-500/10 border border-red-500/30 text-xs text-red-300">
              {error}
            </div>
          )}

          {tab === 'cloud' && (
            <div className="space-y-6">
              <div className="p-6 rounded-lg bg-[#12151b] border border-white/10 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/8">
                  <div>
                    <h3 className="font-display text-2xl font-bold text-white leading-none">
                      Build Lolzbox.apk in the Cloud
                    </h3>
                    <p className="text-xs text-[#9ca3af] mt-1.5">
                      No Android Studio or SDK download needed · Landscape fullscreen pre-configured
                    </p>
                  </div>
                  <button
                    onClick={handleAndroidKit}
                    className="flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-md bg-[#e85d04] hover:bg-[#f97316] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    Download APK Kit (.zip)
                  </button>
                </div>

                <div className="divide-y divide-white/8">
                  {steps.map((s) => (
                    <div key={s.num} className="py-4 first:pt-0 last:pb-0 flex gap-4">
                      <span className="font-mono-num text-sm font-semibold text-[#e85d04] pt-0.5 shrink-0">
                        {s.num}
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-white">{s.title}</div>
                        <p className="text-xs sm:text-sm text-[#9ca3af] mt-1 leading-relaxed">
                          {s.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-lg bg-[#12151b] border border-white/10 flex items-center gap-4">
                <img
                  src="./app-icon.jpg"
                  alt="Lolzbox app icon"
                  className="w-16 h-16 rounded-xl object-cover border border-white/15 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white">Embedded APK & Home Screen Icon</div>
                  <p className="text-xs text-[#9ca3af] mt-1 leading-relaxed">
                    GitHub automatically converts <span className="font-mono-num text-white">public/app-icon.jpg</span> into all Android launcher icon sizes. Replace that file and push to swap the icon anytime.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-[#12151b] border border-white/8 text-xs text-[#9ca3af] leading-relaxed">
                Signed native <span className="font-mono-num text-white">.apk</span> files cannot be compiled directly inside a web browser. This project already includes <span className="font-mono-num text-white">capacitor.config.json</span> and <span className="font-mono-num text-white">.github/workflows/build-android-apk.yml</span> so pushing to GitHub publishes <span className="font-mono-num text-white">Lolzbox.apk</span> directly on your Releases page.
              </div>
            </div>
          )}

          {tab === 'install' && (
            <div className="p-6 rounded-lg bg-[#12151b] border border-white/10 space-y-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-md bg-emerald-500/15 text-emerald-400">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-2xl font-bold text-white leading-none">
                    Instant Phone Install
                  </h3>
                  <p className="text-xs text-[#8b949e] mt-0.5">
                    Fullscreen offline web app with virtual touch controls
                  </p>
                </div>
              </div>

              <p className="text-sm text-[#cbd5e1] leading-relaxed">
                If you just want to play Lolzbox on your phone right away without waiting for an APK build, install it straight from your mobile browser. It runs fullscreen and caches core files for offline play.
              </p>

              <div className="divide-y divide-white/8 text-sm">
                <div className="py-3">
                  <div className="font-semibold text-white">Android (Chrome)</div>
                  <p className="text-xs text-[#9ca3af] mt-1">
                    Tap the install button below if available, or open the Chrome menu and tap <strong className="text-white">Install app</strong> / <strong className="text-white">Add to Home screen</strong>.
                  </p>
                </div>
                <div className="py-3">
                  <div className="font-semibold text-white">iPhone / iPad (Safari)</div>
                  <p className="text-xs text-[#9ca3af] mt-1">
                    Tap the <strong className="text-white">Share</strong> button in Safari, scroll down, and tap <strong className="text-white">Add to Home Screen</strong>.
                  </p>
                </div>
              </div>

              {isInstalled && (
                <div className="text-xs font-medium text-emerald-400">
                  Lolzbox is already installed on this device.
                </div>
              )}
              {isIOS && !isInstalled && (
                <div className="text-xs text-[#e85d04]">
                  Safari detected — use Share then Add to Home Screen above.
                </div>
              )}
              {isInstallable && !isInstalled && (
                <button
                  onClick={() => install()}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 min-h-[44px] rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
                >
                  <Smartphone className="w-4 h-4" />
                  Install App on This Device
                </button>
              )}
            </div>
          )}

          {tab === 'local' && (
            <div className="space-y-6">
              <div className="p-6 rounded-lg bg-[#12151b] border border-white/10 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display text-2xl font-bold text-white leading-none">
                      itch.io HTML5 Package
                    </h3>
                    <p className="text-xs text-[#9ca3af] mt-1">
                      Downloads lolzbox-itch.zip with relative paths, map previews, and upload guide
                    </p>
                  </div>
                  <button
                    onClick={handleItchExport}
                    disabled={busy}
                    className="flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-md bg-[#e85d04] hover:bg-[#f97316] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    {busy ? 'Packaging ZIP...' : 'Download for itch.io (.zip)'}
                  </button>
                </div>

                {progress && (
                  <div className="space-y-1.5 pt-2">
                    <div className="flex items-center justify-between text-xs text-[#9ca3af]">
                      <span>{progress.label}</span>
                      <span className="font-mono-num text-white">{progress.pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-sm bg-[#1f242e] overflow-hidden">
                      <div
                        className="h-full bg-[#e85d04] transition-all duration-150"
                        style={{ width: `${progress.pct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <CopyBlock label="Local Android Studio (Capacitor)" command={LOCAL_CAPACITOR_CMD} />
                <CopyBlock label="Wrap Hosted URL with Bubblewrap (TWA)" command={BUBBLEWRAP_CMD} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
