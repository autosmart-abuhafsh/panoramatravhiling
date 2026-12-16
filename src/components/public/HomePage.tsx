import { useEffect, useRef } from 'react';
import { ArrowRight, Compass, Car, Bike, Mountain, Utensils, Gift, ChevronRight } from 'lucide-react';
import type {
  PackageItem,
  PublicBootstrapData,
  ServiceType,
} from '../../shared/types';
import { formatRupiah } from '../../shared/bookingLogic';
import { useI18n } from '../../shared/i18n';
import { ResilientImage } from '../ui/ResilientImage';
import { HeroLivingSmoke, ScrollReveal } from '../ui/LivingAtmosphere';
import type { PublicRoute } from './Navbar';

interface HomePageProps {
  data: PublicBootstrapData;
  onNavigate: (route: PublicRoute) => void;
  onOpenPackageDetail: (pkg: PackageItem) => void;
  onStartBooking: (kategori: ServiceType, productId?: string) => void;
}

const HIGHLIGHT_SERVICES: Array<{
  num: string;
  titleKey: string;
  descKey: string;
  route: PublicRoute;
  icon: typeof Compass;
}> = [
  { num: '01.', titleKey: 'svc.1.title', descKey: 'svc.1.desc', route: 'paket-wisata', icon: Compass },
  { num: '02.', titleKey: 'svc.2.title', descKey: 'svc.2.desc', route: 'rental', icon: Car },
  { num: '03.', titleKey: 'svc.3.title', descKey: 'svc.3.desc', route: 'rental', icon: Bike },
  { num: '04.', titleKey: 'svc.4.title', descKey: 'svc.4.desc', route: 'rental', icon: Mountain },
  { num: '05.', titleKey: 'svc.5.title', descKey: 'svc.5.desc', route: 'adventure', icon: Mountain },
  { num: '06.', titleKey: 'svc.6.title', descKey: 'svc.6.desc', route: 'kuliner', icon: Utensils },
];

const WHY_CHOOSE_US = [
  { num: '01.', titleKey: 'why.1.title', descKey: 'why.1.desc' },
  { num: '02.', titleKey: 'why.2.title', descKey: 'why.2.desc' },
  { num: '03.', titleKey: 'why.3.title', descKey: 'why.3.desc' },
  { num: '04.', titleKey: 'why.4.title', descKey: 'why.4.desc' },
  { num: '05.', titleKey: 'why.5.title', descKey: 'why.5.desc' },
];

export function HomePage({
  data,
  onNavigate,
  onOpenPackageDetail,
  onStartBooking,
}: HomePageProps) {
  const { locale, t } = useI18n();
  const { settings, packages, gallery, testimonials } = data;
  const featuredPackages = packages.filter((p) => p.Featured).slice(0, 3);
  const displayedPackages = featuredPackages.length > 0 ? featuredPackages : packages.slice(0, 3);
  const previewGallery = gallery.slice(0, 6);

  // Subtle GPU-composited scroll parallax for the hero backdrop
  const heroBgRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const el = heroBgRef.current;
        if (!el) return;
        const y = Math.min(window.scrollY || 0, 720);
        el.style.transform = `translate3d(0, ${(y * 0.16).toFixed(1)}px, 0) scale(${(1 + y * 0.00012).toFixed(4)})`;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="relative z-10">
      {/* 1. HERO SECTION WITH LIVING VOLCANIC SMOKE & PARALLAX */}
      <section className="relative overflow-hidden bg-[#141917] text-white">
        <div
          ref={heroBgRef}
          className="absolute inset-0 will-change-transform"
          style={{ transform: 'translate3d(0,0,0) scale(1)' }}
        >
          <ResilientImage
            src={settings.hero_image_url}
            alt="Panorama Matahari Terbit Gunung Bromo dan Kaldera Tengger"
            aspectClass="h-full w-full"
            className="h-full w-full object-cover object-center"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F1713]/92 via-[#0F1713]/65 to-[#0F1713]/28" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F1713]/85 via-transparent to-transparent" />
        </div>

        {/* Living volcanic crater smoke & rolling valley mist */}
        <HeroLivingSmoke />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-20 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-medium text-[#EFE9DF] tracking-wide mb-3 sm:mb-4 break-words">
              {settings.business_name} · {settings.tagline}
            </p>
            <h1
              className="font-display font-extrabold text-white tracking-tight leading-[1.16] [text-wrap:balance]"
              style={{ fontSize: 'clamp(1.65rem, 4.2vw, 3.6rem)' }}
            >
              {locale === 'en' && settings.hero_headline.startsWith('Jelajahi')
                ? 'Explore Natural Beauty, Create Unforgettable Mountain Journeys.'
                : settings.hero_headline}
            </h1>
            <p className="mt-4 sm:mt-6 text-sm sm:text-lg text-[#FAF9F6]/90 leading-relaxed max-w-xl">
              {locale === 'en' &&
              (settings.hero_description.startsWith('Layanan') ||
                settings.hero_description.startsWith('Nikmati'))
                ? 'Experience Mount Bromo sunrise tours, 4x4 Jeep rentals, trail bikes, guided hiking, and local highland culinary journeys with transparent online booking.'
                : settings.hero_description}
            </p>

            <div className="mt-7 sm:mt-9 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => onNavigate('paket-wisata')}
                className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3.5 text-sm sm:text-base font-semibold text-white rounded-lg transition-transform active:scale-[0.98] whitespace-nowrap"
                style={{ backgroundColor: 'var(--brand-accent)' }}
              >
                {t('hero.viewPackages')}
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onStartBooking('Paket Wisata')}
                className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3.5 text-sm sm:text-base font-semibold text-white border border-white/40 bg-white/10 hover:bg-white/20 backdrop-blur-xs rounded-lg transition-colors whitespace-nowrap"
              >
                {t('hero.bookNow')}
              </button>
            </div>
          </div>

          {/* Full-width bottom strip of key capabilities */}
          <div className="mt-10 sm:mt-14 pt-6 sm:pt-8 border-t border-white/15 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 text-sm">
            <div className="p-3 sm:p-0 rounded-xl sm:rounded-none bg-white/[0.06] sm:bg-transparent border border-white/10 sm:border-0 min-w-0">
              <p className="font-mono text-[11px] sm:text-xs text-[#EFE9DF]/75 truncate">{t('hero.statPackages')}</p>
              <p className="mt-1 font-display text-sm sm:text-lg font-bold text-white tabular-nums break-words">
                {packages.length} {t('hero.statPackagesVal')}
              </p>
            </div>
            <div className="p-3 sm:p-0 rounded-xl sm:rounded-none bg-white/[0.06] sm:bg-transparent border border-white/10 sm:border-0 min-w-0">
              <p className="font-mono text-[11px] sm:text-xs text-[#EFE9DF]/75 truncate">{t('hero.statFleet')}</p>
              <p className="mt-1 font-display text-sm sm:text-lg font-bold text-white tabular-nums break-words">
                {data.rentals.reduce((s, r) => s + r.Jumlah_Unit, 0)} {t('hero.statFleetVal')}
              </p>
            </div>
            <div className="p-3 sm:p-0 rounded-xl sm:rounded-none bg-white/[0.06] sm:bg-transparent border border-white/10 sm:border-0 min-w-0">
              <p className="font-mono text-[11px] sm:text-xs text-[#EFE9DF]/75 truncate">{t('hero.statRoutes')}</p>
              <p className="mt-1 font-display text-sm sm:text-lg font-bold text-white tabular-nums break-words">
                {data.adventures.length + data.culinaries.length} {t('hero.statRoutesVal')}
              </p>
            </div>
            <div className="p-3 sm:p-0 rounded-xl sm:rounded-none bg-white/[0.06] sm:bg-transparent border border-white/10 sm:border-0 min-w-0">
              <p className="font-mono text-[11px] sm:text-xs text-[#EFE9DF]/75 truncate">{t('hero.statBooking')}</p>
              <p className="mt-1 font-display text-sm sm:text-lg font-bold text-white break-words">
                {t('hero.statBookingVal')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. HIGHLIGHT LAYANAN */}
      <section className="py-12 sm:py-20 lg:py-24 bg-[#FAF9F6]/90 dark:bg-[#0D1210]/90 border-b border-neutral-200/80 dark:border-[#24302B] transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="max-w-2xl">
            <p className="text-xs sm:text-sm font-semibold text-[var(--brand-accent)]">{t('home.servicesKicker')}</p>
            <h2 className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-4xl font-bold text-[#141917] dark:text-[#F2F5F3] tracking-tight [text-wrap:balance]">
              {t('home.servicesTitle')}
            </h2>
            <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {t('home.servicesDesc')}
            </p>
          </ScrollReveal>

          <div className="mt-8 sm:mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {HIGHLIGHT_SERVICES.map((svc, idx) => {
              const Icon = svc.icon;
              return (
                <ScrollReveal key={svc.num} delayMs={idx * 55}>
                  <button
                    type="button"
                    onClick={() => onNavigate(svc.route)}
                    className="w-full h-full group text-left bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl p-5 sm:p-6 hover:border-[var(--brand-primary)] dark:hover:border-emerald-500/70 transition-all hover:-translate-y-0.5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-medium text-neutral-500 dark:text-neutral-400">
                          {svc.num}
                        </span>
                        <Icon
                          className="w-5 h-5 text-[var(--brand-primary)] dark:text-emerald-400 opacity-80 group-hover:opacity-100 transition-opacity"
                          aria-hidden="true"
                        />
                      </div>
                      <h3 className="mt-3 sm:mt-4 font-display text-lg sm:text-xl font-bold text-[#141917] dark:text-[#F2F5F3] group-hover:text-[var(--brand-primary)] dark:group-hover:text-emerald-400 transition-colors">
                        {t(svc.titleKey)}
                      </h3>
                      <p className="mt-1.5 sm:mt-2 text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                        {t(svc.descKey)}
                      </p>
                    </div>
                    <div className="mt-5 sm:mt-6 pt-3.5 sm:pt-4 border-t border-neutral-100 dark:border-[#222D28] flex items-center justify-between text-sm font-semibold text-[var(--brand-primary)] dark:text-emerald-400">
                      <span>{t('home.exploreService')}</span>
                      <ChevronRight
                        className="w-4 h-4 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. FEATURED PACKAGES */}
      <section className="py-12 sm:py-20 lg:py-24 bg-[#EFE9DF]/45 dark:bg-[#121916]/90 border-b border-neutral-200/80 dark:border-[#24302B] transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
            <div className="max-w-2xl">
              <p className="text-xs sm:text-sm font-semibold text-[var(--brand-accent)]">{t('home.featuredKicker')}</p>
              <h2 className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-4xl font-bold text-[#141917] dark:text-[#F2F5F3] tracking-tight">
                {t('home.featuredTitle')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('paket-wisata')}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand-primary)] dark:text-emerald-400 hover:underline underline-offset-4 whitespace-nowrap"
            >
              {t('home.viewAllPackages')} ({packages.length})
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </ScrollReveal>

          <div className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7">
            {displayedPackages.map((pkg, idx) => (
              <ScrollReveal key={pkg.ID_Paket} delayMs={idx * 70}>
                <article className="h-full bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl overflow-hidden flex flex-col group transition-transform hover:-translate-y-0.5">
                  <div className="overflow-hidden">
                    <ResilientImage
                      src={pkg.Image_URL}
                      alt={pkg.Nama_Paket}
                      aspectClass="aspect-[4/3]"
                      className="transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-5 sm:p-6 flex-1 flex flex-col">
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-medium text-[var(--brand-primary)] dark:text-emerald-400">
                        {pkg.Kategori}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{pkg.Durasi}</span>
                      <span aria-hidden="true">·</span>
                      <span>{pkg.Kapasitas}</span>
                    </div>
                    <h3 className="mt-2 font-display text-lg sm:text-xl font-bold text-[#141917] dark:text-[#F2F5F3] leading-snug break-words">
                      {pkg.Nama_Paket}
                    </h3>
                    <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300 line-clamp-3 leading-relaxed">
                      {pkg.Deskripsi}
                    </p>
                    {pkg.Bonus && (
                      <p className="mt-3 text-xs text-neutral-700 dark:text-neutral-300 flex items-start gap-1.5">
                        <Gift className="w-3.5 h-3.5 text-[var(--brand-accent)] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{pkg.Bonus}</span>
                      </p>
                    )}

                    <div className="mt-auto pt-4 sm:pt-5 mt-4 sm:mt-5 border-t border-neutral-100 dark:border-[#222D28] flex flex-col sm:flex-row sm:items-end justify-between gap-3.5">
                      <div className="min-w-0">
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">
                          {t('home.startingFrom')}
                        </p>
                        <p className="font-mono text-lg font-bold text-[var(--brand-primary)] dark:text-emerald-400 tabular-nums">
                          {formatRupiah(pkg.Harga)}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={() => onOpenPackageDetail(pkg)}
                          className="px-3 py-2.5 sm:py-2 text-xs font-semibold text-[#141917] dark:text-[#F2F5F3] border border-neutral-300 dark:border-[#32433B] hover:border-neutral-500 dark:hover:border-emerald-400 rounded-lg transition-colors text-center whitespace-nowrap"
                        >
                          {t('home.viewDetail')}
                        </button>
                        <button
                          type="button"
                          onClick={() => onStartBooking('Paket Wisata', pkg.ID_Paket)}
                          className="px-3 py-2.5 sm:py-2 text-xs font-semibold text-white rounded-lg transition-opacity hover:opacity-90 text-center whitespace-nowrap"
                          style={{ backgroundColor: 'var(--brand-primary)' }}
                        >
                          {t('home.book')}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. WHY CHOOSE US + DESTINATION SHOWCASE */}
      <section className="py-12 sm:py-20 lg:py-24 bg-[#FAF9F6]/90 dark:bg-[#0D1210]/90 border-b border-neutral-200/80 dark:border-[#24302B] transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-12 items-stretch">
          <ScrollReveal className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <p className="text-xs sm:text-sm font-semibold text-[var(--brand-accent)]">{t('home.whyKicker')}</p>
              <h2 className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-4xl font-bold text-[#141917] dark:text-[#F2F5F3] tracking-tight [text-wrap:balance]">
                {t('home.whyTitle')}
              </h2>
              <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {t('home.whyDesc')}
              </p>
            </div>

            <div className="mt-6 sm:mt-8 divide-y divide-neutral-200 dark:divide-[#24302B] border-t border-b border-neutral-200 dark:border-[#24302B]">
              {WHY_CHOOSE_US.map((item) => (
                <div key={item.num} className="py-3.5 sm:py-4 flex items-start gap-3 sm:gap-4">
                  <span className="font-mono text-xs font-semibold text-[var(--brand-accent)] pt-0.5 shrink-0">
                    {item.num}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-sm sm:text-base font-bold text-[#141917] dark:text-[#F2F5F3]">
                      {t(item.titleKey)}
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                      {t(item.descKey)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </ScrollReveal>

          {/* Destination Showcase Bento */}
          <ScrollReveal delayMs={100} className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 relative rounded-xl overflow-hidden border border-neutral-200 dark:border-[#26322D] min-h-[220px] sm:min-h-[260px]">
              <ResilientImage
                src={data.rentals[0]?.Image_URL || settings.hero_image_url}
                alt="Destinasi Kaldera Bromo & Jeep 4x4 Adventure"
                aspectClass="aspect-[16/10] sm:aspect-[16/9] h-full"
                className="h-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#141917]/90 via-[#141917]/30 to-transparent flex flex-col justify-end p-4 sm:p-6 text-white">
                <p className="text-xs text-[#EFE9DF]/85">
                  {locale === 'en' ? 'Iconic Destination · East Java' : 'Destinasi Ikonik · Jawa Timur'}
                </p>
                <h3 className="font-display text-lg sm:text-xl font-bold mt-1 leading-snug">
                  {locale === 'en'
                    ? 'Mount Bromo Caldera & Sea of Sand'
                    : 'Kaldera Gunung Bromo & Lautan Pasir'}
                </h3>
                <p className="text-xs sm:text-sm text-neutral-200 mt-1 max-w-md leading-relaxed">
                  {locale === 'en'
                    ? 'Witness golden sunrise above the sea of clouds and ride across volcanic sand plains in a 4x4 Jeep.'
                    : 'Saksikan matahari terbit di atas lautan awan lalu lintasi lautan pasir bersama armada Jeep 4x4.'}
                </p>
              </div>
            </div>

            <div className="relative rounded-xl overflow-hidden border border-neutral-200 dark:border-[#26322D]">
              <ResilientImage
                src={data.adventures[0]?.Image_URL}
                alt="Jalur Hiking Hutan Pinus Pegunungan"
                aspectClass="aspect-[16/10] sm:aspect-[4/3] h-full"
                className="h-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#141917]/88 via-[#141917]/15 to-transparent flex flex-col justify-end p-4 text-white">
                <p className="text-xs text-[#EFE9DF]/85">Adventure</p>
                <h4 className="font-display text-base font-bold">Hiking & Trail</h4>
              </div>
            </div>

            <div className="relative rounded-xl overflow-hidden border border-neutral-200 dark:border-[#26322D]">
              <ResilientImage
                src={data.culinaries[0]?.Image_URL}
                alt="Wisata Kuliner Pegunungan Jawa Timur"
                aspectClass="aspect-[16/10] sm:aspect-[4/3] h-full"
                className="h-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#141917]/88 via-[#141917]/15 to-transparent flex flex-col justify-end p-4 text-white">
                <p className="text-xs text-[#EFE9DF]/85">Culinary Trip</p>
                <h4 className="font-display text-base font-bold">
                  {locale === 'en' ? 'Local Highland Cuisine' : 'Kuliner Khas Daerah'}
                </h4>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 5. GALLERY PREVIEW */}
      <section className="py-12 sm:py-20 lg:py-24 bg-[#FAF9F6]/90 dark:bg-[#0D1210]/90 border-b border-neutral-200/80 dark:border-[#24302B] transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
            <div>
              <p className="text-xs sm:text-sm font-semibold text-[var(--brand-accent)]">{t('home.galleryKicker')}</p>
              <h2 className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-4xl font-bold text-[#141917] dark:text-[#F2F5F3] tracking-tight">
                {t('home.galleryTitle')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('galeri')}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand-primary)] dark:text-emerald-400 hover:underline underline-offset-4 whitespace-nowrap"
            >
              {t('home.openGallery')}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </ScrollReveal>

          <div className="mt-8 sm:mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {previewGallery.map((photo, idx) => (
              <ScrollReveal key={photo.ID_Gallery} delayMs={idx * 45}>
                <button
                  type="button"
                  onClick={() => onNavigate('galeri')}
                  className="w-full h-full group text-left bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl overflow-hidden hover:border-neutral-400 dark:hover:border-emerald-500/70 transition-colors"
                >
                  <div className="overflow-hidden">
                    <ResilientImage
                      src={photo.Image_URL}
                      alt={photo.Judul}
                      aspectClass="aspect-[4/3]"
                      className="transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">{photo.Kategori}</p>
                    <h3 className="mt-1 font-display text-base font-bold text-[#141917] dark:text-[#F2F5F3]">
                      {photo.Judul}
                    </h3>
                  </div>
                </button>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 6. TESTIMONIALS */}
      <section className="py-12 sm:py-20 lg:py-24 bg-[#EFE9DF]/45 dark:bg-[#121916]/90 border-b border-neutral-200/80 dark:border-[#24302B] transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="max-w-2xl">
            <p className="text-xs sm:text-sm font-semibold text-[var(--brand-accent)]">{t('home.testiKicker')}</p>
            <h2 className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-4xl font-bold text-[#141917] dark:text-[#F2F5F3] tracking-tight">
              {t('home.testiTitle')} {settings.business_name}
            </h2>
          </ScrollReveal>

          {testimonials.length > 0 ? (
            <div className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
              {testimonials.slice(0, 6).map((rev, idx) => (
                <ScrollReveal key={rev.ID_Testimoni} delayMs={idx * 50}>
                  <blockquote className="h-full bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl p-5 sm:p-6 flex flex-col justify-between">
                    <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                      “{rev.Ulasan}”
                    </p>
                    <footer className="mt-5 sm:mt-6 pt-4 border-t border-neutral-100 dark:border-[#222D28]">
                      <p className="font-display text-sm font-bold text-[#141917] dark:text-[#F2F5F3]">
                        {rev.Nama}
                      </p>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                        {rev.Asal} · {rev.Layanan}
                      </p>
                    </footer>
                  </blockquote>
                </ScrollReveal>
              ))}
            </div>
          ) : (
            <ScrollReveal className="mt-6 sm:mt-8 bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl p-5 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
              <div className="max-w-2xl">
                <h3 className="font-display text-base sm:text-lg font-bold text-[#141917] dark:text-[#F2F5F3]">
                  {t('home.testiEmptyTitle')}
                </h3>
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {t('home.testiEmptyDesc')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('kontak')}
                className="w-full sm:w-auto px-5 py-2.5 text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] border border-neutral-300 dark:border-[#32433B] hover:border-neutral-500 rounded-lg text-center whitespace-nowrap"
              >
                {t('home.contactUs')}
              </button>
            </ScrollReveal>
          )}
        </div>
      </section>

      {/* 7. FINAL BOOKING CTA */}
      <section
        className="relative overflow-hidden py-12 sm:py-20 bg-[#163A2B] text-white"
        style={{ backgroundColor: 'var(--brand-primary)' }}
      >
        <div
          className="pointer-events-none absolute -right-24 -top-24 w-96 h-96 rounded-full blur-3xl animate-ambient-slow opacity-30"
          style={{ background: 'radial-gradient(circle, rgba(217,107,39,0.55) 0%, transparent 70%)' }}
          aria-hidden="true"
        />
        <ScrollReveal className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 sm:gap-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight [text-wrap:balance]">
              {t('home.ctaTitle')}
            </h2>
            <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-white/85 leading-relaxed">
              {t('home.ctaDesc')}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto shrink-0">
            <button
              type="button"
              onClick={() => onStartBooking('Paket Wisata')}
              className="px-6 py-3.5 text-sm sm:text-base font-semibold text-white rounded-lg text-center whitespace-nowrap hover:opacity-95 transition-opacity"
              style={{ backgroundColor: 'var(--brand-accent)' }}
            >
              {t('hero.bookNow')}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('kontak')}
              className="px-6 py-3.5 text-sm sm:text-base font-semibold text-white border border-white/35 hover:bg-white/10 rounded-lg text-center whitespace-nowrap transition-colors"
            >
              {t('home.consultSchedule')}
            </button>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}
