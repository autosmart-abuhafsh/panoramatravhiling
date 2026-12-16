import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  FileImage,
  FileText,
  MessageCircle,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type {
  BookingItem,
  BookingStatus,
  PaymentStatus,
  PublicBootstrapData,
  ServiceType,
} from '../../shared/types';
import {
  buildWhatsAppBookingUrl,
  calculateBookingTotal,
  formatRupiah,
  validateBookingInput,
} from '../../shared/bookingLogic';
import { useI18n } from '../../shared/i18n';
import { api, type PublicBookingStatusResult } from '../../utils/api';
import {
  downloadVoucherJpg,
  downloadVoucherPdf,
  downloadVoucherPng,
  renderBookingVoucherCanvas,
} from '../../utils/voucherExport';
import { BrandMark } from '../ui/BrandMark';
import { BookingVoucherModal } from './BookingVoucherModal';

interface BookingPageProps {
  data: PublicBootstrapData;
  initialCategory?: ServiceType;
  initialProductId?: string;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const SERVICE_TYPES: ServiceType[] = ['Paket Wisata', 'Rental', 'Adventure', 'Culinary'];

function statusResultToBookingItem(res: PublicBookingStatusResult): BookingItem {
  return {
    ID_Booking: res.Kode_Booking,
    Kode_Booking: res.Kode_Booking,
    Tanggal_Booking: res.Tanggal_Booking,
    Nama_Pelanggan: res.Nama_Pelanggan,
    WhatsApp: res.WhatsApp_Masked,
    Email: '',
    Kategori: res.Kategori as ServiceType,
    Sub_Kategori: res.Sub_Kategori,
    ID_Produk: '',
    Nama_Produk: res.Nama_Produk,
    Tanggal_Perjalanan: res.Tanggal_Perjalanan,
    Jumlah_Peserta: res.Jumlah_Peserta,
    Kuantitas: res.Kuantitas,
    Harga: res.Harga,
    Total: res.Total,
    Status_Booking: res.Status_Booking as BookingStatus,
    Status_Pembayaran: res.Status_Pembayaran as PaymentStatus,
    Permintaan_Khusus: '',
    Catatan: '',
    Updated_At: res.Updated_At,
  };
}

export function BookingPage({
  data,
  initialCategory = 'Paket Wisata',
  initialProductId,
  onNotify,
}: BookingPageProps) {
  const { locale, t } = useI18n();
  const [activeTab, setActiveTab] = useState<'form' | 'cek'>('form');
  const todayIso = new Date().toISOString().slice(0, 10);

  const [kategori, setKategori] = useState<ServiceType>(initialCategory);
  const [idProduk, setIdProduk] = useState<string>(initialProductId || '');
  const [namaPelanggan, setNamaPelanggan] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [tanggalPerjalanan, setTanggalPerjalanan] = useState(todayIso);
  const [jumlahPeserta, setJumlahPeserta] = useState(2);
  const [kuantitas, setKuantitas] = useState(1);
  const [permintaanKhusus, setPermintaanKhusus] = useState('');
  const [catatan, setCatatan] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() => `idem-${Date.now()}-${Math.random()}`);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);
  const [voucherModalBooking, setVoucherModalBooking] = useState<BookingItem | null>(null);
  const [exportingFormat, setExportingFormat] = useState<'pdf' | 'png' | 'jpg' | null>(null);

  // Booking status checker state
  const [lookupCode, setLookupCode] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState<PublicBookingStatusResult | null>(null);
  const [lookupError, setLookupError] = useState('');

  const productOptions = useMemo(() => {
    if (kategori === 'Paket Wisata') {
      return data.packages.map((p) => ({
        id: p.ID_Paket,
        name: p.Nama_Paket,
        sub: `${p.Kategori} · ${p.Durasi}`,
        price: p.Harga,
        unitLabel: locale === 'en' ? 'Package' : 'Paket',
        maxUnits: 50,
      }));
    }
    if (kategori === 'Rental') {
      return data.rentals.map((r) => ({
        id: r.ID_Rental,
        name: r.Nama_Produk,
        sub: `${r.Kategori} · ${r.Jumlah_Unit} unit`,
        price: r.Harga,
        unitLabel: 'Unit',
        maxUnits: Math.max(1, r.Jumlah_Unit),
      }));
    }
    if (kategori === 'Adventure') {
      return data.adventures.map((a) => ({
        id: a.ID_Adventure,
        name: a.Nama_Aktivitas,
        sub: `${a.Tingkat_Kesulitan} · ${a.Durasi}`,
        price: a.Harga,
        unitLabel: locale === 'en' ? 'Session / Pax' : 'Sesi / Orang',
        maxUnits: 50,
      }));
    }
    return data.culinaries.map((c) => ({
      id: c.ID_Culinary,
      name: c.Nama_Destinasi,
      sub: c.Lokasi,
      price: c.Estimasi_Harga,
      unitLabel: locale === 'en' ? 'Pax' : 'Paket / Orang',
      maxUnits: 50,
    }));
  }, [kategori, data, locale]);

  useEffect(() => {
    setKategori(initialCategory);
    if (initialProductId) {
      setIdProduk(initialProductId);
    }
  }, [initialCategory, initialProductId]);

  useEffect(() => {
    if (productOptions.length === 0) {
      setIdProduk('');
      return;
    }
    if (!productOptions.some((o) => o.id === idProduk)) {
      setIdProduk(productOptions[0].id);
    }
  }, [productOptions, idProduk]);

  const selectedProduct = productOptions.find((o) => o.id === idProduk) ?? null;
  const estimatedTotal = calculateBookingTotal(selectedProduct?.price ?? 0, kuantitas);

  const handleQuickDownload = async (booking: BookingItem, format: 'pdf' | 'png' | 'jpg') => {
    setExportingFormat(format);
    try {
      const canvas = await renderBookingVoucherCanvas(booking, data.settings, locale);
      if (format === 'pdf') downloadVoucherPdf(canvas, booking.Kode_Booking);
      if (format === 'png') downloadVoucherPng(canvas, booking.Kode_Booking);
      if (format === 'jpg') downloadVoucherJpg(canvas, booking.Kode_Booking);
      onNotify(
        'success',
        locale === 'en'
          ? `Booking receipt downloaded as ${format.toUpperCase()}.`
          : `Bukti booking berhasil diunduh (${format.toUpperCase()}).`,
      );
    } catch {
      onNotify('error', 'Gagal mengunduh file bukti booking.');
    } finally {
      setExportingFormat(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const payload = {
      nama_pelanggan: namaPelanggan,
      whatsapp,
      email,
      kategori,
      id_produk: idProduk,
      tanggal_perjalanan: tanggalPerjalanan,
      jumlah_peserta: Number(jumlahPeserta),
      kuantitas: Number(kuantitas),
      permintaan_khusus: permintaanKhusus,
      catatan,
      idempotency_key: idempotencyKey,
    };

    const validation = validateBookingInput(payload, todayIso);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      onNotify('error', Object.values(validation.errors)[0]);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await api.createBooking(payload);
      setConfirmedBooking(res.booking);
      setIdempotencyKey(`idem-${Date.now()}-${Math.random()}`);
      onNotify('success', `Booking berhasil dibuat dengan kode ${res.booking.Kode_Booking}.`);
    } catch (err) {
      const eObj = err as Error & { fieldErrors?: Record<string, string> };
      if (eObj.fieldErrors) setFieldErrors(eObj.fieldErrors);
      onNotify('error', eObj.message || 'Gagal mengirim permintaan booking.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    setLookupResult(null);
    if (!lookupCode.trim()) {
      setLookupError('Masukkan kode booking Anda (contoh: TT-LJ-20261216-0001).');
      return;
    }
    setLookupLoading(true);
    try {
      const res = await api.lookupBookingByCode(lookupCode);
      setLookupResult(res.booking);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Kode booking tidak ditemukan.');
    } finally {
      setLookupLoading(false);
    }
  };

  const inputClass =
    'w-full min-w-0 max-w-full px-3.5 py-2.5 text-sm border border-neutral-300 dark:border-[#304039] rounded-lg bg-white dark:bg-[#101714] text-[#141917] dark:text-[#F2F5F3] placeholder:text-neutral-400 focus:outline-2 focus:outline-[var(--brand-primary)]';

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      {/* Header + Official Brand Identity on Booking Page */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 sm:pb-8 border-b border-neutral-200 dark:border-[#24302B]">
        <div className="min-w-0">
          <div className="mb-3">
            <BrandMark
              businessName={data.settings.business_name}
              logoUrl={data.settings.logo_url}
              heightClass="h-8 sm:h-9"
            />
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#141917] dark:text-[#F2F5F3] tracking-tight">
            {t('booking.title')}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-neutral-600 dark:text-neutral-300 max-w-2xl">
            {t('booking.subtitle')}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Mode halaman booking"
          className="grid grid-cols-2 sm:flex gap-1.5 p-1 bg-[#EFE9DF]/80 dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl w-full sm:w-fit no-print"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'form'}
            onClick={() => setActiveTab('form')}
            className={`px-3 sm:px-4 py-2.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors text-center whitespace-nowrap ${
              activeTab === 'form'
                ? 'bg-white dark:bg-[#212E28] text-[#141917] dark:text-[#F2F5F3] shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            {t('booking.tabForm')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'cek'}
            onClick={() => setActiveTab('cek')}
            className={`px-3 sm:px-4 py-2.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors text-center whitespace-nowrap ${
              activeTab === 'cek'
                ? 'bg-white dark:bg-[#212E28] text-[#141917] dark:text-[#F2F5F3] shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            {t('booking.tabCheck')}
          </button>
        </div>
      </div>

      {/* TAB 1: BOOKING FORM OR CONFIRMATION */}
      {activeTab === 'form' && (
        <div className="mt-8 sm:mt-10">
          {confirmedBooking ? (
            <div className="max-w-3xl mx-auto bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-2xl p-5 sm:p-10 space-y-5 sm:space-y-6">
              <div className="flex items-start gap-3 sm:gap-4">
                <CheckCircle2
                  className="w-7 h-7 sm:w-8 sm:h-8 text-[var(--brand-primary)] dark:text-emerald-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--brand-accent)]">
                    {t('booking.confirmedKicker')}
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#141917] dark:text-[#F2F5F3] mt-1">
                    {t('booking.confirmedTitle')}
                  </h2>
                  <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 mt-1">
                    {t('booking.confirmedDesc')}
                  </p>
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-xl bg-[#EFE9DF]/70 dark:bg-[#1A2420] border border-neutral-200 dark:border-[#26322D] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-neutral-600 dark:text-neutral-400">
                    {locale === 'en' ? 'Unique Booking Code' : 'Kode Booking Unik'}
                  </p>
                  <p
                    data-testid="booking-code-output"
                    className="font-mono text-lg sm:text-2xl font-bold text-[var(--brand-primary)] dark:text-emerald-400 tracking-tight tabular-nums mt-0.5 break-all"
                  >
                    {confirmedBooking.Kode_Booking}
                  </p>
                </div>
                <div className="text-sm text-neutral-700 dark:text-neutral-300">
                  <p>
                    Status:{' '}
                    <span className="font-semibold text-[#141917] dark:text-[#F2F5F3]">
                      {confirmedBooking.Status_Booking}
                    </span>
                  </p>
                  <p>
                    {locale === 'en' ? 'Payment:' : 'Pembayaran:'}{' '}
                    <span className="font-semibold text-[#141917] dark:text-[#F2F5F3]">
                      {confirmedBooking.Status_Pembayaran}
                    </span>
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm py-4 border-y border-neutral-200 dark:border-[#26322D]">
                <div>
                  <dt className="text-xs text-neutral-500 dark:text-neutral-400">
                    {locale === 'en' ? 'Customer Name' : 'Nama Pelanggan'}
                  </dt>
                  <dd className="font-semibold text-[#141917] dark:text-[#F2F5F3] mt-0.5">
                    {confirmedBooking.Nama_Pelanggan}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500 dark:text-neutral-400">WhatsApp</dt>
                  <dd className="font-mono text-[#141917] dark:text-[#F2F5F3] mt-0.5">
                    +{confirmedBooking.WhatsApp}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500 dark:text-neutral-400">
                    {locale === 'en' ? 'Service & Product' : 'Layanan & Produk'}
                  </dt>
                  <dd className="font-semibold text-[#141917] dark:text-[#F2F5F3] mt-0.5">
                    {confirmedBooking.Kategori} — {confirmedBooking.Nama_Produk}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500 dark:text-neutral-400">
                    {locale === 'en' ? 'Travel Date' : 'Tanggal Perjalanan'}
                  </dt>
                  <dd className="font-mono text-[#141917] dark:text-[#F2F5F3] mt-0.5">
                    {confirmedBooking.Tanggal_Perjalanan}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500 dark:text-neutral-400">
                    {locale === 'en' ? 'Participants & Qty' : 'Peserta & Kuantitas'}
                  </dt>
                  <dd className="text-[#141917] dark:text-[#F2F5F3] mt-0.5 tabular-nums">
                    {confirmedBooking.Jumlah_Peserta} {locale === 'en' ? 'pax' : 'orang'} ·{' '}
                    {confirmedBooking.Kuantitas}x
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500 dark:text-neutral-400">
                    {t('booking.totalEstimate')}
                  </dt>
                  <dd className="font-mono text-lg font-bold text-[var(--brand-primary)] dark:text-emerald-400 tabular-nums mt-0.5">
                    {formatRupiah(confirmedBooking.Total)}
                  </dd>
                </div>
              </dl>

              {/* E-Voucher Preview & Download Box (PDF / PNG / JPG) */}
              <div className="p-4 sm:p-5 rounded-xl bg-[#FAF9F6] dark:bg-[#101714] border border-neutral-200 dark:border-[#26322D] space-y-3 no-print">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-[#141917] dark:text-[#F2F5F3]">
                      {locale === 'en'
                        ? 'Download Official Booking Voucher'
                        : 'Simpan & Pratinjau Bukti Booking Resmi'}
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                      {t('booking.voucherModalSubtitle')}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="open-voucher-preview-btn"
                    onClick={() => setVoucherModalBooking(confirmedBooking)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white rounded-lg hover:opacity-95 whitespace-nowrap"
                    style={{ backgroundColor: 'var(--brand-accent)' }}
                  >
                    <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {t('booking.previewDownload')}
                  </button>
                </div>

                <div className="grid grid-cols-3 sm:flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    data-testid="quick-download-pdf-btn"
                    disabled={exportingFormat !== null}
                    onClick={() => handleQuickDownload(confirmedBooking, 'pdf')}
                    className="inline-flex items-center justify-center gap-1 px-2.5 sm:px-3.5 py-2.5 sm:py-2 text-xs font-semibold text-[#141917] dark:text-[#F2F5F3] bg-white dark:bg-[#19231F] border border-neutral-300 dark:border-[#32433B] hover:bg-neutral-50 dark:hover:bg-[#22302A] rounded-lg"
                  >
                    <FileText className="w-3.5 h-3.5 text-[var(--brand-accent)] shrink-0" aria-hidden="true" />
                    <span className="truncate">{exportingFormat === 'pdf' ? '...' : 'PDF'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="quick-download-png-btn"
                    disabled={exportingFormat !== null}
                    onClick={() => handleQuickDownload(confirmedBooking, 'png')}
                    className="inline-flex items-center justify-center gap-1 px-2.5 sm:px-3.5 py-2.5 sm:py-2 text-xs font-semibold text-[#141917] dark:text-[#F2F5F3] bg-white dark:bg-[#19231F] border border-neutral-300 dark:border-[#32433B] hover:bg-neutral-50 dark:hover:bg-[#22302A] rounded-lg"
                  >
                    <FileImage className="w-3.5 h-3.5 text-[var(--brand-primary)] dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    <span className="truncate">{exportingFormat === 'png' ? '...' : 'PNG'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="quick-download-jpg-btn"
                    disabled={exportingFormat !== null}
                    onClick={() => handleQuickDownload(confirmedBooking, 'jpg')}
                    className="inline-flex items-center justify-center gap-1 px-2.5 sm:px-3.5 py-2.5 sm:py-2 text-xs font-semibold text-[#141917] dark:text-[#F2F5F3] bg-white dark:bg-[#19231F] border border-neutral-300 dark:border-[#32433B] hover:bg-neutral-50 dark:hover:bg-[#22302A] rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5 text-neutral-600 dark:text-neutral-300 shrink-0" aria-hidden="true" />
                    <span className="truncate">{exportingFormat === 'jpg' ? '...' : 'JPG'}</span>
                  </button>
                </div>
              </div>

              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {locale === 'en'
                  ? 'Note: Reservation is not automatically paid. Payment verification is performed directly by our admin team upon schedule confirmation.'
                  : 'Catatan: Reservasi belum otomatis dianggap lunas. Verifikasi pembayaran dilakukan langsung oleh admin setelah konfirmasi jadwal.'}
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2 no-print">
                <a
                  href={buildWhatsAppBookingUrl(
                    data.settings.whatsapp_number,
                    confirmedBooking,
                    data.settings.business_name,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-white rounded-lg hover:opacity-95 text-center"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {t('booking.confirmWa')}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedBooking(null);
                    setNamaPelanggan('');
                    setWhatsapp('');
                    setEmail('');
                    setPermintaanKhusus('');
                    setCatatan('');
                  }}
                  className="px-4 py-3 text-sm font-semibold text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-[#2C3A34] sm:border-0 rounded-lg hover:text-[#141917] dark:hover:text-white text-center"
                >
                  {t('booking.newBooking')}
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start"
            >
              {/* Left: Form Fields */}
              <div className="lg:col-span-7 min-w-0 bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-2xl p-4 sm:p-8 space-y-5 sm:space-y-6">
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-[#141917] dark:text-[#F2F5F3]">
                    {t('booking.formTitle')}
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                    {t('booking.requiredHint')}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="bk-nama"
                      className="block text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] mb-1.5"
                    >
                      {t('booking.fullName')}
                    </label>
                    <input
                      id="bk-nama"
                      type="text"
                      value={namaPelanggan}
                      onChange={(e) => setNamaPelanggan(e.target.value)}
                      placeholder={locale === 'en' ? 'Enter your full name' : 'Masukkan nama lengkap'}
                      className={inputClass}
                    />
                    {fieldErrors.nama_pelanggan && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {fieldErrors.nama_pelanggan}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="bk-wa"
                      className="block text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] mb-1.5"
                    >
                      {t('booking.whatsapp')}
                    </label>
                    <input
                      id="bk-wa"
                      type="tel"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="Contoh: 081234567890"
                      className={inputClass}
                    />
                    {fieldErrors.whatsapp && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.whatsapp}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="bk-email"
                      className="block text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] mb-1.5"
                    >
                      {t('booking.email')}
                    </label>
                    <input
                      id="bk-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className={inputClass}
                    />
                    {fieldErrors.email && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.email}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="bk-kategori"
                      className="block text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] mb-1.5"
                    >
                      {t('booking.serviceType')}
                    </label>
                    <select
                      id="bk-kategori"
                      value={kategori}
                      onChange={(e) => setKategori(e.target.value as ServiceType)}
                      className={inputClass}
                    >
                      {SERVICE_TYPES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="bk-produk"
                      className="block text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] mb-1.5"
                    >
                      {t('booking.productName')}
                    </label>
                    <select
                      id="bk-produk"
                      value={idProduk}
                      onChange={(e) => setIdProduk(e.target.value)}
                      className={inputClass}
                    >
                      {productOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.name} ({formatRupiah(opt.price)})
                        </option>
                      ))}
                    </select>
                    {fieldErrors.id_produk && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.id_produk}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="bk-tanggal"
                      className="block text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] mb-1.5"
                    >
                      {t('booking.travelDate')}
                    </label>
                    <input
                      id="bk-tanggal"
                      type="date"
                      min={todayIso}
                      value={tanggalPerjalanan}
                      onChange={(e) => setTanggalPerjalanan(e.target.value)}
                      className={inputClass}
                    />
                    {fieldErrors.tanggal_perjalanan && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {fieldErrors.tanggal_perjalanan}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="bk-peserta"
                        className="block text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] mb-1.5"
                      >
                        {t('booking.participants')}
                      </label>
                      <input
                        id="bk-peserta"
                        type="number"
                        min={1}
                        max={200}
                        value={jumlahPeserta}
                        onChange={(e) => setJumlahPeserta(Math.max(1, Number(e.target.value) || 1))}
                        className={`${inputClass} tabular-nums`}
                      />
                      {fieldErrors.jumlah_peserta && (
                        <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                          {fieldErrors.jumlah_peserta}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="bk-qty"
                        className="block text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] mb-1.5"
                      >
                        {kategori === 'Rental' ? t('booking.unitCount') : t('booking.quantity')}
                      </label>
                      <input
                        id="bk-qty"
                        type="number"
                        min={1}
                        max={selectedProduct?.maxUnits ?? 50}
                        value={kuantitas}
                        onChange={(e) => setKuantitas(Math.max(1, Number(e.target.value) || 1))}
                        className={`${inputClass} tabular-nums`}
                      />
                      {fieldErrors.kuantitas && (
                        <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                          {fieldErrors.kuantitas}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="bk-permintaan"
                      className="block text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] mb-1.5"
                    >
                      {t('booking.specialReq')}
                    </label>
                    <input
                      id="bk-permintaan"
                      type="text"
                      value={permintaanKhusus}
                      onChange={(e) => setPermintaanKhusus(e.target.value)}
                      placeholder={
                        locale === 'en'
                          ? 'E.g. Pickup point, early departure, dietary notes...'
                          : 'Contoh: Titik penjemputan, jadwal berangkat lebih awal, dll.'
                      }
                      className={inputClass}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="bk-catatan"
                      className="block text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] mb-1.5"
                    >
                      {t('booking.notes')}
                    </label>
                    <textarea
                      id="bk-catatan"
                      rows={3}
                      value={catatan}
                      onChange={(e) => setCatatan(e.target.value)}
                      placeholder={
                        locale === 'en'
                          ? 'Additional information for our operations team...'
                          : 'Tambahkan informasi pendukung untuk tim kami...'
                      }
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              {/* Right: Live Booking Summary */}
              <aside className="lg:col-span-5 min-w-0 bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-2xl p-5 sm:p-8 lg:sticky lg:top-24 space-y-5">
                <div>
                  <p className="text-xs font-semibold text-[var(--brand-accent)]">
                    {t('booking.summaryKicker')}
                  </p>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-[#141917] dark:text-[#F2F5F3] mt-1">
                    {t('booking.summaryTitle')}
                  </h2>
                </div>

                <dl className="space-y-3 text-sm py-4 border-y border-neutral-200 dark:border-[#26322D]">
                  <div className="flex justify-between gap-3">
                    <dt className="text-neutral-500 dark:text-neutral-400 shrink-0">
                      {locale === 'en' ? 'Guest' : 'Pelanggan'}
                    </dt>
                    <dd className="font-semibold text-[#141917] dark:text-[#F2F5F3] text-right min-w-0 break-words">
                      {namaPelanggan.trim() || (locale === 'en' ? 'Not filled yet' : 'Belum diisi')}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-neutral-500 dark:text-neutral-400 shrink-0">
                      {locale === 'en' ? 'Service' : 'Layanan'}
                    </dt>
                    <dd className="font-semibold text-[#141917] dark:text-[#F2F5F3] text-right min-w-0 break-words">
                      {kategori}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-neutral-500 dark:text-neutral-400 shrink-0">
                      {locale === 'en' ? 'Selected Item' : 'Produk Dipilih'}
                    </dt>
                    <dd className="font-semibold text-[#141917] dark:text-[#F2F5F3] text-right min-w-0 break-words">
                      {selectedProduct?.name || '-'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-neutral-500 dark:text-neutral-400 shrink-0">
                      {locale === 'en' ? 'Travel Date' : 'Tanggal Perjalanan'}
                    </dt>
                    <dd className="font-mono text-[#141917] dark:text-[#F2F5F3] text-right">
                      {tanggalPerjalanan || '-'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-neutral-500 dark:text-neutral-400 shrink-0">
                      {locale === 'en' ? 'Participants' : 'Jumlah Peserta'}
                    </dt>
                    <dd className="tabular-nums text-[#141917] dark:text-[#F2F5F3] text-right">
                      {jumlahPeserta} {locale === 'en' ? 'Pax' : 'Orang'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-neutral-500 dark:text-neutral-400 shrink-0">
                      {locale === 'en' ? 'Unit Price' : 'Harga Satuan'}
                    </dt>
                    <dd className="font-mono tabular-nums text-[#141917] dark:text-[#F2F5F3] text-right">
                      {formatRupiah(selectedProduct?.price ?? 0)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-neutral-500 dark:text-neutral-400 shrink-0">
                      {locale === 'en' ? 'Quantity' : 'Kuantitas'}
                    </dt>
                    <dd className="font-mono tabular-nums text-[#141917] dark:text-[#F2F5F3] text-right">
                      {kuantitas} {selectedProduct?.unitLabel || 'x'}
                    </dd>
                  </div>
                  {permintaanKhusus.trim() && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-neutral-500 dark:text-neutral-400 shrink-0">
                        {locale === 'en' ? 'Request' : 'Permintaan'}
                      </dt>
                      <dd className="text-right text-neutral-700 dark:text-neutral-300 min-w-0 break-words">
                        {permintaanKhusus}
                      </dd>
                    </div>
                  )}
                </dl>

                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-semibold text-[#141917] dark:text-[#F2F5F3]">
                    {t('booking.totalEstimate')}
                  </span>
                  <span
                    data-testid="booking-summary-total"
                    className="font-mono text-xl sm:text-2xl font-bold text-[var(--brand-primary)] dark:text-emerald-400 tabular-nums"
                  >
                    {formatRupiah(estimatedTotal)}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-[#EFE9DF]/70 dark:bg-[#1A2420] text-xs text-neutral-700 dark:text-neutral-300 flex items-start gap-2.5">
                  <ShieldCheck
                    className="w-4 h-4 text-[var(--brand-primary)] dark:text-emerald-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    {locale === 'en'
                      ? 'After submitting, you can immediately preview and download your official booking voucher in PDF, PNG, or JPG format.'
                      : 'Setelah dikirim, Anda langsung dapat melihat pratinjau dan mengunduh bukti booking resmi dalam format PDF, PNG, atau JPG.'}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !selectedProduct}
                  className="w-full py-3.5 px-6 text-sm font-semibold text-white rounded-lg transition-opacity hover:opacity-95 disabled:opacity-50"
                  style={{ backgroundColor: 'var(--brand-accent)' }}
                >
                  {submitting ? t('booking.submitting') : t('booking.submit')}
                </button>
              </aside>
            </form>
          )}
        </div>
      )}

      {/* TAB 2: CEK STATUS BOOKING */}
      {activeTab === 'cek' && (
        <div className="mt-8 sm:mt-10 max-w-2xl mx-auto bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-2xl p-5 sm:p-8 space-y-5 sm:space-y-6">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#141917] dark:text-[#F2F5F3]">
              {locale === 'en' ? 'Track Your Reservation Status' : 'Lacak Status Reservasi Anda'}
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 mt-1">
              {locale === 'en'
                ? 'Enter the booking code you received upon registration (format: TT-LJ-YYYYMMDD-0001).'
                : 'Masukkan kode booking yang Anda terima saat mendaftar (format: TT-LJ-YYYYMMDD-0001).'}
            </p>
          </div>

          <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3">
            <label htmlFor="lookup-code" className="sr-only">
              Kode Booking
            </label>
            <input
              id="lookup-code"
              type="text"
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value.toUpperCase())}
              placeholder="Contoh: TT-LJ-20261216-0001"
              className="flex-1 min-w-0 px-3.5 py-3 text-sm font-mono border border-neutral-300 dark:border-[#304039] rounded-lg bg-white dark:bg-[#101714] text-[#141917] dark:text-[#F2F5F3]"
            />
            <button
              type="submit"
              disabled={lookupLoading}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white rounded-lg whitespace-nowrap"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              {lookupLoading
                ? locale === 'en'
                  ? 'Searching...'
                  : 'Mencari...'
                : locale === 'en'
                  ? 'Check Status'
                  : 'Cek Status'}
            </button>
          </form>

          {lookupError && <p className="text-sm text-red-600 dark:text-red-400">{lookupError}</p>}

          {lookupResult && (
            <div className="p-4 sm:p-5 rounded-xl bg-[#FAF9F6] dark:bg-[#101714] border border-neutral-200 dark:border-[#26322D] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-200 dark:border-[#26322D]">
                <span className="font-mono text-sm sm:text-base font-bold text-[var(--brand-primary)] dark:text-emerald-400 break-all">
                  {lookupResult.Kode_Booking}
                </span>
                <span className="text-xs sm:text-sm font-semibold text-[#141917] dark:text-[#F2F5F3]">
                  Status: {lookupResult.Status_Booking} · {locale === 'en' ? 'Payment' : 'Pembayaran'}:{' '}
                  {lookupResult.Status_Pembayaran}
                </span>
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-neutral-500 dark:text-neutral-400">
                    {locale === 'en' ? 'Customer' : 'Pelanggan'}
                  </dt>
                  <dd className="font-semibold text-[#141917] dark:text-[#F2F5F3]">
                    {lookupResult.Nama_Pelanggan}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500 dark:text-neutral-400">WhatsApp</dt>
                  <dd className="font-mono text-[#141917] dark:text-[#F2F5F3]">
                    {lookupResult.WhatsApp_Masked}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500 dark:text-neutral-400">
                    {locale === 'en' ? 'Product' : 'Produk'}
                  </dt>
                  <dd className="font-semibold text-[#141917] dark:text-[#F2F5F3]">
                    {lookupResult.Nama_Produk}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500 dark:text-neutral-400">
                    {locale === 'en' ? 'Travel Date' : 'Tanggal Perjalanan'}
                  </dt>
                  <dd className="font-mono text-[#141917] dark:text-[#F2F5F3]">
                    {lookupResult.Tanggal_Perjalanan}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500 dark:text-neutral-400">
                    {locale === 'en' ? 'Participants / Qty' : 'Peserta / Kuantitas'}
                  </dt>
                  <dd className="tabular-nums text-[#141917] dark:text-[#F2F5F3]">
                    {lookupResult.Jumlah_Peserta} {locale === 'en' ? 'pax' : 'orang'} ·{' '}
                    {lookupResult.Kuantitas}x
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500 dark:text-neutral-400">
                    {t('booking.totalEstimate')}
                  </dt>
                  <dd className="font-mono font-bold text-[var(--brand-primary)] dark:text-emerald-400 tabular-nums">
                    {formatRupiah(lookupResult.Total)}
                  </dd>
                </div>
              </dl>

              <div className="pt-3 border-t border-neutral-200 dark:border-[#26322D] flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setVoucherModalBooking(statusResultToBookingItem(lookupResult))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg"
                  style={{ backgroundColor: 'var(--brand-accent)' }}
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('booking.previewDownload')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Official Voucher Preview & Download Modal (PDF / PNG / JPG) */}
      <BookingVoucherModal
        booking={voucherModalBooking}
        settings={data.settings}
        onClose={() => setVoucherModalBooking(null)}
        onNotify={onNotify}
      />
    </div>
  );
}
