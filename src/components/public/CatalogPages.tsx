import { useState } from 'react';
import {
  Check,
  X,
  Gift,
  MapPin,
  Clock,
  Users,
  Phone,
  Mail,
  ExternalLink,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type {
  AdventureItem,
  CulinaryItem,
  GalleryCategory,
  GalleryItem,
  PackageCategory,
  PackageItem,
  RentalCategory,
  RentalItem,
  ServiceType,
  WebsiteSettings,
} from '../../shared/types';
import { formatRupiah, isPlaceholderWhatsApp, normalizeWhatsAppNumber } from '../../shared/bookingLogic';
import { useI18n } from '../../shared/i18n';
import { ResilientImage } from '../ui/ResilientImage';
import { ScrollReveal } from '../ui/LivingAtmosphere';
import type { PublicRoute } from './Navbar';

/* ==================== PACKAGE DETAIL MODAL ==================== */

interface PackageDetailModalProps {
  pkg: PackageItem | null;
  onClose: () => void;
  onBook: (pkg: PackageItem) => void;
}

export function PackageDetailModal({ pkg, onClose, onBook }: PackageDetailModalProps) {
  const { locale, t } = useI18n();
  if (!pkg) return null;

  const includeList = pkg.Include.split('|').map((s) => s.trim()).filter(Boolean);
  const excludeList = pkg.Exclude.split('|').map((s) => s.trim()).filter(Boolean);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pkg-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141917]/75 backdrop-blur-xs p-3 sm:p-4"
    >
      <div className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="relative">
          <ResilientImage src={pkg.Image_URL} alt={pkg.Nama_Paket} aspectClass="aspect-[16/9]" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail paket"
            className="absolute top-3 right-3 sm:top-4 sm:right-4 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#141917]/80 text-white hover:bg-[#141917] flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-8 space-y-5 sm:space-y-6">
          <div>
            <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {pkg.Kategori} · {pkg.Durasi} · {pkg.Kapasitas}
            </p>
            <h2
              id="pkg-detail-title"
              className="mt-1.5 sm:mt-2 font-display text-xl sm:text-3xl font-bold text-[#141917] dark:text-[#F2F5F3] break-words"
            >
              {pkg.Nama_Paket}
            </h2>
            <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {pkg.Deskripsi}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-neutral-200 dark:border-[#26322D] text-sm">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                {locale === 'en' ? 'Destinations' : 'Destinasi'}
              </p>
              <p className="mt-1 text-[#141917] dark:text-[#F2F5F3] break-words">{pkg.Destinasi}</p>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                {locale === 'en' ? 'Key Facilities' : 'Fasilitas Utama'}
              </p>
              <p className="mt-1 text-[#141917] dark:text-[#F2F5F3] break-words">{pkg.Fasilitas}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6 text-sm">
            <div>
              <h3 className="font-display font-bold text-[#141917] dark:text-[#F2F5F3]">
                {locale === 'en' ? 'Included' : 'Termasuk (Include)'}
              </h3>
              <ul className="mt-2.5 space-y-2 text-neutral-700 dark:text-neutral-300">
                {includeList.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check
                      className="w-4 h-4 text-[var(--brand-primary)] dark:text-emerald-400 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 break-words">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-display font-bold text-[#141917] dark:text-[#F2F5F3]">
                {locale === 'en' ? 'Excluded' : 'Tidak Termasuk (Exclude)'}
              </h3>
              <ul className="mt-2.5 space-y-2 text-neutral-600 dark:text-neutral-400">
                {excludeList.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <X className="w-4 h-4 text-neutral-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="min-w-0 break-words">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {pkg.Bonus && (
            <div className="p-4 rounded-xl bg-[#EFE9DF]/70 dark:bg-[#1A2420] border border-neutral-200 dark:border-[#26322D] flex items-start gap-3">
              <Gift className="w-5 h-5 text-[var(--brand-accent)] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-sm min-w-0">
                <p className="font-semibold text-[#141917] dark:text-[#F2F5F3]">
                  {locale === 'en' ? 'Complimentary Souvenir' : 'Bonus Cendera Mata'}
                </p>
                <p className="text-neutral-700 dark:text-neutral-300 mt-0.5 break-words">{pkg.Bonus}</p>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-neutral-200 dark:border-[#26322D] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {locale === 'en' ? 'Official Package Rate' : 'Harga dari Database (Dapat Dikonfirmasi Admin)'}
              </p>
              <p className="font-mono text-xl sm:text-2xl font-bold text-[var(--brand-primary)] dark:text-emerald-400 tabular-nums">
                {formatRupiah(pkg.Harga)}
              </p>
            </div>
            <div className="grid grid-cols-2 sm:flex items-center gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-3 text-sm font-semibold text-neutral-700 dark:text-neutral-200 border border-neutral-300 dark:border-[#32433B] rounded-lg hover:bg-neutral-50 dark:hover:bg-[#1E2824] text-center"
              >
                {locale === 'en' ? 'Close' : 'Tutup'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBook(pkg);
                }}
                className="px-5 py-3 text-sm font-semibold text-white rounded-lg hover:opacity-95 text-center whitespace-nowrap"
                style={{ backgroundColor: 'var(--brand-accent)' }}
              >
                {t('nav.bookNow')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== PAKET WISATA PAGE ==================== */

const PACKAGE_CATEGORIES: Array<'Semua' | PackageCategory> = [
  'Semua',
  'Paket Wisata Bromo',
  'Paket Wisata Alam',
  'Paket Wisata Keluarga',
  'Paket Wisata Rombongan',
  'Paket Wisata Custom',
];

export function PackagesPage({
  packages,
  onOpenDetail,
  onStartBooking,
}: {
  packages: PackageItem[];
  onOpenDetail: (pkg: PackageItem) => void;
  onStartBooking: (kategori: ServiceType, id: string) => void;
}) {
  const { locale, t } = useI18n();
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | PackageCategory>('Semua');

  const filtered =
    selectedCategory === 'Semua'
      ? packages
      : packages.filter((p) => p.Kategori === selectedCategory);

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <ScrollReveal className="max-w-2xl">
        <p className="text-xs sm:text-sm font-semibold text-[var(--brand-accent)]">
          {locale === 'en' ? 'Tour Package Catalog' : 'Katalog Paket Wisata'}
        </p>
        <h1 className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-4xl font-bold text-[#141917] dark:text-[#F2F5F3] tracking-tight [text-wrap:balance]">
          {locale === 'en'
            ? 'Nature & Mount Bromo Tour Packages'
            : 'Pilihan Paket Wisata Alam & Gunung Bromo'}
        </h1>
        <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
          {locale === 'en'
            ? 'All itineraries, facilities, and pricing load dynamically from our official catalog. Filter by category to find your ideal trip.'
            : 'Seluruh paket, fasilitas, dan tarif tampil dinamis dari database resmi kami. Pilih kategori untuk menemukan rencana perjalanan yang paling sesuai.'}
        </p>
      </ScrollReveal>

      {/* Category Filter Bar — sleek single-row scroll on mobile */}
      <div
        role="tablist"
        aria-label="Filter kategori paket wisata"
        className="mt-6 sm:mt-8 flex overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5 sm:gap-2 p-1.5 bg-[#EFE9DF]/70 dark:bg-[#151C19] rounded-xl border border-neutral-200 dark:border-[#26322D] w-full sm:w-fit max-w-full"
      >
        {PACKAGE_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                active
                  ? 'bg-white dark:bg-[#212E28] text-[#141917] dark:text-[#F2F5F3] shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-[#141917] dark:hover:text-white'
              }`}
            >
              {cat === 'Semua' && locale === 'en' ? 'All' : cat}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-8 sm:mt-10 bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl p-8 sm:p-10 text-center">
          <p className="font-display font-bold text-base sm:text-lg text-[#141917] dark:text-[#F2F5F3]">
            {locale === 'en' ? 'No packages in this category yet' : 'Belum ada paket pada kategori ini'}
          </p>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            {locale === 'en'
              ? 'Try another category or request a custom itinerary on the Booking page.'
              : 'Silakan pilih kategori lain atau konsultasikan paket custom melalui halaman Booking.'}
          </p>
        </div>
      ) : (
        <div className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7">
          {filtered.map((pkg, idx) => (
            <ScrollReveal key={pkg.ID_Paket} delayMs={idx * 45}>
              <article className="h-full bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl overflow-hidden flex flex-col">
                <ResilientImage src={pkg.Image_URL} alt={pkg.Nama_Paket} aspectClass="aspect-[4/3]" />
                <div className="p-5 sm:p-6 flex-1 flex flex-col">
                  <div className="text-xs text-neutral-500 dark:text-neutral-400 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-semibold text-[var(--brand-primary)] dark:text-emerald-400">
                      {pkg.Kategori}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{pkg.Durasi}</span>
                    <span aria-hidden="true">·</span>
                    <span>{pkg.Kapasitas}</span>
                  </div>
                  <h2 className="mt-2 font-display text-lg sm:text-xl font-bold text-[#141917] dark:text-[#F2F5F3] leading-snug break-words">
                    {pkg.Nama_Paket}
                  </h2>
                  <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed line-clamp-3">
                    {pkg.Deskripsi}
                  </p>
                  <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400 break-words">
                    <span className="font-semibold text-neutral-700 dark:text-neutral-200">
                      {locale === 'en' ? 'Destinations:' : 'Destinasi:'}
                    </span>{' '}
                    {pkg.Destinasi}
                  </p>
                  {pkg.Bonus && (
                    <p className="mt-2 text-xs text-neutral-700 dark:text-neutral-300 flex items-start gap-1.5">
                      <Gift className="w-3.5 h-3.5 text-[var(--brand-accent)] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{pkg.Bonus}</span>
                    </p>
                  )}

                  <div className="mt-auto pt-4 sm:pt-5 mt-4 sm:mt-5 border-t border-neutral-100 dark:border-[#222D28] flex flex-col sm:flex-row sm:items-end justify-between gap-3.5">
                    <div>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        {locale === 'en' ? 'Package Rate' : 'Tarif Paket'}
                      </p>
                      <p className="font-mono text-lg font-bold text-[var(--brand-primary)] dark:text-emerald-400 tabular-nums">
                        {formatRupiah(pkg.Harga)}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => onOpenDetail(pkg)}
                        className="px-3 py-2.5 sm:py-2 text-xs font-semibold text-[#141917] dark:text-[#F2F5F3] border border-neutral-300 dark:border-[#32433B] hover:border-neutral-500 rounded-lg text-center whitespace-nowrap"
                      >
                        {t('home.viewDetail')}
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartBooking('Paket Wisata', pkg.ID_Paket)}
                        className="px-3 py-2.5 sm:py-2 text-xs font-semibold text-white rounded-lg text-center whitespace-nowrap hover:opacity-95"
                        style={{ backgroundColor: 'var(--brand-accent)' }}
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
      )}
    </div>
  );
}

/* ==================== RENTAL PAGE ==================== */

const RENTAL_CATEGORIES: Array<'Semua' | RentalCategory> = [
  'Semua',
  'Jeep Bromo',
  'Sepeda',
  'Sepeda Trail',
];

export function RentalPage({
  rentals,
  onStartBooking,
}: {
  rentals: RentalItem[];
  onStartBooking: (kategori: ServiceType, id: string) => void;
}) {
  const { locale } = useI18n();
  const [selectedCat, setSelectedCat] = useState<'Semua' | RentalCategory>('Semua');
  const filtered =
    selectedCat === 'Semua' ? rentals : rentals.filter((r) => r.Kategori === selectedCat);

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <ScrollReveal className="max-w-2xl">
        <p className="text-xs sm:text-sm font-semibold text-[var(--brand-accent)]">
          {locale === 'en' ? 'Fleet Rental Catalog' : 'Katalog Penyewaan Armada'}
        </p>
        <h1 className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-4xl font-bold text-[#141917] dark:text-[#F2F5F3] tracking-tight">
          {locale === 'en'
            ? 'Bromo 4x4 Jeep, Bicycle & Trail Bike Rentals'
            : 'Sewa Jeep Bromo, Sepeda & Sepeda Trail'}
        </h1>
        <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
          {locale === 'en'
            ? 'Every unit is regularly inspected for mountain routes. Availability is automatically validated for your travel date.'
            : 'Seluruh unit dirawat berkala untuk menjamin performa di jalur pegunungan. Ketersediaan unit dicek otomatis berdasarkan tanggal perjalanan yang Anda pilih.'}
        </p>
      </ScrollReveal>

      <div
        role="tablist"
        aria-label="Filter kategori rental"
        className="mt-6 sm:mt-8 flex overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5 sm:gap-2 p-1.5 bg-[#EFE9DF]/70 dark:bg-[#151C19] rounded-xl border border-neutral-200 dark:border-[#26322D] w-full sm:w-fit max-w-full"
      >
        {RENTAL_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={selectedCat === cat}
            onClick={() => setSelectedCat(cat)}
            className={`shrink-0 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
              selectedCat === cat
                ? 'bg-white dark:bg-[#212E28] text-[#141917] dark:text-[#F2F5F3] shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-[#141917] dark:hover:text-white'
            }`}
          >
            {cat === 'Semua' && locale === 'en' ? 'All' : cat}
          </button>
        ))}
      </div>

      <div className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7">
        {filtered.map((item, idx) => (
          <ScrollReveal key={item.ID_Rental} delayMs={idx * 45}>
            <article className="h-full bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl overflow-hidden flex flex-col">
              <ResilientImage src={item.Image_URL} alt={item.Nama_Produk} aspectClass="aspect-[4/3]" />
              <div className="p-5 sm:p-6 flex-1 flex flex-col">
                <div className="text-xs text-neutral-500 dark:text-neutral-400 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold text-[var(--brand-primary)] dark:text-emerald-400">
                    {item.Kategori}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{item.Durasi}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {item.Jumlah_Unit > 0
                      ? locale === 'en'
                        ? `${item.Jumlah_Unit} Units Available`
                        : `Tersedia ${item.Jumlah_Unit} Unit`
                      : locale === 'en'
                        ? 'Fully Booked'
                        : 'Stok Penuh'}
                  </span>
                </div>
                <h2 className="mt-2 font-display text-lg sm:text-xl font-bold text-[#141917] dark:text-[#F2F5F3] break-words">
                  {item.Nama_Produk}
                </h2>
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {item.Deskripsi}
                </p>

                <div className="mt-4 pt-4 border-t border-neutral-100 dark:border-[#222D28] space-y-2 text-xs text-neutral-600 dark:text-neutral-300 break-words">
                  <p>
                    <span className="font-semibold text-neutral-800 dark:text-neutral-100">
                      {locale === 'en' ? 'Capacity:' : 'Kapasitas:'}
                    </span>{' '}
                    {item.Kapasitas}
                  </p>
                  {item.Spesifikasi && (
                    <p>
                      <span className="font-semibold text-neutral-800 dark:text-neutral-100">
                        {locale === 'en' ? 'Specs:' : 'Spesifikasi:'}
                      </span>{' '}
                      {item.Spesifikasi}
                    </p>
                  )}
                  {item.Fasilitas && (
                    <p>
                      <span className="font-semibold text-neutral-800 dark:text-neutral-100">
                        {locale === 'en' ? 'Facilities:' : 'Fasilitas:'}
                      </span>{' '}
                      {item.Fasilitas.replace(/\s*\|\s*/g, ', ')}
                    </p>
                  )}
                </div>

                <div className="mt-auto pt-4 sm:pt-5 mt-4 sm:mt-5 border-t border-neutral-100 dark:border-[#222D28] flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      {locale === 'en' ? 'Rental Rate' : 'Harga Sewa'}
                    </p>
                    <p className="font-mono text-lg font-bold text-[var(--brand-primary)] dark:text-emerald-400 tabular-nums">
                      {formatRupiah(item.Harga)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={item.Jumlah_Unit <= 0}
                    onClick={() => onStartBooking('Rental', item.ID_Rental)}
                    className="w-full sm:w-auto px-4 py-2.5 text-xs sm:text-sm font-semibold text-white rounded-lg text-center whitespace-nowrap disabled:opacity-40 hover:opacity-95"
                    style={{ backgroundColor: 'var(--brand-accent)' }}
                  >
                    {item.Jumlah_Unit > 0
                      ? locale === 'en'
                        ? 'Book Unit'
                        : 'Booking Unit'
                      : locale === 'en'
                        ? 'Unavailable'
                        : 'Tidak Tersedia'}
                  </button>
                </div>
              </div>
            </article>
          </ScrollReveal>
        ))}
      </div>
    </div>
  );
}

/* ==================== HIKING & ADVENTURE PAGE ==================== */

export function AdventurePage({
  adventures,
  onStartBooking,
}: {
  adventures: AdventureItem[];
  onStartBooking: (kategori: ServiceType, id: string) => void;
}) {
  const { locale } = useI18n();
  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <ScrollReveal className="max-w-2xl">
        <p className="text-xs sm:text-sm font-semibold text-[var(--brand-accent)]">Hiking & Outdoor Adventure</p>
        <h1 className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-4xl font-bold text-[#141917] dark:text-[#F2F5F3] tracking-tight">
          {locale === 'en'
            ? 'Outdoor Trekking & Mountain Adventures'
            : 'Aktivitas Petualangan Alam & Pendakian'}
        </h1>
        <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
          {locale === 'en'
            ? 'Guided hiking, mountain biking, and off-road trail adventures led by experienced local route guides.'
            : 'Rute pendakian, bersepeda pegunungan, dan trail adventure yang didampingi pemandu lokal dengan perhatian penuh pada keselamatan peserta.'}
        </p>
      </ScrollReveal>

      <div className="mt-8 sm:mt-10 grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-7">
        {adventures.map((adv, idx) => (
          <ScrollReveal key={adv.ID_Adventure} delayMs={idx * 55}>
            <article className="h-full bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl overflow-hidden flex flex-col">
              <ResilientImage src={adv.Image_URL} alt={adv.Nama_Aktivitas} aspectClass="aspect-[4/3]" />
              <div className="p-5 sm:p-6 flex-1 flex flex-col">
                <div className="text-xs text-neutral-500 dark:text-neutral-400 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold text-[var(--brand-primary)] dark:text-emerald-400">
                    {locale === 'en' ? 'Difficulty:' : 'Tingkat:'} {adv.Tingkat_Kesulitan}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{adv.Durasi}</span>
                </div>
                <h2 className="mt-2 font-display text-lg sm:text-xl font-bold text-[#141917] dark:text-[#F2F5F3] break-words">
                  {adv.Nama_Aktivitas}
                </h2>
                <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400 flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="min-w-0 break-words">{adv.Lokasi}</span>
                </p>
                <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {adv.Deskripsi}
                </p>

                <div className="mt-4 pt-4 border-t border-neutral-100 dark:border-[#222D28] space-y-2.5 text-xs text-neutral-600 dark:text-neutral-300 break-words">
                  <div>
                    <p className="font-semibold text-neutral-800 dark:text-neutral-100">
                      {locale === 'en' ? 'Facilities' : 'Fasilitas'}
                    </p>
                    <p className="mt-0.5">{adv.Fasilitas.replace(/\s*\|\s*/g, ', ')}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-neutral-800 dark:text-neutral-100">
                      {locale === 'en' ? 'Requirements' : 'Persyaratan Peserta'}
                    </p>
                    <p className="mt-0.5">{adv.Persyaratan.replace(/\s*\|\s*/g, ', ')}</p>
                  </div>
                </div>

                <div className="mt-auto pt-4 sm:pt-5 mt-4 sm:mt-5 border-t border-neutral-100 dark:border-[#222D28] flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      {locale === 'en' ? 'Activity Fee' : 'Biaya Aktivitas'}
                    </p>
                    <p className="font-mono text-lg font-bold text-[var(--brand-primary)] dark:text-emerald-400 tabular-nums">
                      {formatRupiah(adv.Harga)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartBooking('Adventure', adv.ID_Adventure)}
                    className="w-full sm:w-auto px-4 py-2.5 text-xs sm:text-sm font-semibold text-white rounded-lg text-center whitespace-nowrap hover:opacity-95"
                    style={{ backgroundColor: 'var(--brand-accent)' }}
                  >
                    {locale === 'en' ? 'Book Activity' : 'Booking Aktivitas'}
                  </button>
                </div>
              </div>
            </article>
          </ScrollReveal>
        ))}
      </div>
    </div>
  );
}

/* ==================== CULINARY TRIP PAGE ==================== */

export function CulinaryPage({
  culinaries,
  settings,
  onStartBooking,
}: {
  culinaries: CulinaryItem[];
  settings: WebsiteSettings;
  onStartBooking: (kategori: ServiceType, id: string) => void;
}) {
  const { locale } = useI18n();
  const waNum = normalizeWhatsAppNumber(settings.whatsapp_number);

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <ScrollReveal className="max-w-2xl">
        <p className="text-xs sm:text-sm font-semibold text-[var(--brand-accent)]">Culinary Trip</p>
        <h1 className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-4xl font-bold text-[#141917] dark:text-[#F2F5F3] tracking-tight">
          {locale === 'en'
            ? 'Traditional & Highland Culinary Experiences'
            : 'Pengalaman Wisata Kuliner Tradisional & Pegunungan'}
        </h1>
        <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
          {locale === 'en'
            ? 'Complete your mountain adventure with authentic regional dishes—from warm traditional soups to curated local delicacy stops.'
            : 'Lengkapi perjalanan alam Anda dengan cita rasa autentik khas daerah—mulai dari sajian berkuah hangat hingga sentra oleh-oleh lokal pilihan.'}
        </p>
      </ScrollReveal>

      <div className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
        {culinaries.map((cul, idx) => {
          const consultUrl = !isPlaceholderWhatsApp(settings.whatsapp_number)
            ? `https://wa.me/${waNum}?text=${encodeURIComponent(
                `Halo ${settings.business_name}, saya ingin berkonsultasi mengenai Culinary Trip: ${cul.Nama_Destinasi}.`,
              )}`
            : null;

          return (
            <ScrollReveal key={cul.ID_Culinary} delayMs={idx * 55}>
              <article className="h-full bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl overflow-hidden flex flex-col">
                <ResilientImage src={cul.Image_URL} alt={cul.Nama_Destinasi} aspectClass="aspect-[16/10]" />
                <div className="p-5 sm:p-7 flex-1 flex flex-col">
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="min-w-0 break-words">{cul.Lokasi}</span>
                  </p>
                  <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#141917] dark:text-[#F2F5F3] break-words">
                    {cul.Nama_Destinasi}
                  </h2>
                  <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {cul.Deskripsi}
                  </p>

                  <div className="mt-4 pt-4 border-t border-neutral-100 dark:border-[#222D28] text-sm">
                    <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                      {locale === 'en' ? 'Recommended Menu' : 'Rekomendasi Menu'}
                    </p>
                    <p className="mt-1 text-neutral-800 dark:text-neutral-200 break-words">{cul.Rekomendasi_Menu}</p>
                  </div>

                  <div className="mt-auto pt-5 mt-5 border-t border-neutral-100 dark:border-[#222D28] flex flex-col sm:flex-row sm:items-end justify-between gap-3.5">
                    <div>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        {locale === 'en' ? 'Estimated Price' : 'Estimasi Biaya'}
                      </p>
                      <p className="font-mono text-lg font-bold text-[var(--brand-primary)] dark:text-emerald-400 tabular-nums">
                        {formatRupiah(cul.Estimasi_Harga)}
                      </p>
                    </div>
                    <div className={`grid ${consultUrl ? 'grid-cols-2' : 'grid-cols-1'} sm:flex items-center gap-2 w-full sm:w-auto`}>
                      {consultUrl && (
                        <a
                          href={consultUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] border border-neutral-300 dark:border-[#32433B] hover:border-neutral-500 rounded-lg whitespace-nowrap"
                        >
                          <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                          {locale === 'en' ? 'Consult' : 'Konsultasi'}
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onStartBooking('Culinary', cul.ID_Culinary)}
                        className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-white rounded-lg text-center whitespace-nowrap hover:opacity-95"
                        style={{ backgroundColor: 'var(--brand-accent)' }}
                      >
                        {locale === 'en' ? 'Book Culinary' : 'Booking Kuliner'}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            </ScrollReveal>
          );
        })}
      </div>
    </div>
  );
}

/* ==================== GALLERY PAGE + LIGHTBOX ==================== */

const GALLERY_CATEGORIES: Array<'Semua' | GalleryCategory> = [
  'Semua',
  'Panorama Bromo',
  'Jeep Adventure',
  'Hiking',
  'Cycling',
  'Aktivitas Wisata',
  'Kuliner',
  'Dokumentasi Pelanggan',
];

export function GalleryPage({ gallery }: { gallery: GalleryItem[] }) {
  const { locale } = useI18n();
  const [selectedCat, setSelectedCat] = useState<'Semua' | GalleryCategory>('Semua');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const filtered =
    selectedCat === 'Semua' ? gallery : gallery.filter((g) => g.Kategori === selectedCat);

  const activePhoto = lightboxIndex !== null ? filtered[lightboxIndex] : null;

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <ScrollReveal className="max-w-2xl">
        <p className="text-xs sm:text-sm font-semibold text-[var(--brand-accent)]">
          {locale === 'en' ? 'Visual Documentation' : 'Dokumentasi Visual'}
        </p>
        <h1 className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-4xl font-bold text-[#141917] dark:text-[#F2F5F3] tracking-tight">
          {locale === 'en' ? 'Travel & Nature Panorama Gallery' : 'Galeri Perjalanan & Panorama Alam'}
        </h1>
        <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
          {locale === 'en'
            ? 'Curated moments from Mount Bromo sunrise tours, 4x4 Jeep rides, mountain hiking, cycling, and culinary trips.'
            : 'Koleksi dokumentasi pemandangan Bromo, armada Jeep, pendakian, bersepeda, kuliner, serta momen perjalanan bersama pelanggan.'}
        </p>
      </ScrollReveal>

      <div
        role="tablist"
        aria-label="Filter kategori galeri"
        className="mt-6 sm:mt-8 flex overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5 sm:gap-2 p-1.5 bg-[#EFE9DF]/70 dark:bg-[#151C19] rounded-xl border border-neutral-200 dark:border-[#26322D] w-full sm:w-fit max-w-full"
      >
        {GALLERY_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={selectedCat === cat}
            onClick={() => {
              setSelectedCat(cat);
              setLightboxIndex(null);
            }}
            className={`shrink-0 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
              selectedCat === cat
                ? 'bg-white dark:bg-[#212E28] text-[#141917] dark:text-[#F2F5F3] shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-[#141917] dark:hover:text-white'
            }`}
          >
            {cat === 'Semua' && locale === 'en' ? 'All' : cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-8 sm:mt-10 bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl p-8 sm:p-10 text-center text-sm text-neutral-600 dark:text-neutral-400">
          {locale === 'en'
            ? 'No photos in this category yet. Administrators can upload new gallery photos via the Admin Dashboard.'
            : 'Belum ada dokumentasi pada kategori ini. Admin dapat mengunggah foto baru melalui Dashboard Admin.'}
        </div>
      ) : (
        <div className="mt-8 sm:mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {filtered.map((item, idx) => (
            <ScrollReveal key={item.ID_Gallery} delayMs={idx * 40}>
              <button
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className="w-full h-full group text-left bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl overflow-hidden hover:border-neutral-400 dark:hover:border-emerald-500/70 transition-colors"
              >
                <div className="overflow-hidden">
                  <ResilientImage
                    src={item.Image_URL}
                    alt={item.Judul}
                    aspectClass="aspect-[4/3]"
                    className="transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4 sm:p-5">
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">{item.Kategori}</p>
                  <h2 className="mt-1 font-display text-base font-bold text-[#141917] dark:text-[#F2F5F3]">
                    {item.Judul}
                  </h2>
                  {item.Deskripsi && (
                    <p className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2">
                      {item.Deskripsi}
                    </p>
                  )}
                </div>
              </button>
            </ScrollReveal>
          ))}
        </div>
      )}

      {/* Lightbox Dialog */}
      {activePhoto && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.Judul}
          className="fixed inset-0 z-50 bg-[#141917]/90 flex items-center justify-center p-3 sm:p-4"
        >
          <div className="relative max-w-4xl w-full bg-[#141917] rounded-2xl overflow-hidden border border-neutral-800">
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Tutup pratinjau foto"
              className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/60 text-white hover:bg-black flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>

            <ResilientImage
              src={activePhoto.Image_URL}
              alt={activePhoto.Judul}
              aspectClass="aspect-[16/10]"
            />

            <div className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 text-white">
              <div className="min-w-0">
                <p className="text-xs text-neutral-400">{activePhoto.Kategori}</p>
                <h3 className="font-display text-base sm:text-lg font-bold mt-0.5 break-words">{activePhoto.Judul}</h3>
                {activePhoto.Deskripsi && (
                  <p className="text-xs sm:text-sm text-neutral-300 mt-1">{activePhoto.Deskripsi}</p>
                )}
              </div>
              {filtered.length > 1 && (
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                  <button
                    type="button"
                    aria-label="Foto sebelumnya"
                    onClick={() =>
                      setLightboxIndex((lightboxIndex - 1 + filtered.length) % filtered.length)
                    }
                    className="w-10 h-10 rounded-lg border border-neutral-700 hover:bg-neutral-800 flex items-center justify-center"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Foto berikutnya"
                    onClick={() => setLightboxIndex((lightboxIndex + 1) % filtered.length)}
                    className="w-10 h-10 rounded-lg border border-neutral-700 hover:bg-neutral-800 flex items-center justify-center"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== ABOUT PAGE ==================== */

export function AboutPage({
  settings,
  gallery,
  onNavigate,
}: {
  settings: WebsiteSettings;
  gallery: GalleryItem[];
  onNavigate: (route: PublicRoute) => void;
}) {
  const { locale, t } = useI18n();
  const missionPoints = settings.about_mission
    .split('|')
    .map((m) => m.trim())
    .filter(Boolean);

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-10 sm:space-y-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 items-stretch">
        <ScrollReveal className="lg:col-span-6 flex flex-col justify-center">
          <p className="text-xs sm:text-sm font-semibold text-[var(--brand-accent)]">{t('nav.about')}</p>
          <h1 className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-4xl font-bold text-[#141917] dark:text-[#F2F5F3] tracking-tight [text-wrap:balance]">
            {settings.business_name}
          </h1>
          <p className="mt-3 sm:mt-4 text-sm sm:text-base text-neutral-700 dark:text-neutral-200 leading-relaxed">
            {settings.about_profile}
          </p>
          <p className="mt-3 sm:mt-4 text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
            {settings.about_description}
          </p>
          <div className="mt-6 sm:mt-8 grid grid-cols-2 sm:flex gap-3">
            <button
              type="button"
              onClick={() => onNavigate('paket-wisata')}
              className="px-4 sm:px-5 py-3 text-xs sm:text-sm font-semibold text-white rounded-lg text-center"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              {t('hero.viewPackages')}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('kontak')}
              className="px-4 sm:px-5 py-3 text-xs sm:text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] border border-neutral-300 dark:border-[#32433B] rounded-lg hover:bg-neutral-50 dark:hover:bg-[#1E2824] text-center"
            >
              {t('home.contactUs')}
            </button>
          </div>
        </ScrollReveal>
        <ScrollReveal
          delayMs={80}
          className="lg:col-span-6 rounded-2xl overflow-hidden border border-neutral-200 dark:border-[#26322D]"
        >
          <ResilientImage
            src={gallery[1]?.Image_URL || settings.hero_image_url}
            alt={`Aktivitas Perjalanan ${settings.business_name}`}
            aspectClass="aspect-[4/3] lg:h-full"
            className="lg:h-full"
          />
        </ScrollReveal>
      </div>

      {/* Vision & Mission */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-8 pt-8 sm:pt-10 border-t border-neutral-200 dark:border-[#24302B]">
        <ScrollReveal className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl p-5 sm:p-7">
          <p className="font-mono text-xs text-[var(--brand-accent)] font-semibold">
            {locale === 'en' ? '01. VISION' : '01. VISI'}
          </p>
          <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#141917] dark:text-[#F2F5F3]">
            {locale === 'en' ? 'Our Vision' : 'Visi Kami'}
          </h2>
          <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
            {settings.about_vision}
          </p>
        </ScrollReveal>

        <ScrollReveal
          delayMs={70}
          className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl p-5 sm:p-7"
        >
          <p className="font-mono text-xs text-[var(--brand-accent)] font-semibold">
            {locale === 'en' ? '02. MISSION' : '02. MISI'}
          </p>
          <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#141917] dark:text-[#F2F5F3]">
            {locale === 'en' ? 'Service Mission' : 'Misi Pelayanan'}
          </h2>
          <ul className="mt-2.5 sm:mt-3 space-y-2.5 text-sm sm:text-base text-neutral-600 dark:text-neutral-300">
            {missionPoints.map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <Check
                  className="w-4 h-4 text-[var(--brand-primary)] dark:text-emerald-400 shrink-0 mt-1"
                  aria-hidden="true"
                />
                <span className="min-w-0 break-words">{point}</span>
              </li>
            ))}
          </ul>
        </ScrollReveal>
      </div>

      {/* Activity Photos */}
      {gallery.length > 0 && (
        <ScrollReveal className="pt-2 sm:pt-4">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#141917] dark:text-[#F2F5F3]">
            {locale === 'en' ? 'Activity Documentation' : 'Dokumentasi Aktivitas'}
          </h2>
          <div className="mt-5 sm:mt-6 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {gallery.slice(0, 4).map((g) => (
              <div
                key={g.ID_Gallery}
                className="rounded-xl overflow-hidden border border-neutral-200 dark:border-[#26322D]"
              >
                <ResilientImage src={g.Image_URL} alt={g.Judul} aspectClass="aspect-[4/3]" />
              </div>
            ))}
          </div>
        </ScrollReveal>
      )}
    </div>
  );
}

/* ==================== CONTACT PAGE ==================== */

export function ContactPage({
  settings,
  onNavigate,
}: {
  settings: WebsiteSettings;
  onNavigate: (route: PublicRoute) => void;
}) {
  const { locale } = useI18n();
  const waDigits = normalizeWhatsAppNumber(settings.whatsapp_number);
  const waReady = !isPlaceholderWhatsApp(settings.whatsapp_number);
  const waLink = waReady
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        `Halo Admin ${settings.business_name}, saya ingin bertanya mengenai paket wisata dan jadwal keberangkatan.`,
      )}`
    : null;

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <ScrollReveal className="max-w-2xl">
        <p className="text-xs sm:text-sm font-semibold text-[var(--brand-accent)]">
          {locale === 'en' ? 'Contact & Location' : 'Kontak & Lokasi'}
        </p>
        <h1 className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-4xl font-bold text-[#141917] dark:text-[#F2F5F3] tracking-tight">
          {locale === 'en' ? `Contact ${settings.business_name}` : `Hubungi ${settings.business_name}`}
        </h1>
        <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
          {locale === 'en'
            ? 'All contact details, location links, social channels, and operating hours stay synced with Website Settings in the Admin Dashboard.'
            : 'Seluruh informasi kontak, alamat, tautan media sosial, dan jam operasional terhubung langsung dengan Pengaturan Website di Dashboard Admin.'}
        </p>
      </ScrollReveal>

      <div className="mt-8 sm:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
        <ScrollReveal className="lg:col-span-7 bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-2xl p-5 sm:p-8 space-y-5 sm:space-y-6">
          <div className="flex items-start gap-3.5 sm:gap-4">
            <Phone className="w-5 h-5 text-[var(--brand-primary)] dark:text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <h2 className="font-display font-bold text-base text-[#141917] dark:text-[#F2F5F3]">
                {locale === 'en' ? 'Official WhatsApp' : 'Nomor WhatsApp Resmi'}
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 mt-1 break-words">
                {waReady
                  ? `+${waDigits}`
                  : locale === 'en'
                    ? 'Not configured yet — update in Admin Dashboard.'
                    : 'Belum diatur — silakan perbarui nomor WhatsApp di Dashboard Admin.'}
              </p>
              {waLink && (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white rounded-lg"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  Chat via WhatsApp
                </a>
              )}
            </div>
          </div>

          <div className="pt-5 border-t border-neutral-100 dark:border-[#222D28] flex items-start gap-3.5 sm:gap-4">
            <MapPin className="w-5 h-5 text-[var(--brand-primary)] dark:text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <h2 className="font-display font-bold text-base text-[#141917] dark:text-[#F2F5F3]">
                {locale === 'en' ? 'Business Address' : 'Alamat Bisnis'}
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 mt-1 break-words">{settings.address}</p>
              {settings.google_maps_url && (
                <a
                  href={settings.google_maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-accent)] hover:underline"
                >
                  {locale === 'en' ? 'Open in Google Maps' : 'Buka di Google Maps'}{' '}
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          <div className="pt-5 border-t border-neutral-100 dark:border-[#222D28] flex items-start gap-3.5 sm:gap-4">
            <Clock className="w-5 h-5 text-[var(--brand-primary)] dark:text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <h2 className="font-display font-bold text-base text-[#141917] dark:text-[#F2F5F3]">
                {locale === 'en' ? 'Operating Hours' : 'Jam Operasional'}
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 mt-1 break-words">{settings.operating_hours}</p>
            </div>
          </div>

          <div className="pt-5 border-t border-neutral-100 dark:border-[#222D28] flex items-start gap-3.5 sm:gap-4">
            <Mail className="w-5 h-5 text-[var(--brand-primary)] dark:text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <h2 className="font-display font-bold text-base text-[#141917] dark:text-[#F2F5F3]">
                {locale === 'en' ? 'Email & Social Media' : 'Email & Media Sosial'}
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 mt-1 break-all">
                {settings.email || (locale === 'en' ? 'Not set' : 'Belum diatur')}
              </p>
              <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold">
                {settings.instagram_url ? (
                  <a
                    href={settings.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--brand-primary)] dark:text-emerald-400 hover:underline"
                  >
                    Instagram <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="text-neutral-400">
                    {locale === 'en' ? 'Instagram not linked' : 'Instagram belum ditautkan'}
                  </span>
                )}
                <span aria-hidden="true" className="text-neutral-300 dark:text-neutral-700">·</span>
                {settings.facebook_url ? (
                  <a
                    href={settings.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--brand-primary)] dark:text-emerald-400 hover:underline"
                  >
                    Facebook <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="text-neutral-400">
                    {locale === 'en' ? 'Facebook not linked' : 'Facebook belum ditautkan'}
                  </span>
                )}
              </div>
            </div>
          </div>
        </ScrollReveal>

        <ScrollReveal
          delayMs={80}
          className="lg:col-span-5 bg-[#EFE9DF]/65 dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-2xl p-5 sm:p-8 flex flex-col justify-between"
        >
          <div>
            <p className="text-xs font-semibold text-[var(--brand-accent)]">
              {locale === 'en' ? 'Quick Reservation' : 'Reservasi Cepat'}
            </p>
            <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#141917] dark:text-[#F2F5F3]">
              {locale === 'en' ? 'Have a Travel Date in Mind?' : 'Sudah Menentukan Tanggal Perjalanan?'}
            </h2>
            <p className="mt-3 text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
              {locale === 'en'
                ? 'Fill out our online booking form to receive your unique booking code, downloadable PDF/PNG/JPG voucher, and fast WhatsApp confirmation.'
                : 'Isi formulir reservasi online untuk langsung memperoleh kode booking resmi, e-Voucher PDF/PNG/JPG, dan estimasi biaya otomatis.'}
            </p>
          </div>

          <div className="mt-6 sm:mt-8 space-y-3">
            <button
              type="button"
              onClick={() => onNavigate('booking')}
              className="w-full py-3.5 px-5 text-sm font-semibold text-white rounded-lg"
              style={{ backgroundColor: 'var(--brand-accent)' }}
            >
              {locale === 'en' ? 'Open Booking Form' : 'Buka Formulir Booking'}
            </button>
            <div className="flex items-start sm:items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400 justify-center pt-1 text-center">
              <Users className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
              <span>
                {locale === 'en'
                  ? 'Serving solo travelers, families, communities & groups'
                  : 'Melayani individu, keluarga, komunitas, & rombongan'}
              </span>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </div>
  );
}
