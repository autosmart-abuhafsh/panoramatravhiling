import { useState } from 'react';
import { Globe, Lock, Menu, Moon, Sun, X } from 'lucide-react';
import type { ThemeMode, WebsiteSettings } from '../../shared/types';
import { useI18n } from '../../shared/i18n';
import { BrandMark } from '../ui/BrandMark';

export type PublicRoute =
  | 'home'
  | 'tentang-kami'
  | 'paket-wisata'
  | 'rental'
  | 'adventure'
  | 'kuliner'
  | 'galeri'
  | 'kontak'
  | 'booking'
  | 'admin';

interface NavbarProps {
  currentRoute: PublicRoute;
  settings: WebsiteSettings;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (route: PublicRoute) => void;
}

const NAV_ITEMS: Array<{ route: PublicRoute; key: string }> = [
  { route: 'home', key: 'nav.home' },
  { route: 'tentang-kami', key: 'nav.about' },
  { route: 'paket-wisata', key: 'nav.packages' },
  { route: 'rental', key: 'nav.rental' },
  { route: 'adventure', key: 'nav.adventure' },
  { route: 'kuliner', key: 'nav.culinary' },
  { route: 'galeri', key: 'nav.gallery' },
  { route: 'kontak', key: 'nav.contact' },
];

export function Navbar({
  currentRoute,
  settings,
  theme,
  onToggleTheme,
  onNavigate,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { locale, setLocale, t } = useI18n();

  const handleNav = (route: PublicRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 dark:bg-[#0D1210]/95 backdrop-blur-md border-b border-neutral-200/80 dark:border-[#24302B] no-print transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-2 sm:gap-4">
        {/* Zone 1: Brand Wordmark / Official Logo */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          aria-label={`${settings.business_name} - ${t('nav.home')}`}
          className="text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--brand-primary)] rounded min-w-0 max-w-[58vw] sm:max-w-none shrink"
        >
          <BrandMark
            businessName={settings.business_name}
            logoUrl={settings.logo_url}
            inverted={theme === 'dark'}
            heightClass="h-8 sm:h-9"
          />
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav aria-label="Navigasi Utama" className="hidden xl:flex items-center gap-5">
          {NAV_ITEMS.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                aria-current={active ? 'page' : undefined}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  active
                    ? 'text-[var(--brand-primary)] dark:text-emerald-400 border-[var(--brand-accent)] font-semibold'
                    : 'text-neutral-700 dark:text-neutral-300 border-transparent hover:text-[var(--brand-primary)] dark:hover:text-white hover:border-neutral-300 dark:hover:border-neutral-600'
                }`}
              >
                {t(item.key)}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme + Language + Admin + Primary Booking Action */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Language Toggle (ID / EN) */}
          <button
            type="button"
            data-testid="lang-toggle-btn"
            onClick={() => setLocale(locale === 'id' ? 'en' : 'id')}
            aria-label={t('nav.toggleLang')}
            title={locale === 'id' ? 'Switch to English' : 'Ganti ke Bahasa Indonesia'}
            className="inline-flex items-center justify-center gap-1 h-9 px-2 sm:px-2.5 rounded-lg border border-neutral-200 dark:border-[#2C3A34] text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-[#1A2420] transition-colors whitespace-nowrap shrink-0"
          >
            <Globe className="w-3.5 h-3.5 text-[var(--brand-primary)] dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span>{locale.toUpperCase()}</span>
          </button>

          {/* Dark / Light Theme Toggle */}
          <button
            type="button"
            data-testid="theme-toggle-btn"
            onClick={onToggleTheme}
            aria-label={t('nav.toggleTheme')}
            title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-neutral-200 dark:border-[#2C3A34] text-neutral-700 dark:text-amber-300 hover:bg-neutral-100 dark:hover:bg-[#1A2420] transition-colors shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          {/* Admin Login Trigger */}
          <button
            type="button"
            data-testid="nav-admin-btn"
            onClick={() => handleNav('admin')}
            aria-label={t('footer.adminPortal')}
            title={t('footer.adminPortal')}
            className="hidden md:inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-neutral-200 dark:border-[#2C3A34] text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-[#1A2420] transition-colors whitespace-nowrap shrink-0"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('nav.admin')}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('booking')}
            className="hidden sm:inline-flex items-center justify-center h-9 px-4 text-sm font-semibold text-white rounded-lg transition-transform active:scale-[0.98] whitespace-nowrap shrink-0 hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-accent)]"
            style={{ backgroundColor: 'var(--brand-accent)' }}
          >
            {t('nav.bookNow')}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            className="xl:hidden inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg border border-neutral-200 dark:border-[#2C3A34] text-[#141917] dark:text-[#F2F5F3] hover:bg-neutral-100 dark:hover:bg-[#1A2420] transition-colors shrink-0"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Navigasi Mobile"
          className="xl:hidden bg-[#FAF9F6] dark:bg-[#121916] border-t border-neutral-200 dark:border-[#24302B] px-3.5 sm:px-6 py-4 shadow-lg"
        >
          <div className="grid grid-cols-2 gap-2">
            {NAV_ITEMS.map((item) => {
              const active = currentRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleNav(item.route)}
                  className={`min-h-[44px] flex items-center text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[var(--brand-primary)] text-white font-semibold'
                      : 'text-neutral-800 dark:text-neutral-200 bg-white/60 dark:bg-[#18211D] border border-neutral-200/70 dark:border-[#24302B] hover:bg-[#EFE9DF] dark:hover:bg-[#1E2824]'
                  }`}
                >
                  <span className="truncate">{t(item.key)}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-3 pt-3 border-t border-neutral-200 dark:border-[#24302B] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleNav('booking')}
              className="w-full min-h-[44px] py-2.5 px-4 text-sm font-semibold text-white rounded-lg text-center"
              style={{ backgroundColor: 'var(--brand-accent)' }}
            >
              {t('nav.bookNow')}
            </button>
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className="w-full min-h-[44px] py-2.5 px-4 text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] border border-neutral-300 dark:border-[#2F3E38] rounded-lg inline-flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('footer.adminPortal')}</span>
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
