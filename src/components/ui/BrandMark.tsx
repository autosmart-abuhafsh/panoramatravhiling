import { useState } from 'react';
import { PANORAMATRIP_DEFAULT_LOGO, resolveAssetUrl } from '../../utils/assets';

interface BrandMarkProps {
  businessName: string;
  logoUrl?: string;
  inverted?: boolean;
  heightClass?: string;
  sizeClass?: string;
  showWordmark?: boolean;
}

/**
 * Displays the official Panorama Trip logo mark with exact aspect ratio preserved (object-contain),
 * cleanly legible on both Light Mode and Dark Mode surfaces across mobile & desktop.
 */
export function BrandMark({
  businessName,
  logoUrl,
  inverted = false,
  heightClass = 'h-8 sm:h-9',
  sizeClass = 'text-[15px] sm:text-lg',
  showWordmark = true,
}: BrandMarkProps) {
  const [imgError, setImgError] = useState(false);
  const effectiveLogo = resolveAssetUrl(logoUrl || PANORAMATRIP_DEFAULT_LOGO);
  const displayName = businessName || 'Panorama Trip';

  if (effectiveLogo && !imgError) {
    return (
      <span className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 min-w-0">
        <span className="inline-flex items-center justify-center rounded-lg bg-white p-0.5 shadow-2xs ring-1 ring-black/5 shrink-0">
          <img
            src={effectiveLogo}
            alt={`Logo ${displayName}`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className={`${heightClass} w-auto max-w-[120px] sm:max-w-[140px] object-contain rounded-md`}
          />
        </span>
        {showWordmark && (
          <span
            className={`font-display ${sizeClass} font-extrabold tracking-tight whitespace-nowrap shrink-0 ${
              inverted
                ? 'text-white'
                : 'text-[var(--brand-primary)] dark:text-[#EAF3EE]'
            }`}
          >
            {displayName}
          </span>
        )}
      </span>
    );
  }

  return (
    <span
      className={`font-display ${sizeClass} font-extrabold tracking-tight whitespace-nowrap shrink-0 ${
        inverted ? 'text-white' : 'text-[var(--brand-primary)] dark:text-[#EAF3EE]'
      }`}
    >
      {displayName}
    </span>
  );
}
