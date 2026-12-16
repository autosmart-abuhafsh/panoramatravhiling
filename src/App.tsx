import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  Locale,
  PackageItem,
  PublicBootstrapData,
  ServiceType,
  ThemeMode,
} from './shared/types';
import { I18nContext, TRANSLATIONS } from './shared/i18n';
import { api, type AdminAuthStatus, type AdminUser } from './utils/api';
import { Navbar, type PublicRoute } from './components/public/Navbar';
import { Footer } from './components/public/Footer';
import { HomePage } from './components/public/HomePage';
import {
  AboutPage,
  AdventurePage,
  ContactPage,
  CulinaryPage,
  GalleryPage,
  PackageDetailModal,
  PackagesPage,
  RentalPage,
} from './components/public/CatalogPages';
import { BookingPage } from './components/public/BookingPage';
import { FloatingWhatsApp } from './components/public/FloatingWhatsApp';
import { AdminAuthGate } from './components/admin/AdminAuthGate';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { ToastContainer, type ToastMessage } from './components/ui/Toast';
import { SplashLoader } from './components/ui/SplashLoader';
import { ScrollAliveMist } from './components/ui/LivingAtmosphere';

function normalizeRouteToken(raw: string): PublicRoute {
  const clean = raw.replace(/^#/, '').replace(/\/+$/, '') || '/';
  const lastSegment = clean.startsWith('/') ? clean : `/${clean}`;
  switch (lastSegment) {
    case '/tentang-kami':
      return 'tentang-kami';
    case '/paket-wisata':
      return 'paket-wisata';
    case '/rental':
      return 'rental';
    case '/adventure':
      return 'adventure';
    case '/kuliner':
      return 'kuliner';
    case '/galeri':
      return 'galeri';
    case '/kontak':
      return 'kontak';
    case '/booking':
      return 'booking';
    case '/admin':
      return 'admin';
    default:
      return 'home';
  }
}

function getCurrentRouteFromLocation(): PublicRoute {
  if (window.location.hash && window.location.hash.startsWith('#/')) {
    return normalizeRouteToken(window.location.hash.slice(1));
  }
  return normalizeRouteToken(window.location.pathname);
}

function routeToPath(route: PublicRoute): string {
  return route === 'home' ? '/' : `/${route}`;
}

function isGitHubPagesHost(): boolean {
  return window.location.hostname.endsWith('.github.io');
}

function shouldShowSplashInitially(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' || params.get('skipIntro') === '1') return false;
    if (getCurrentRouteFromLocation() === 'admin') return false;
    if (sessionStorage.getItem('panoramatrip_splash_seen') === '1') return false;
  } catch {
    // ignore storage errors
  }
  return true;
}

export default function App() {
  const [route, setRoute] = useState<PublicRoute>(() => getCurrentRouteFromLocation());
  const [publicData, setPublicData] = useState<PublicBootstrapData | null>(null);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [publicError, setPublicError] = useState('');

  // 3.6s Splash Loader on entry
  const [showSplash, setShowSplash] = useState<boolean>(() => shouldShowSplashInitially());

  // Theme Mode (Light / Dark)
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('panoramatrip_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage errors
    }
    return 'light';
  });

  // Language (Indonesian / English)
  const [locale, setLocaleState] = useState<Locale>(() => {
    try {
      const saved = localStorage.getItem('panoramatrip_lang');
      if (saved === 'en' || saved === 'id') return saved;
    } catch {
      // ignore storage errors
    }
    return 'id';
  });

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem('panoramatrip_lang', next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('panoramatrip_theme', next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.setAttribute('lang', locale);
  }, [theme, locale]);

  const i18nValue = useMemo(
    () => ({
      locale,
      setLocale,
      t: (key: string) => TRANSLATIONS[locale][key] ?? TRANSLATIONS.id[key] ?? key,
    }),
    [locale, setLocale],
  );

  // Detail & Booking pre-selection state
  const [detailPkg, setDetailPkg] = useState<PackageItem | null>(null);
  const [bookingPreset, setBookingPreset] = useState<{
    kategori: ServiceType;
    productId?: string;
  }>({ kategori: 'Paket Wisata' });

  // Admin auth strictly in React memory (never localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [adminAuthStatus, setAdminAuthStatus] = useState<AdminAuthStatus | null>(null);

  // Toast notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const notify = useCallback((type: ToastMessage['type'], message: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const fetchPublicData = useCallback(async () => {
    try {
      const data = await api.getPublicBootstrap();
      setPublicData(data);
      setPublicError('');
      if (data.settings?.gas_webapp_url) {
        try {
          localStorage.setItem('panoramatrip_gas_url', data.settings.gas_webapp_url);
        } catch {
          // ignore
        }
      }
    } catch (err) {
      setPublicError(err instanceof Error ? err.message : 'Gagal memuat data website.');
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  useEffect(() => {
    fetchPublicData();
  }, [fetchPublicData]);

  // Apply dynamic brand colors from database settings to CSS variables
  useEffect(() => {
    if (!publicData?.settings) return;
    const root = document.documentElement;
    if (publicData.settings.brand_primary_color) {
      root.style.setProperty('--brand-primary', publicData.settings.brand_primary_color);
    }
    if (publicData.settings.brand_accent_color) {
      root.style.setProperty('--brand-accent', publicData.settings.brand_accent_color);
    }
    document.title = `${publicData.settings.business_name} | Paket Wisata Bromo, Sewa Jeep & Adventure`;
  }, [publicData?.settings]);

  // Sync browser back/forward & hashchange (supports Vercel & GitHub Pages)
  useEffect(() => {
    const syncRoute = () => setRoute(getCurrentRouteFromLocation());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  // Load admin auth status whenever entering /admin
  useEffect(() => {
    if (route !== 'admin') return;
    api
      .getAdminAuthStatus(adminToken)
      .then((status) => {
        setAdminAuthStatus(status);
        if (status.authenticated && status.admin) {
          setAdminUser(status.admin);
        }
      })
      .catch(() => {
        notify('error', 'Gagal memeriksa status autentikasi admin.');
      });
  }, [route, adminToken, notify]);

  const navigate = useCallback((next: PublicRoute) => {
    setRoute(next);
    const targetPath = routeToPath(next);
    if (isGitHubPagesHost()) {
      window.location.hash = `#${targetPath}`;
    } else if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleStartBooking = useCallback(
    (kategori: ServiceType, productId?: string) => {
      setBookingPreset({ kategori, productId });
      navigate('booking');
    },
    [navigate],
  );

  const handleAdminLogout = useCallback(async () => {
    if (adminToken) {
      try {
        await api.logoutAdmin(adminToken);
      } catch {
        // Ignore logout network error
      }
    }
    setAdminToken(null);
    setAdminUser(null);
    notify('info', 'Anda telah keluar dari Dashboard Admin.');
  }, [adminToken, notify]);

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
    try {
      sessionStorage.setItem('panoramatrip_splash_seen', '1');
    } catch {
      // ignore
    }
  }, []);

  const splashElement = showSplash ? (
    <SplashLoader
      businessName={publicData?.settings?.business_name || 'Panorama Trip'}
      tagline={publicData?.settings?.tagline || 'Explore Nature. Enjoy The Journey.'}
      logoUrl={publicData?.settings?.logo_url}
      durationMs={4800}
      onFinish={handleSplashFinish}
    />
  ) : null;

  // Loading Skeleton
  if (loadingPublic) {
    return (
      <I18nContext.Provider value={i18nValue}>
        {splashElement}
        <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1210]">
          <div className="h-[72px] border-b border-neutral-200 dark:border-[#24302B] bg-white dark:bg-[#121916] px-6 flex items-center justify-between">
            <div className="h-6 w-52 bg-neutral-200 dark:bg-[#1E2824] rounded animate-pulse" />
            <div className="h-9 w-36 bg-neutral-200 dark:bg-[#1E2824] rounded-lg animate-pulse" />
          </div>
          <div className="max-w-7xl mx-auto px-6 py-20 space-y-6">
            <div className="h-12 w-3/4 bg-neutral-200 dark:bg-[#1E2824] rounded animate-pulse" />
            <div className="h-5 w-1/2 bg-neutral-200 dark:bg-[#1E2824] rounded animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-72 bg-neutral-200/80 dark:bg-[#151C19] rounded-xl animate-pulse" />
              ))}
            </div>
          </div>
        </div>
      </I18nContext.Provider>
    );
  }

  if (publicError || !publicData) {
    return (
      <I18nContext.Provider value={i18nValue}>
        {splashElement}
        <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1210] flex items-center justify-center p-6">
          <div className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-2xl p-8 max-w-md w-full text-center space-y-4">
            <h1 className="font-display text-xl font-bold text-[#141917] dark:text-[#F2F5F3]">
              Gagal Memuat Website
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-300">
              {publicError || 'Koneksi server tidak tersedia.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setLoadingPublic(true);
                fetchPublicData();
              }}
              className="px-5 py-2.5 text-sm font-semibold text-white rounded-lg"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              Muat Ulang
            </button>
          </div>
        </div>
      </I18nContext.Provider>
    );
  }

  // Dedicated Admin Route (protected by server-side session + MFA/PIN)
  if (route === 'admin') {
    if (adminToken && adminUser) {
      return (
        <I18nContext.Provider value={i18nValue}>
          <AdminDashboard
            token={adminToken}
            admin={adminUser}
            theme={theme}
            onToggleTheme={toggleTheme}
            onLogout={handleAdminLogout}
            onExitToPublic={() => navigate('home')}
            onPublicDataChanged={fetchPublicData}
            onNotify={notify}
          />
          <ToastContainer
            toasts={toasts}
            onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
          />
        </I18nContext.Provider>
      );
    }

    return (
      <I18nContext.Provider value={i18nValue}>
        {adminAuthStatus ? (
          <AdminAuthGate
            authStatus={adminAuthStatus}
            settings={publicData.settings}
            onAuthenticated={(tok, user) => {
              setAdminToken(tok);
              setAdminUser(user);
            }}
            onBackPublic={() => navigate('home')}
            onNotify={notify}
          />
        ) : (
          <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1210] flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-[var(--brand-primary)] dark:border-emerald-400 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
      </I18nContext.Provider>
    );
  }

  return (
    <I18nContext.Provider value={i18nValue}>
      {splashElement}
      <div className="relative min-h-screen flex flex-col bg-[#FAF9F6] dark:bg-[#0D1210] text-[#141917] dark:text-[#F2F5F3] transition-colors">
        {/* Scroll-alive drifting mist layer behind all public content */}
        <ScrollAliveMist />

        <Navbar
          currentRoute={route}
          settings={publicData.settings}
          theme={theme}
          onToggleTheme={toggleTheme}
          onNavigate={navigate}
        />

        <main className="flex-1">
          {route === 'home' && (
            <HomePage
              data={publicData}
              onNavigate={navigate}
              onOpenPackageDetail={setDetailPkg}
              onStartBooking={handleStartBooking}
            />
          )}

          {route === 'tentang-kami' && (
            <AboutPage
              settings={publicData.settings}
              gallery={publicData.gallery}
              onNavigate={navigate}
            />
          )}

          {route === 'paket-wisata' && (
            <PackagesPage
              packages={publicData.packages}
              onOpenDetail={setDetailPkg}
              onStartBooking={handleStartBooking}
            />
          )}

          {route === 'rental' && (
            <RentalPage rentals={publicData.rentals} onStartBooking={handleStartBooking} />
          )}

          {route === 'adventure' && (
            <AdventurePage
              adventures={publicData.adventures}
              onStartBooking={handleStartBooking}
            />
          )}

          {route === 'kuliner' && (
            <CulinaryPage
              culinaries={publicData.culinaries}
              settings={publicData.settings}
              onStartBooking={handleStartBooking}
            />
          )}

          {route === 'galeri' && <GalleryPage gallery={publicData.gallery} />}

          {route === 'kontak' && (
            <ContactPage settings={publicData.settings} onNavigate={navigate} />
          )}

          {route === 'booking' && (
            <BookingPage
              data={publicData}
              initialCategory={bookingPreset.kategori}
              initialProductId={bookingPreset.productId}
              onNotify={notify}
            />
          )}
        </main>

        <Footer settings={publicData.settings} onNavigate={navigate} />
        <FloatingWhatsApp settings={publicData.settings} />

        <PackageDetailModal
          pkg={detailPkg}
          onClose={() => setDetailPkg(null)}
          onBook={(pkg) => handleStartBooking('Paket Wisata', pkg.ID_Paket)}
        />

        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
      </div>
    </I18nContext.Provider>
  );
}
