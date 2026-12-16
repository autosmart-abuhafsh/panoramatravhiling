/**
 * Resolves asset paths cleanly across local dev, AI Studio server, Vercel (vercel.app),
 * and GitHub Pages subpath hosting (username.github.io/repo-name/).
 */
export function resolveAssetUrl(rawUrl: string | undefined | null): string {
  const value = String(rawUrl || '').trim();
  if (!value) return '';
  if (
    value.startsWith('http://') ||
    value.startsWith('https://') ||
    value.startsWith('data:') ||
    value.startsWith('blob:')
  ) {
    return value;
  }
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  if (value.startsWith('/')) {
    if (base === '.') {
      return `.${value}`;
    }
    if (!base) {
      return value;
    }
    return `${base}${value}`;
  }
  return value;
}

export const PANORAMATRIP_DEFAULT_LOGO = '/src/assets/images/panoramatrip_logo_1797417847633.jpg';
