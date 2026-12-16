import { useEffect, useState } from 'react';
import { PANORAMATRIP_DEFAULT_LOGO, resolveAssetUrl } from '../../utils/assets';
import { useI18n } from '../../shared/i18n';

interface SplashLoaderProps {
  businessName?: string;
  tagline?: string;
  logoUrl?: string;
  durationMs?: number;
  onFinish: () => void;
}

/**
 * 4.8-second cinematic animated logo intro for Panorama Trip:
 * - Animated Mount Bromo sunrise glow & glowing SVG mountain ridge draw
 * - Dual counter-rotating compass/meridian orbital rings around the official logo with sheen sweep
 * - Billowing mountain mist & floating golden sunrise embers
 * - Staggered Panorama Trip typography & 3-stage expedition progress caption
 * - Clean zoom-fade exit & instant skip button / ?autostart=1 bypass
 */
export function SplashLoader({
  businessName = 'Panorama Trip',
  tagline = 'Explore Nature. Enjoy The Journey.',
  logoUrl,
  durationMs = 4800,
  onFinish,
}: SplashLoaderProps) {
  const { locale, t } = useI18n();
  const [exiting, setExiting] = useState(false);
  const [phase, setPhase] = useState<0 | 1 | 2>(0);
  const [percent, setPercent] = useState(8);
  const resolvedLogo = resolveAssetUrl(logoUrl || PANORAMATRIP_DEFAULT_LOGO);

  const safeName = businessName || 'Panorama Trip';
  const nameWords = safeName.trim().split(/\s+/);
  const firstWord = nameWords.length > 1 ? nameWords.slice(0, -1).join(' ') : safeName;
  const accentWord = nameWords.length > 1 ? nameWords[nameWords.length - 1] : '';

  useEffect(() => {
    const startTime = Date.now();
    const tick = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const ratio = Math.min(1, elapsed / Math.max(1200, durationMs - 450));
      const eased = 1 - Math.pow(1 - ratio, 2.3);
      setPercent(Math.min(100, Math.max(8, Math.round(eased * 100))));
      if (ratio >= 0.72) setPhase(2);
      else if (ratio >= 0.34) setPhase(1);
    }, 80);

    const fadeTimer = setTimeout(() => setExiting(true), Math.max(1200, durationMs - 550));
    const doneTimer = setTimeout(() => onFinish(), durationMs);

    return () => {
      clearInterval(tick);
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [durationMs, onFinish]);

  const statusText =
    locale === 'en'
      ? [
          'Awakening the Bromo sunrise horizon...',
          'Preparing 4x4 Jeep fleet & curated trails...',
          `Welcome to ${safeName}`,
        ][phase]
      : [
          'Menyalakan panorama fajar pegunungan...',
          'Menyiapkan armada Jeep 4x4 & rute wisata...',
          `Selamat datang di ${safeName}`,
        ][phase];

  return (
    <div
      data-testid="splash-loader"
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#08110D] text-white px-5 transition-all duration-500 ease-out ${
        exiting ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* 1. Deep Alpine Night-to-Sunrise Radial Atmosphere */}
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 85% 60% at 50% 62%, rgba(217,107,39,0.22) 0%, rgba(22,58,43,0.34) 44%, rgba(8,17,13,0.98) 100%)',
        }}
      />

      {/* 2. Billowing Volcanic Mist & Rising Sunrise Glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2 w-[320px] sm:w-[460px] h-[320px] sm:h-[460px] rounded-full blur-3xl animate-splash-sun"
          style={{
            background:
              'radial-gradient(circle, rgba(244,162,97,0.34) 0%, rgba(217,107,39,0.16) 45%, transparent 72%)',
          }}
        />
        <div
          className="absolute -bottom-24 left-1/4 w-[480px] h-[320px] rounded-full blur-3xl animate-smoke-a"
          style={{
            background:
              'radial-gradient(circle, rgba(217,107,39,0.24) 0%, rgba(22,58,43,0.16) 55%, transparent 75%)',
          }}
        />
        <div
          className="absolute -top-24 right-1/4 w-[460px] h-[320px] rounded-full blur-3xl animate-smoke-b"
          style={{
            background:
              'radial-gradient(circle, rgba(167,224,193,0.16) 0%, rgba(22,58,43,0.12) 55%, transparent 75%)',
          }}
        />

        {/* Subtle golden sunrise particles */}
        {[
          { left: '18%', bottom: '18%', delay: '0s', size: 4 },
          { left: '32%', bottom: '14%', delay: '0.9s', size: 5 },
          { left: '52%', bottom: '12%', delay: '1.6s', size: 4 },
          { left: '68%', bottom: '16%', delay: '0.4s', size: 5 },
          { left: '82%', bottom: '20%', delay: '1.2s', size: 3 },
        ].map((p, idx) => (
          <span
            key={idx}
            className="absolute rounded-full bg-amber-300/75 animate-ember"
            style={{
              left: p.left,
              bottom: p.bottom,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: p.delay,
              boxShadow: '0 0 12px rgba(244,162,97,0.85)',
            }}
          />
        ))}
      </div>

      {/* 3. Animated Mount Bromo Horizon Silhouette */}
      <svg
        viewBox="0 0 1200 260"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-0 w-full h-36 sm:h-48 opacity-85"
      >
        <defs>
          <linearGradient id="splashRidgeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(110, 231, 183, 0.15)" />
            <stop offset="50%" stopColor="rgba(244, 162, 97, 0.95)" />
            <stop offset="100%" stopColor="rgba(110, 231, 183, 0.15)" />
          </linearGradient>
          <linearGradient id="splashMountFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#132A20" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#070E0A" stopOpacity="1" />
          </linearGradient>
        </defs>
        <path
          d="M0,260 L0,188 L135,142 L265,166 L410,92 L515,134 L605,64 L710,126 L830,86 L975,152 L1095,122 L1200,168 L1200,260 Z"
          fill="url(#splashMountFill)"
        />
        <path
          d="M0,188 L135,142 L265,166 L410,92 L515,134 L605,64 L710,126 L830,86 L975,152 L1095,122 L1200,168"
          fill="none"
          stroke="url(#splashRidgeGrad)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="animate-splash-ridge"
        />
      </svg>

      {/* 4. Centerpiece Animated Logo Crest + Orbital Compass Rings */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-sm w-full">
        <div className="relative flex items-center justify-center w-44 h-44 sm:w-52 sm:h-52">
          {/* Pulsing sunrise halo */}
          <div
            className="absolute inset-4 rounded-full blur-2xl animate-splash-glow"
            style={{
              background:
                'radial-gradient(circle, rgba(217,107,39,0.52) 0%, rgba(22,120,82,0.28) 60%, transparent 100%)',
            }}
            aria-hidden="true"
          />

          {/* Outer clockwise compass meridian ring */}
          <svg
            viewBox="0 0 220 220"
            className="absolute inset-0 w-full h-full animate-splash-orbit-cw"
            aria-hidden="true"
          >
            <circle
              cx="110"
              cy="110"
              r="102"
              fill="none"
              stroke="rgba(244,162,97,0.32)"
              strokeWidth="1.25"
              strokeDasharray="6 10"
            />
            <circle
              cx="110"
              cy="110"
              r="102"
              fill="none"
              stroke="#F4A261"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="54 590"
            />
            <circle cx="110" cy="8" r="3.5" fill="#F4A261" />
          </svg>

          {/* Inner counter-clockwise emerald energy ring */}
          <svg
            viewBox="0 0 220 220"
            className="absolute inset-3 w-[calc(100%-24px)] h-[calc(100%-24px)] animate-splash-orbit-ccw"
            aria-hidden="true"
          >
            <circle
              cx="110"
              cy="110"
              r="96"
              fill="none"
              stroke="rgba(167,243,208,0.22)"
              strokeWidth="1"
            />
            <circle
              cx="110"
              cy="110"
              r="96"
              fill="none"
              stroke="#34D399"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeDasharray="68 540"
            />
          </svg>

          {/* Official Panorama Trip Logo Badge with Sheen Sweep */}
          <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-[26px] bg-white p-2.5 shadow-[0_20px_60px_rgba(0,0,0,0.6)] ring-2 ring-white/25 flex items-center justify-center overflow-hidden animate-splash-logo">
            <img
              src={resolvedLogo}
              alt={`Logo ${safeName}`}
              className="w-full h-full object-contain rounded-2xl relative z-10"
            />
            <div
              className="pointer-events-none absolute inset-y-0 -left-10 w-14 z-20 animate-splash-sheen"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.68) 50%, transparent 100%)',
              }}
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Staggered Cinematic Typography */}
        <h1 className="mt-5 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white animate-splash-title">
          <span>{firstWord}</span>
          {accentWord && (
            <>
              {' '}
              <span className="bg-gradient-to-r from-[#F4A261] via-[#F7C59F] to-[#D96B27] bg-clip-text text-transparent">
                {accentWord}
              </span>
            </>
          )}
        </h1>

        <div className="mt-2.5 flex items-center justify-center gap-2.5 animate-splash-tagline">
          <span className="h-px w-7 bg-gradient-to-r from-transparent to-amber-400/70" aria-hidden="true" />
          <p className="text-xs sm:text-sm text-[#DCE7E0]/85 tracking-wider font-medium">
            {tagline}
          </p>
          <span className="h-px w-7 bg-gradient-to-l from-transparent to-amber-400/70" aria-hidden="true" />
        </div>

        {/* Glowing Expedition Progress Track */}
        <div className="mt-7 w-full max-w-[240px] sm:max-w-[270px] space-y-2 animate-splash-tagline">
          <div className="w-full h-1.5 rounded-full bg-white/12 overflow-hidden ring-1 ring-white/10">
            <div
              className="h-full w-full rounded-full animate-splash-bar"
              style={{
                background: 'linear-gradient(90deg, #10B981 0%, #D96B27 55%, #F7C59F 100%)',
                boxShadow: '0 0 14px rgba(244,162,97,0.75)',
              }}
            />
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-white/70">
            <span className="truncate">{statusText}</span>
            <span className="font-mono font-semibold text-amber-300 tabular-nums shrink-0">
              {percent}%
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onFinish}
          className="mt-6 px-4 py-2 text-xs font-semibold text-white/75 hover:text-white border border-white/20 hover:border-amber-300/50 bg-white/5 hover:bg-white/10 rounded-lg transition-colors backdrop-blur-xs"
        >
          {t('splash.skip')}
        </button>
      </div>
    </div>
  );
}
