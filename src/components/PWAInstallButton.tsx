import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../utils/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Suppress button when already running inside standalone installed PWA
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        data-testid="pwa-install-btn"
        onClick={handleClick}
        aria-label="Install AirAim app on Android or mobile"
        className="min-h-[34px] px-2.5 py-1 rounded-lg border border-sky-400/40 bg-sky-950/50 hover:bg-sky-900/60 text-sky-200 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5 text-sky-300" />
        <span className="hidden lg:inline">Install App</span>
        <span className="lg:hidden">Install</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#0A1124] border border-sky-500/25 shadow-2xl p-5">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-sky-400" />
                <h2
                  id="pwa-install-guide-title"
                  className="font-display text-base font-semibold text-white"
                >
                  {isIOS
                    ? 'Install AirAim on iPhone / iPad'
                    : 'Install AirAim on Android'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2 text-xs sm:text-sm text-slate-300 list-decimal list-inside leading-relaxed">
                <li>
                  Tap the <strong className="text-white">Share</strong> button in
                  Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and tap{' '}
                  <strong className="text-white">Add to Home Screen</strong>.
                </li>
                <li>
                  Launch <strong className="text-white">AirAim</strong> from your
                  home screen for full-screen standalone play.
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2 text-xs sm:text-sm text-slate-300 list-decimal list-inside leading-relaxed">
                <li>
                  Open AirAim in{' '}
                  <strong className="text-white">Google Chrome</strong> on your
                  Android phone.
                </li>
                <li>
                  Tap the browser menu (<strong className="text-white">⋮</strong>)
                  in the top-right corner and select{' '}
                  <strong className="text-white">Install app</strong> or{' '}
                  <strong className="text-white">Add to Home screen</strong>.
                </li>
                <li>
                  Launch AirAim from your home screen—it opens in full-screen{' '}
                  <strong className="text-white">standalone</strong> landscape
                  mode without browser navigation bars, preserving all saved
                  layouts and preferences.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[42px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
