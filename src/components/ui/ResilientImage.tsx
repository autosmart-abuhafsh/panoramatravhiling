import { useState } from 'react';
import { Mountain } from 'lucide-react';
import { resolveAssetUrl } from '../../utils/assets';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  aspectClass?: string;
  priority?: boolean;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-[4/3]',
  priority = false,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveAssetUrl(src);

  if (!resolved || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`${aspectClass} w-full bg-gradient-to-br from-[#163A2B] via-[#1F4A37] to-[#2B3630] flex flex-col items-center justify-center p-6 text-center text-[#EFE9DF] ${className}`}
      >
        <Mountain className="w-8 h-8 opacity-75 mb-2" aria-hidden="true" />
        <span className="text-xs font-medium tracking-wide opacity-80 line-clamp-2 max-w-[200px]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <div className={`${aspectClass} w-full overflow-hidden bg-[#EFE9DF] dark:bg-[#19221E]`}>
      <img
        src={resolved}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    </div>
  );
}
