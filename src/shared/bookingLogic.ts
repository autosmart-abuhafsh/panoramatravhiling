import type {
  BookingItem,
  CreateBookingInput,
  CustomerItem,
  DashboardStats,
  PackageItem,
  RentalItem,
  ServiceType,
} from './types';

export const BOOKING_STATUSES = [
  'Pending',
  'Confirmed',
  'Waiting Payment',
  'Paid',
  'Completed',
  'Cancelled',
] as const;

export const PAYMENT_STATUSES = [
  'Unpaid',
  'Waiting Verification',
  'Verified',
  'Refunded',
] as const;

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) && amount > 0 ? Math.round(amount) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatRupiah(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return 'Hubungi Admin';
  }
  return formatCurrency(amount);
}

export function normalizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

export function isPlaceholderWhatsApp(raw: string): boolean {
  const normalized = normalizeWhatsAppNumber(raw);
  return !normalized || /^628?0{7,}$/.test(normalized);
}

export function isValidWhatsAppNumber(raw: string): boolean {
  const normalized = normalizeWhatsAppNumber(raw);
  return /^62\d{8,14}$/.test(normalized) || /^\d{10,15}$/.test(normalized);
}

export function calculateBookingTotal(
  unitPrice: number,
  quantity: number,
): number {
  const safePrice = Number.isFinite(unitPrice) && unitPrice > 0 ? unitPrice : 0;
  const safeQty = Number.isFinite(quantity) && quantity > 0 ? Math.floor(quantity) : 1;
  return Math.round(safePrice * safeQty);
}

export function formatDateYYYYMMDD(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
}

export function generateBookingCode(date: Date, existingCodes: string[]): string {
  const datePart = formatDateYYYYMMDD(date);
  const prefix = `TT-LJ-${datePart}-`;
  let maxSeq = 0;

  for (const code of existingCodes) {
    if (typeof code === 'string' && code.startsWith(prefix)) {
      const seqPart = Number.parseInt(code.slice(prefix.length), 10);
      if (Number.isFinite(seqPart) && seqPart > maxSeq) {
        maxSeq = seqPart;
      }
    }
  }

  let nextSeq = maxSeq + 1;
  let candidate = `${prefix}${String(nextSeq).padStart(4, '0')}`;
  const existingSet = new Set(existingCodes);
  while (existingSet.has(candidate)) {
    nextSeq += 1;
    candidate = `${prefix}${String(nextSeq).padStart(4, '0')}`;
  }
  return candidate;
}

export interface BookingValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateBookingInput(
  input: Partial<CreateBookingInput>,
  todayIsoDate?: string,
): BookingValidationResult {
  const errors: Record<string, string> = {};

  const name = (input.nama_pelanggan ?? '').trim();
  if (name.length < 2) {
    errors.nama_pelanggan = 'Nama lengkap minimal 2 karakter.';
  } else if (name.length > 100) {
    errors.nama_pelanggan = 'Nama lengkap maksimal 100 karakter.';
  }

  const wa = (input.whatsapp ?? '').trim();
  if (!wa) {
    errors.whatsapp = 'Nomor WhatsApp wajib diisi.';
  } else if (!isValidWhatsAppNumber(wa)) {
    errors.whatsapp = 'Masukkan nomor WhatsApp yang valid (contoh: 0812xxxxxxxx atau 62812xxxxxxxx).';
  }

  const email = (input.email ?? '').trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Format alamat email tidak valid.';
  }

  if (!input.id_produk || !input.id_produk.trim()) {
    errors.id_produk = 'Silakan pilih paket atau layanan terlebih dahulu.';
  }

  const allowedCategories: ServiceType[] = ['Paket Wisata', 'Rental', 'Adventure', 'Culinary'];
  if (!input.kategori || !allowedCategories.includes(input.kategori)) {
    errors.kategori = 'Jenis layanan tidak valid.';
  }

  const travelDate = (input.tanggal_perjalanan ?? '').trim();
  const minDate = todayIsoDate ?? new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(travelDate)) {
    errors.tanggal_perjalanan = 'Tanggal perjalanan wajib dipilih.';
  } else if (travelDate < minDate) {
    errors.tanggal_perjalanan = 'Tanggal perjalanan tidak boleh di masa lalu.';
  }

  const participants = Number(input.jumlah_peserta);
  if (!Number.isInteger(participants) || participants < 1 || participants > 200) {
    errors.jumlah_peserta = 'Jumlah peserta harus antara 1 sampai 200 orang.';
  }

  const quantity = Number(input.kuantitas);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
    errors.kuantitas = 'Kuantitas / jumlah unit harus antara 1 sampai 50.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function buildWhatsAppBookingUrl(
  adminWhatsApp: string,
  booking: Pick<
    BookingItem,
    | 'Nama_Pelanggan'
    | 'Kode_Booking'
    | 'Nama_Produk'
    | 'Kategori'
    | 'Tanggal_Perjalanan'
    | 'Jumlah_Peserta'
    | 'Kuantitas'
    | 'Total'
    | 'Permintaan_Khusus'
  >,
  businessName = 'Traveling Trip – Lancar Jaya',
): string {
  const normalizedAdmin = normalizeWhatsAppNumber(adminWhatsApp);
  const totalLabel = booking.Total > 0 ? formatRupiah(booking.Total) : 'Konfirmasi Admin';
  const lines = [
    `Halo Admin *${businessName}*,`,
    `Saya ingin mengonfirmasi reservasi berikut:`,
    '',
    `• *Kode Booking:* ${booking.Kode_Booking}`,
    `• *Nama Pelanggan:* ${booking.Nama_Pelanggan}`,
    `• *Layanan:* ${booking.Kategori} — ${booking.Nama_Produk}`,
    `• *Tanggal Perjalanan:* ${booking.Tanggal_Perjalanan}`,
    `• *Jumlah Peserta:* ${booking.Jumlah_Peserta} orang`,
    `• *Kuantitas / Unit:* ${booking.Kuantitas}`,
    `• *Estimasi Biaya:* ${totalLabel}`,
  ];
  if (booking.Permintaan_Khusus && booking.Permintaan_Khusus.trim()) {
    lines.push(`• *Permintaan Khusus:* ${booking.Permintaan_Khusus.trim()}`);
  }
  lines.push('', 'Mohon informasi ketersediaan jadwal dan instruksi pembayaran. Terima kasih.');

  const text = encodeURIComponent(lines.join('\n'));
  if (isPlaceholderWhatsApp(adminWhatsApp)) {
    return `https://wa.me/?text=${text}`;
  }
  return `https://wa.me/${normalizedAdmin}?text=${text}`;
}

export function sanitizeSafeUrl(raw: string): string | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/')) {
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizeHexColor(raw: string, fallback: string): string {
  const trimmed = (raw ?? '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : fallback;
}

export function computeDashboardStats(
  bookings: BookingItem[],
  packages: PackageItem[],
  rentals: RentalItem[],
  customers: CustomerItem[],
): DashboardStats {
  let pendingBookings = 0;
  let confirmedBookings = 0;
  let paidBookings = 0;
  let completedBookings = 0;
  let cancelledBookings = 0;
  let estimatedRevenue = 0;
  let verifiedRevenue = 0;

  const categoryMap = new Map<ServiceType, { count: number; revenue: number }>([
    ['Paket Wisata', { count: 0, revenue: 0 }],
    ['Rental', { count: 0, revenue: 0 }],
    ['Adventure', { count: 0, revenue: 0 }],
    ['Culinary', { count: 0, revenue: 0 }],
  ]);

  const monthMap = new Map<string, { count: number; revenue: number }>();

  for (const b of bookings) {
    switch (b.Status_Booking) {
      case 'Pending':
        pendingBookings += 1;
        break;
      case 'Confirmed':
      case 'Waiting Payment':
        confirmedBookings += 1;
        break;
      case 'Paid':
        paidBookings += 1;
        confirmedBookings += 1;
        break;
      case 'Completed':
        completedBookings += 1;
        break;
      case 'Cancelled':
        cancelledBookings += 1;
        break;
    }

    const total = Number.isFinite(b.Total) ? b.Total : 0;
    if (b.Status_Booking !== 'Cancelled') {
      estimatedRevenue += total;
    }
    if (b.Status_Pembayaran === 'Verified' || b.Status_Booking === 'Paid' || b.Status_Booking === 'Completed') {
      verifiedRevenue += total;
    }

    const catEntry = categoryMap.get(b.Kategori) ?? { count: 0, revenue: 0 };
    catEntry.count += 1;
    if (b.Status_Booking !== 'Cancelled') {
      catEntry.revenue += total;
    }
    categoryMap.set(b.Kategori, catEntry);

    const monthKey = (b.Tanggal_Booking || b.Tanggal_Perjalanan || '').slice(0, 7) || 'Lainnya';
    const monthEntry = monthMap.get(monthKey) ?? { count: 0, revenue: 0 };
    monthEntry.count += 1;
    if (b.Status_Booking !== 'Cancelled') {
      monthEntry.revenue += total;
    }
    monthMap.set(monthKey, monthEntry);
  }

  return {
    totalBookings: bookings.length,
    pendingBookings,
    confirmedBookings,
    paidBookings,
    completedBookings,
    cancelledBookings,
    totalCustomers: customers.length,
    activePackages: packages.filter((p) => p.Status === 'Aktif').length,
    activeRentals: rentals.filter((r) => r.Status === 'Aktif').length,
    estimatedRevenue,
    verifiedRevenue,
    bookingsByCategory: Array.from(categoryMap.entries()).map(([category, val]) => ({
      category,
      count: val.count,
      revenue: val.revenue,
    })),
    monthlyBookings: Array.from(monthMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, val]) => ({
        month,
        count: val.count,
        revenue: val.revenue,
      })),
  };
}
