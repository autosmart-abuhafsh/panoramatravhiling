import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppBookingUrl,
  calculateBookingTotal,
  computeDashboardStats,
  formatCurrency,
  formatRupiah,
  generateBookingCode,
  isPlaceholderWhatsApp,
  normalizeWhatsAppNumber,
  sanitizeSafeUrl,
  validateBookingInput,
} from './bookingLogic';
import type { BookingItem, CustomerItem, PackageItem, RentalItem } from './types';

test('generateBookingCode produces unique sequential TT-LJ-YYYYMMDD-0001 codes', () => {
  const d = new Date('2026-12-16T08:00:00Z');
  assert.equal(generateBookingCode(d, []), 'TT-LJ-20261216-0001');
  assert.equal(
    generateBookingCode(d, ['TT-LJ-20261216-0001', 'TT-LJ-20261216-0002']),
    'TT-LJ-20261216-0003',
  );
  // Even if 0002 was deleted, next sequence uses max + 1 without duplicate collision
  assert.equal(
    generateBookingCode(d, ['TT-LJ-20261216-0001', 'TT-LJ-20261216-0005']),
    'TT-LJ-20261216-0006',
  );
});

test('calculateBookingTotal, formatCurrency, and formatRupiah compute deterministic totals', () => {
  assert.equal(calculateBookingTotal(450000, 3), 1350000);
  assert.equal(calculateBookingTotal(0, 2), 0);
  assert.equal(formatRupiah(0), 'Hubungi Admin');
  assert.match(formatCurrency(0), /Rp\s?0/);
  assert.match(formatRupiah(450000), /450\.000/);
  assert.equal(isPlaceholderWhatsApp('6280000000000'), true);
  assert.equal(isPlaceholderWhatsApp('081234567890'), false);
});

test('normalizeWhatsAppNumber handles 08, 8, and +62 prefixes', () => {
  assert.equal(normalizeWhatsAppNumber('0812-3456-7890'), '6281234567890');
  assert.equal(normalizeWhatsAppNumber('+62 812 3456 7890'), '6281234567890');
  assert.equal(normalizeWhatsAppNumber('81234567890'), '6281234567890');
});

test('validateBookingInput rejects missing/invalid fields and accepts valid input', () => {
  const bad = validateBookingInput(
    {
      nama_pelanggan: 'A',
      whatsapp: '123',
      email: 'not-an-email',
      kategori: 'Paket Wisata',
      id_produk: '',
      tanggal_perjalanan: '2020-01-01',
      jumlah_peserta: 0,
      kuantitas: 0,
    },
    '2026-12-16',
  );
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.nama_pelanggan);
  assert.ok(bad.errors.whatsapp);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.id_produk);
  assert.ok(bad.errors.tanggal_perjalanan);

  const good = validateBookingInput(
    {
      nama_pelanggan: 'Raka Pratama',
      whatsapp: '081234567890',
      email: 'raka@example.com',
      kategori: 'Paket Wisata',
      id_produk: 'PKT-001',
      tanggal_perjalanan: '2026-12-25',
      jumlah_peserta: 4,
      kuantitas: 1,
    },
    '2026-12-16',
  );
  assert.equal(good.valid, true);
  assert.deepEqual(good.errors, {});
});

test('buildWhatsAppBookingUrl includes booking code, name, product, date, and cost', () => {
  const url = buildWhatsAppBookingUrl('081299998888', {
    Nama_Pelanggan: 'Dewi Lestari',
    Kode_Booking: 'TT-LJ-20261216-0001',
    Nama_Produk: 'Paket Wisata Bromo Sunrise Eksklusif',
    Kategori: 'Paket Wisata',
    Tanggal_Perjalanan: '2026-12-28',
    Jumlah_Peserta: 3,
    Kuantitas: 1,
    Total: 450000,
    Permintaan_Khusus: 'Jemput pagi',
  });
  assert.ok(url.startsWith('https://wa.me/6281299998888?text='));
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.match(decoded, /TT-LJ-20261216-0001/);
  assert.match(decoded, /Dewi Lestari/);
  assert.match(decoded, /Paket Wisata Bromo Sunrise Eksklusif/);
  assert.match(decoded, /2026-12-28/);
});

test('sanitizeSafeUrl blocks javascript and unsafe data URIs while allowing safe images and https', () => {
  assert.equal(sanitizeSafeUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeSafeUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(sanitizeSafeUrl('https://example.com/logo.png'), 'https://example.com/logo.png');
  assert.equal(sanitizeSafeUrl('/src/assets/images/hero.jpg'), '/src/assets/images/hero.jpg');
  assert.ok(sanitizeSafeUrl('data:image/png;base64,iVBORw0KGgo='));
});

test('computeDashboardStats aggregates revenue, statuses, and counts accurately', () => {
  const bookings: BookingItem[] = [
    {
      ID_Booking: 'B1',
      Kode_Booking: 'TT-LJ-20261216-0001',
      Tanggal_Booking: '2026-12-16T01:00:00Z',
      Nama_Pelanggan: 'A',
      WhatsApp: '628111111111',
      Email: '',
      ID_Produk: 'PKT-001',
      Nama_Produk: 'Bromo',
      Kategori: 'Paket Wisata',
      Sub_Kategori: 'Paket Wisata Bromo',
      Tanggal_Perjalanan: '2026-12-20',
      Jumlah_Peserta: 2,
      Kuantitas: 1,
      Harga: 450000,
      Total: 450000,
      Permintaan_Khusus: '',
      Catatan: '',
      Status_Booking: 'Pending',
      Status_Pembayaran: 'Unpaid',
      Updated_At: '2026-12-16T01:00:00Z',
    },
    {
      ID_Booking: 'B2',
      Kode_Booking: 'TT-LJ-20261216-0002',
      Tanggal_Booking: '2026-12-16T02:00:00Z',
      Nama_Pelanggan: 'B',
      WhatsApp: '628222222222',
      Email: '',
      ID_Produk: 'RNT-001',
      Nama_Produk: 'Jeep',
      Kategori: 'Rental',
      Sub_Kategori: 'Jeep Bromo',
      Tanggal_Perjalanan: '2026-12-21',
      Jumlah_Peserta: 4,
      Kuantitas: 1,
      Harga: 650000,
      Total: 650000,
      Permintaan_Khusus: '',
      Catatan: '',
      Status_Booking: 'Paid',
      Status_Pembayaran: 'Verified',
      Updated_At: '2026-12-16T02:00:00Z',
    },
    {
      ID_Booking: 'B3',
      Kode_Booking: 'TT-LJ-20261216-0003',
      Tanggal_Booking: '2026-12-16T03:00:00Z',
      Nama_Pelanggan: 'C',
      WhatsApp: '628333333333',
      Email: '',
      ID_Produk: 'RNT-001',
      Nama_Produk: 'Jeep',
      Kategori: 'Rental',
      Sub_Kategori: 'Jeep Bromo',
      Tanggal_Perjalanan: '2026-12-22',
      Jumlah_Peserta: 2,
      Kuantitas: 1,
      Harga: 650000,
      Total: 650000,
      Permintaan_Khusus: '',
      Catatan: '',
      Status_Booking: 'Cancelled',
      Status_Pembayaran: 'Unpaid',
      Updated_At: '2026-12-16T03:00:00Z',
    },
  ];
  const stats = computeDashboardStats(
    bookings,
    [{ Status: 'Aktif' } as PackageItem, { Status: 'Nonaktif' } as PackageItem],
    [{ Status: 'Aktif' } as RentalItem],
    [{ ID_Customer: 'C1' } as CustomerItem],
  );
  assert.equal(stats.totalBookings, 3);
  assert.equal(stats.pendingBookings, 1);
  assert.equal(stats.paidBookings, 1);
  assert.equal(stats.cancelledBookings, 1);
  assert.equal(stats.estimatedRevenue, 1100000);
  assert.equal(stats.verifiedRevenue, 650000);
  assert.equal(stats.activePackages, 1);
  assert.equal(stats.activeRentals, 1);
});
