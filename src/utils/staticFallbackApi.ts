import type {
  AdventureItem,
  BookingItem,
  BookingStatus,
  CreateBookingInput,
  CulinaryItem,
  CustomerItem,
  GalleryItem,
  PackageItem,
  PaymentStatus,
  PublicBootstrapData,
  RentalItem,
  TestimonialItem,
  WebsiteSettings,
} from '../shared/types';
import {
  calculateBookingTotal,
  computeDashboardStats,
  generateBookingCode,
  normalizeWhatsAppNumber,
  sanitizeHexColor,
  sanitizeSafeUrl,
  validateBookingInput,
} from '../shared/bookingLogic';
import { generateCodeGs, generateSetupGs } from '../shared/gasTemplates';
import { STATIC_FALLBACK_PUBLIC_DATA } from './staticFallbackData';
import type {
  AdminAuthStatus,
  AdminDashboardPayload,
  AdminUser,
  LoginStep1Response,
  PublicBookingStatusResult,
} from './api';

interface StaticAdminAccount {
  ID_Admin: string;
  Username: string;
  Password_Hash: string;
  Mfa_Hash: string;
  Pin_Hash: string;
  Nama_Admin: string;
  Role: 'Super Admin' | 'Admin';
}

interface StaticStoreSchema {
  settings: WebsiteSettings;
  packages: PackageItem[];
  rentals: RentalItem[];
  adventures: AdventureItem[];
  culinaries: CulinaryItem[];
  bookings: BookingItem[];
  customers: CustomerItem[];
  gallery: GalleryItem[];
  testimonials: TestimonialItem[];
  admin: StaticAdminAccount;
}

const STORAGE_KEY = 'panorama_trip_static_db_v1';

// Precomputed salted SHA-256 hashes (identical to setup.gs; zero plaintext credentials stored)
const DEFAULT_STATIC_ADMIN: StaticAdminAccount = {
  ID_Admin: 'ADM-001',
  Username: 'adminroyan',
  Password_Hash:
    'sha256$b89774fe3613a6ab$cb4e927be52118fe05234d809e9e47793b1e4e62e280196f2678c333a1e9728e',
  Mfa_Hash:
    'sha256$3065beb1ef3affde$eba743582292e716240c8f3f2e3761b5b5efefc1e75db8e7b2b2edd4c69a8af6',
  Pin_Hash:
    'sha256$b0946096840b9786$1e1ae301956a5155a34ec6c58e71327d8a6518a485bd6428db4592354686f0e9',
  Nama_Admin: 'Admin Royan (Panorama Trip)',
  Role: 'Super Admin',
};

// Strictly in-memory auth state for static hosting (never persisted to localStorage)
const staticMfaChallenges = new Map<
  string,
  { admin: StaticAdminAccount; attempts: number; expiresAt: number }
>();
const staticSessions = new Map<string, { admin: AdminUser; expiresAt: number }>();

function randomHex(bytesLen = 16): string {
  const arr = new Uint8Array(bytesLen);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < bytesLen; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Hex(message: string): Promise<string> {
  const encoded = new TextEncoder().encode(message);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuf = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  throw new Error('WebCrypto API tidak tersedia pada browser ini.');
}

async function hashSecretStatic(plain: string): Promise<string> {
  const salt = randomHex(8);
  const digest = await sha256Hex(`${salt}:${plain}`);
  return `sha256$${salt}$${digest}`;
}

async function verifySecretStatic(plain: string, storedHash: string): Promise<boolean> {
  if (!storedHash || !storedHash.startsWith('sha256$')) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  const actualHex = await sha256Hex(`${salt}:${plain}`);
  if (actualHex.length !== expectedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < actualHex.length; i++) {
    diff |= actualHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  }
  return diff === 0;
}

function createInitialStore(): StaticStoreSchema {
  return {
    settings: { ...STATIC_FALLBACK_PUBLIC_DATA.settings },
    packages: [...STATIC_FALLBACK_PUBLIC_DATA.packages],
    rentals: [...STATIC_FALLBACK_PUBLIC_DATA.rentals],
    adventures: [...STATIC_FALLBACK_PUBLIC_DATA.adventures],
    culinaries: [...STATIC_FALLBACK_PUBLIC_DATA.culinaries],
    bookings: [],
    customers: [],
    gallery: [...STATIC_FALLBACK_PUBLIC_DATA.gallery],
    testimonials: [...STATIC_FALLBACK_PUBLIC_DATA.testimonials],
    admin: { ...DEFAULT_STATIC_ADMIN },
  };
}

function readStore(): StaticStoreSchema {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createInitialStore();
      writeStore(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw) as Partial<StaticStoreSchema>;
    const defaults = createInitialStore();
    const mergedSettings: WebsiteSettings = {
      ...defaults.settings,
      ...(parsed.settings || {}),
    };
    if (mergedSettings.business_name.toLowerCase() === 'panoramatrip') {
      mergedSettings.business_name = 'Panorama Trip';
    }
    return {
      settings: mergedSettings,
      packages: Array.isArray(parsed.packages) ? parsed.packages : defaults.packages,
      rentals: Array.isArray(parsed.rentals) ? parsed.rentals : defaults.rentals,
      adventures: Array.isArray(parsed.adventures) ? parsed.adventures : defaults.adventures,
      culinaries: Array.isArray(parsed.culinaries) ? parsed.culinaries : defaults.culinaries,
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      gallery: Array.isArray(parsed.gallery) ? parsed.gallery : defaults.gallery,
      testimonials: Array.isArray(parsed.testimonials) ? parsed.testimonials : [],
      admin: parsed.admin?.Password_Hash ? parsed.admin : defaults.admin,
    };
  } catch {
    return createInitialStore();
  }
}

function writeStore(store: StaticStoreSchema): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function syncCustomers(store: StaticStoreSchema): void {
  const byWa = new Map<string, CustomerItem>();
  let counter = 0;
  for (const b of store.bookings) {
    let customer = byWa.get(b.WhatsApp);
    if (!customer) {
      counter += 1;
      customer = {
        ID_Customer: `CST-${String(counter).padStart(4, '0')}`,
        Nama: b.Nama_Pelanggan,
        WhatsApp: b.WhatsApp,
        Email: b.Email,
        Total_Booking: 0,
        Total_Transaksi: 0,
        Last_Booking: b.Tanggal_Booking,
      };
      byWa.set(b.WhatsApp, customer);
    } else {
      customer.Nama = b.Nama_Pelanggan || customer.Nama;
      if (b.Email) customer.Email = b.Email;
    }
    customer.Total_Booking += 1;
    if (b.Status_Booking !== 'Cancelled') {
      customer.Total_Transaksi += b.Total;
    }
    if (!customer.Last_Booking || b.Tanggal_Booking > customer.Last_Booking) {
      customer.Last_Booking = b.Tanggal_Booking;
    }
  }
  store.customers = Array.from(byWa.values()).sort((a, b) =>
    (b.Last_Booking || '').localeCompare(a.Last_Booking || ''),
  );
}

function requireStaticSession(token: string): AdminUser {
  const sess = staticSessions.get(token);
  if (!sess || sess.expiresAt < Date.now()) {
    staticSessions.delete(token);
    const err = new Error('Sesi berakhir atau tidak terautentikasi.') as Error & { status?: number };
    err.status = 401;
    throw err;
  }
  return sess.admin;
}

export function isValidGasUrlClient(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.hostname === 'script.google.com' && parsed.pathname.startsWith('/macros/s/')) {
      return parsed.toString();
    }
    if (parsed.hostname === 'script.googleusercontent.com' && parsed.pathname.startsWith('/macros/')) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export const staticFallbackApi = {
  getPublicBootstrap(): PublicBootstrapData {
    const store = readStore();
    return {
      settings: store.settings,
      packages: store.packages.filter((p) => p.Status === 'Aktif'),
      rentals: store.rentals.filter((r) => r.Status === 'Aktif'),
      adventures: store.adventures.filter((a) => a.Status === 'Aktif'),
      culinaries: store.culinaries.filter((c) => c.Status === 'Aktif'),
      gallery: store.gallery
        .filter((g) => g.Status === 'Aktif')
        .sort((a, b) => a.Urutan - b.Urutan),
      testimonials: store.testimonials.filter((t) => t.Status === 'Aktif'),
    };
  },

  createBooking(payload: CreateBookingInput): { booking: BookingItem } {
    const validation = validateBookingInput(payload);
    if (!validation.valid) {
      const firstErr = Object.values(validation.errors)[0] || 'Data pemesanan tidak valid.';
      const err = new Error(firstErr) as Error & { fieldErrors?: Record<string, string> };
      err.fieldErrors = validation.errors;
      throw err;
    }

    const store = readStore();
    let productName = '';
    let subCategory = '';
    let unitPrice = 0;

    if (payload.kategori === 'Paket Wisata') {
      const pkg = store.packages.find((p) => p.ID_Paket === payload.id_produk && p.Status === 'Aktif');
      if (!pkg) throw new Error('Paket wisata tidak ditemukan.');
      productName = pkg.Nama_Paket;
      subCategory = pkg.Kategori;
      unitPrice = pkg.Harga;
    } else if (payload.kategori === 'Rental') {
      const rnt = store.rentals.find((r) => r.ID_Rental === payload.id_produk && r.Status === 'Aktif');
      if (!rnt) throw new Error('Unit rental tidak ditemukan.');
      const used = store.bookings
        .filter(
          (b) =>
            b.ID_Produk === rnt.ID_Rental &&
            b.Tanggal_Perjalanan === payload.tanggal_perjalanan &&
            b.Status_Booking !== 'Cancelled',
        )
        .reduce((sum, b) => sum + b.Kuantitas, 0);
      const remaining = rnt.Jumlah_Unit - used;
      if (payload.kuantitas > remaining) {
        throw new Error(
          remaining <= 0
            ? `Seluruh unit ${rnt.Nama_Produk} pada tanggal ${payload.tanggal_perjalanan} sudah terpesan.`
            : `Ketersediaan unit ${rnt.Nama_Produk} tersisa ${remaining} unit.`,
        );
      }
      productName = rnt.Nama_Produk;
      subCategory = rnt.Kategori;
      unitPrice = rnt.Harga;
    } else if (payload.kategori === 'Adventure') {
      const adv = store.adventures.find((a) => a.ID_Adventure === payload.id_produk && a.Status === 'Aktif');
      if (!adv) throw new Error('Aktivitas adventure tidak ditemukan.');
      productName = adv.Nama_Aktivitas;
      subCategory = adv.Tingkat_Kesulitan;
      unitPrice = adv.Harga;
    } else {
      const cul = store.culinaries.find((c) => c.ID_Culinary === payload.id_produk && c.Status === 'Aktif');
      if (!cul) throw new Error('Destinasi kuliner tidak ditemukan.');
      productName = cul.Nama_Destinasi;
      subCategory = 'Wisata Kuliner';
      unitPrice = cul.Estimasi_Harga;
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const code = generateBookingCode(
      now,
      store.bookings.map((b) => b.Kode_Booking),
    );

    const newBooking: BookingItem = {
      ID_Booking: `BKG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      Kode_Booking: code,
      Tanggal_Booking: nowIso,
      Nama_Pelanggan: payload.nama_pelanggan.trim(),
      WhatsApp: normalizeWhatsAppNumber(payload.whatsapp),
      Email: (payload.email ?? '').trim(),
      ID_Produk: payload.id_produk,
      Nama_Produk: productName,
      Kategori: payload.kategori,
      Sub_Kategori: subCategory,
      Tanggal_Perjalanan: payload.tanggal_perjalanan,
      Jumlah_Peserta: Number(payload.jumlah_peserta),
      Kuantitas: Number(payload.kuantitas),
      Harga: unitPrice,
      Total: calculateBookingTotal(unitPrice, payload.kuantitas),
      Permintaan_Khusus: (payload.permintaan_khusus ?? '').trim(),
      Catatan: (payload.catatan ?? '').trim(),
      Status_Booking: 'Pending',
      Status_Pembayaran: 'Unpaid',
      Updated_At: nowIso,
    };

    store.bookings.unshift(newBooking);
    syncCustomers(store);
    writeStore(store);
    return { booking: newBooking };
  },

  lookupBookingByCode(code: string): { booking: PublicBookingStatusResult } {
    const clean = code.trim().toUpperCase();
    const store = readStore();
    const b = store.bookings.find((item) => item.Kode_Booking.toUpperCase() === clean);
    if (!b) throw new Error('Kode booking tidak ditemukan.');
    const wa = b.WhatsApp || '';
    return {
      booking: {
        Kode_Booking: b.Kode_Booking,
        Tanggal_Booking: b.Tanggal_Booking,
        Nama_Pelanggan: b.Nama_Pelanggan,
        WhatsApp_Masked: wa.length > 6 ? `${wa.slice(0, 4)}****${wa.slice(-3)}` : '****',
        Nama_Produk: b.Nama_Produk,
        Kategori: b.Kategori,
        Sub_Kategori: b.Sub_Kategori,
        Tanggal_Perjalanan: b.Tanggal_Perjalanan,
        Jumlah_Peserta: b.Jumlah_Peserta,
        Kuantitas: b.Kuantitas,
        Harga: b.Harga,
        Total: b.Total,
        Status_Booking: b.Status_Booking,
        Status_Pembayaran: b.Status_Pembayaran,
        Updated_At: b.Updated_At,
      },
    };
  },

  getAdminAuthStatus(token?: string | null): AdminAuthStatus {
    const sess = token ? staticSessions.get(token) : undefined;
    const valid = Boolean(sess && sess.expiresAt >= Date.now());
    return {
      needsSetup: false,
      usesEnvOverride: false,
      authenticated: valid,
      admin: valid && sess ? sess.admin : null,
    };
  },

  async loginAdmin(payload: { username: string; password: string }): Promise<LoginStep1Response> {
    const store = readStore();
    const user = payload.username.trim().toLowerCase();
    const passOk =
      user === store.admin.Username.toLowerCase() &&
      (await verifySecretStatic(payload.password, store.admin.Password_Hash));
    if (!passOk) {
      throw new Error('ID Admin atau password tidak sesuai.');
    }
    const challengeToken = `st-mfa-${randomHex(16)}`;
    staticMfaChallenges.set(challengeToken, {
      admin: store.admin,
      attempts: 0,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });
    return {
      mfaRequired: true,
      challengeToken,
      adminPreview: {
        Username: store.admin.Username,
        Nama_Admin: store.admin.Nama_Admin,
      },
    };
  },

  async verifyMfa(payload: {
    challengeToken: string;
    mfaCode: string;
    pinCode: string;
  }): Promise<{ token: string; admin: AdminUser }> {
    const ch = staticMfaChallenges.get(payload.challengeToken);
    if (!ch || ch.expiresAt < Date.now()) {
      staticMfaChallenges.delete(payload.challengeToken);
      throw new Error('Sesi verifikasi MFA telah kedaluwarsa. Silakan login ulang.');
    }
    const mfaOk = await verifySecretStatic(payload.mfaCode.trim(), ch.admin.Mfa_Hash);
    const pinOk = await verifySecretStatic(payload.pinCode.trim(), ch.admin.Pin_Hash);
    if (!mfaOk || !pinOk) {
      ch.attempts += 1;
      const remaining = Math.max(0, 5 - ch.attempts);
      if (remaining === 0) {
        staticMfaChallenges.delete(payload.challengeToken);
        throw new Error('Percobaan MFA terlalu banyak. Sesi terkunci, silakan login ulang.');
      }
      throw new Error(`MFA Security Password atau Kode PIN salah. Sisa percobaan: ${remaining}.`);
    }
    staticMfaChallenges.delete(payload.challengeToken);
    const token = `st-sess-${randomHex(24)}`;
    const admin: AdminUser = {
      ID_Admin: ch.admin.ID_Admin,
      Username: ch.admin.Username,
      Nama_Admin: ch.admin.Nama_Admin,
      Role: ch.admin.Role,
    };
    staticSessions.set(token, { admin, expiresAt: Date.now() + 6 * 60 * 60 * 1000 });
    return { token, admin };
  },

  async updateAdminCredentials(
    token: string,
    payload: { currentPin: string; newPassword?: string; newMfa?: string; newPin?: string },
  ): Promise<{ success: boolean }> {
    requireStaticSession(token);
    const store = readStore();
    const pinOk = await verifySecretStatic(payload.currentPin.trim(), store.admin.Pin_Hash);
    if (!pinOk) throw new Error('Kode PIN saat ini tidak sesuai.');
    if (payload.newPassword && payload.newPassword.length >= 8) {
      store.admin.Password_Hash = await hashSecretStatic(payload.newPassword);
    }
    if (payload.newMfa && payload.newMfa.length >= 6) {
      store.admin.Mfa_Hash = await hashSecretStatic(payload.newMfa);
    }
    if (payload.newPin && payload.newPin.length >= 6) {
      store.admin.Pin_Hash = await hashSecretStatic(payload.newPin);
    }
    writeStore(store);
    return { success: true };
  },

  logoutAdmin(token: string): { success: boolean } {
    staticSessions.delete(token);
    return { success: true };
  },

  getAdminDashboard(token: string): AdminDashboardPayload {
    requireStaticSession(token);
    const store = readStore();
    return {
      stats: computeDashboardStats(
        store.bookings,
        store.packages,
        store.rentals,
        store.customers,
      ),
      settings: store.settings,
      packages: store.packages,
      rentals: store.rentals,
      adventures: store.adventures,
      culinaries: store.culinaries,
      bookings: store.bookings,
      customers: store.customers,
      gallery: store.gallery,
      testimonials: store.testimonials,
    };
  },

  updateSettings(token: string, partial: Partial<WebsiteSettings>): { settings: WebsiteSettings } {
    requireStaticSession(token);
    const store = readStore();
    const next: WebsiteSettings = {
      ...store.settings,
      ...partial,
      brand_primary_color: sanitizeHexColor(
        partial.brand_primary_color ?? store.settings.brand_primary_color,
        '#163A2B',
      ),
      brand_accent_color: sanitizeHexColor(
        partial.brand_accent_color ?? store.settings.brand_accent_color,
        '#D96B27',
      ),
      updated_at: new Date().toISOString(),
    };
    if (partial.gas_webapp_url !== undefined) {
      const safeGas = isValidGasUrlClient(String(partial.gas_webapp_url));
      if (safeGas === null) {
        throw new Error(
          'URL Google Apps Script tidak valid. Gunakan https://script.google.com/macros/s/.../exec.',
        );
      }
      next.gas_webapp_url = safeGas;
      try {
        if (safeGas) localStorage.setItem('panoramatrip_gas_url', safeGas);
        else localStorage.removeItem('panoramatrip_gas_url');
      } catch {
        // ignore
      }
    }
    if (partial.whatsapp_number !== undefined) {
      next.whatsapp_number = normalizeWhatsAppNumber(partial.whatsapp_number) || store.settings.whatsapp_number;
    }
    store.settings = next;
    writeStore(store);
    return { settings: next };
  },

  updateBooking(
    token: string,
    id: string,
    patch: Record<string, unknown>,
  ): { booking: BookingItem } {
    requireStaticSession(token);
    const store = readStore();
    const idx = store.bookings.findIndex((b) => b.ID_Booking === id);
    if (idx === -1) throw new Error('Data booking tidak ditemukan.');
    const cur = store.bookings[idx];
    const nextQty =
      patch.Kuantitas !== undefined ? Math.max(1, Math.floor(Number(patch.Kuantitas))) : cur.Kuantitas;
    const nextStatus = (patch.Status_Booking as BookingStatus | undefined) ?? cur.Status_Booking;
    const updated: BookingItem = {
      ...cur,
      Status_Booking: nextStatus,
      Status_Pembayaran:
        (patch.Status_Pembayaran as PaymentStatus | undefined) ??
        (nextStatus === 'Paid' ? 'Verified' : cur.Status_Pembayaran),
      Tanggal_Perjalanan: (patch.Tanggal_Perjalanan as string | undefined) ?? cur.Tanggal_Perjalanan,
      Jumlah_Peserta:
        patch.Jumlah_Peserta !== undefined
          ? Math.max(1, Math.floor(Number(patch.Jumlah_Peserta)))
          : cur.Jumlah_Peserta,
      Kuantitas: nextQty,
      Total: calculateBookingTotal(cur.Harga, nextQty),
      Permintaan_Khusus: (patch.Permintaan_Khusus as string | undefined) ?? cur.Permintaan_Khusus,
      Catatan: (patch.Catatan as string | undefined) ?? cur.Catatan,
      Updated_At: new Date().toISOString(),
    };
    store.bookings[idx] = updated;
    syncCustomers(store);
    writeStore(store);
    return { booking: updated };
  },

  deleteBooking(token: string, id: string): { success: boolean } {
    requireStaticSession(token);
    const store = readStore();
    store.bookings = store.bookings.filter((b) => b.ID_Booking !== id);
    syncCustomers(store);
    writeStore(store);
    return { success: true };
  },

  savePackage(token: string, item: Partial<PackageItem>): { item: PackageItem } {
    requireStaticSession(token);
    const store = readStore();
    const safeImg = sanitizeSafeUrl(item.Image_URL || '');
    if (safeImg === null) throw new Error('URL gambar paket tidak valid.');
    if (item.ID_Paket) {
      const idx = store.packages.findIndex((p) => p.ID_Paket === item.ID_Paket);
      if (idx === -1) throw new Error('Paket tidak ditemukan.');
      const updated: PackageItem = {
        ...store.packages[idx],
        ...item,
        Harga: Math.max(0, Number(item.Harga) || 0),
        Image_URL: safeImg || store.packages[idx].Image_URL,
      };
      store.packages[idx] = updated;
      writeStore(store);
      return { item: updated };
    }
    const created: PackageItem = {
      ID_Paket: `PKT-${String(store.packages.length + 1).padStart(3, '0')}-${Date.now().toString().slice(-3)}`,
      Nama_Paket: item.Nama_Paket || 'Paket Baru',
      Kategori: item.Kategori || 'Paket Wisata Bromo',
      Deskripsi: item.Deskripsi || '',
      Destinasi: item.Destinasi || '',
      Harga: Math.max(0, Number(item.Harga) || 0),
      Durasi: item.Durasi || '1 Hari',
      Kapasitas: item.Kapasitas || '1 – 5 Orang',
      Fasilitas: item.Fasilitas || '',
      Include: item.Include || '',
      Exclude: item.Exclude || '',
      Bonus: item.Bonus || '',
      Image_URL: safeImg || '/src/assets/images/hero_bromo_sunrise_1797411867938.jpg',
      Featured: Boolean(item.Featured),
      Status: item.Status || 'Aktif',
      Created_At: new Date().toISOString(),
    };
    store.packages.unshift(created);
    writeStore(store);
    return { item: created };
  },

  deletePackage(token: string, id: string): { success: boolean } {
    requireStaticSession(token);
    const store = readStore();
    store.packages = store.packages.filter((p) => p.ID_Paket !== id);
    writeStore(store);
    return { success: true };
  },

  saveRental(token: string, item: Partial<RentalItem>): { item: RentalItem } {
    requireStaticSession(token);
    const store = readStore();
    const safeImg = sanitizeSafeUrl(item.Image_URL || '');
    if (safeImg === null) throw new Error('URL gambar rental tidak valid.');
    if (item.ID_Rental) {
      const idx = store.rentals.findIndex((r) => r.ID_Rental === item.ID_Rental);
      if (idx === -1) throw new Error('Unit rental tidak ditemukan.');
      const updated: RentalItem = {
        ...store.rentals[idx],
        ...item,
        Harga: Math.max(0, Number(item.Harga) || 0),
        Jumlah_Unit: Math.max(0, Math.floor(Number(item.Jumlah_Unit) || 0)),
        Image_URL: safeImg || store.rentals[idx].Image_URL,
      };
      store.rentals[idx] = updated;
      writeStore(store);
      return { item: updated };
    }
    const created: RentalItem = {
      ID_Rental: `RNT-${String(store.rentals.length + 1).padStart(3, '0')}-${Date.now().toString().slice(-3)}`,
      Nama_Produk: item.Nama_Produk || 'Unit Baru',
      Kategori: item.Kategori || 'Jeep Bromo',
      Deskripsi: item.Deskripsi || '',
      Spesifikasi: item.Spesifikasi || '',
      Fasilitas: item.Fasilitas || '',
      Harga: Math.max(0, Number(item.Harga) || 0),
      Durasi: item.Durasi || 'Per Hari',
      Kapasitas: item.Kapasitas || '1 Orang',
      Jumlah_Unit: Math.max(0, Math.floor(Number(item.Jumlah_Unit) || 1)),
      Image_URL: safeImg || '/src/assets/images/jeep_bromo_adventure_1797411872060.jpg',
      Status: item.Status || 'Aktif',
    };
    store.rentals.unshift(created);
    writeStore(store);
    return { item: created };
  },

  deleteRental(token: string, id: string): { success: boolean } {
    requireStaticSession(token);
    const store = readStore();
    store.rentals = store.rentals.filter((r) => r.ID_Rental !== id);
    writeStore(store);
    return { success: true };
  },

  saveAdventure(token: string, item: Partial<AdventureItem>): { item: AdventureItem } {
    requireStaticSession(token);
    const store = readStore();
    const safeImg = sanitizeSafeUrl(item.Image_URL || '');
    if (safeImg === null) throw new Error('URL gambar adventure tidak valid.');
    if (item.ID_Adventure) {
      const idx = store.adventures.findIndex((a) => a.ID_Adventure === item.ID_Adventure);
      if (idx === -1) throw new Error('Aktivitas tidak ditemukan.');
      const updated: AdventureItem = {
        ...store.adventures[idx],
        ...item,
        Harga: Math.max(0, Number(item.Harga) || 0),
        Image_URL: safeImg || store.adventures[idx].Image_URL,
      };
      store.adventures[idx] = updated;
      writeStore(store);
      return { item: updated };
    }
    const created: AdventureItem = {
      ID_Adventure: `ADV-${String(store.adventures.length + 1).padStart(3, '0')}-${Date.now().toString().slice(-3)}`,
      Nama_Aktivitas: item.Nama_Aktivitas || 'Aktivitas Baru',
      Lokasi: item.Lokasi || '',
      Deskripsi: item.Deskripsi || '',
      Durasi: item.Durasi || '4 Jam',
      Harga: Math.max(0, Number(item.Harga) || 0),
      Tingkat_Kesulitan: item.Tingkat_Kesulitan || 'Pemula',
      Fasilitas: item.Fasilitas || '',
      Persyaratan: item.Persyaratan || '',
      Image_URL: safeImg || '/src/assets/images/hiking_mountain_trail_1797411869676.jpg',
      Status: item.Status || 'Aktif',
    };
    store.adventures.unshift(created);
    writeStore(store);
    return { item: created };
  },

  deleteAdventure(token: string, id: string): { success: boolean } {
    requireStaticSession(token);
    const store = readStore();
    store.adventures = store.adventures.filter((a) => a.ID_Adventure !== id);
    writeStore(store);
    return { success: true };
  },

  saveCulinary(token: string, item: Partial<CulinaryItem>): { item: CulinaryItem } {
    requireStaticSession(token);
    const store = readStore();
    const safeImg = sanitizeSafeUrl(item.Image_URL || '');
    if (safeImg === null) throw new Error('URL gambar kuliner tidak valid.');
    if (item.ID_Culinary) {
      const idx = store.culinaries.findIndex((c) => c.ID_Culinary === item.ID_Culinary);
      if (idx === -1) throw new Error('Destinasi kuliner tidak ditemukan.');
      const updated: CulinaryItem = {
        ...store.culinaries[idx],
        ...item,
        Estimasi_Harga: Math.max(0, Number(item.Estimasi_Harga) || 0),
        Image_URL: safeImg || store.culinaries[idx].Image_URL,
      };
      store.culinaries[idx] = updated;
      writeStore(store);
      return { item: updated };
    }
    const created: CulinaryItem = {
      ID_Culinary: `CUL-${String(store.culinaries.length + 1).padStart(3, '0')}-${Date.now().toString().slice(-3)}`,
      Nama_Destinasi: item.Nama_Destinasi || 'Kuliner Baru',
      Lokasi: item.Lokasi || '',
      Deskripsi: item.Deskripsi || '',
      Rekomendasi_Menu: item.Rekomendasi_Menu || '',
      Estimasi_Harga: Math.max(0, Number(item.Estimasi_Harga) || 0),
      Image_URL: safeImg || '/src/assets/images/culinary_east_java_1797411870891.jpg',
      Status: item.Status || 'Aktif',
    };
    store.culinaries.unshift(created);
    writeStore(store);
    return { item: created };
  },

  deleteCulinary(token: string, id: string): { success: boolean } {
    requireStaticSession(token);
    const store = readStore();
    store.culinaries = store.culinaries.filter((c) => c.ID_Culinary !== id);
    writeStore(store);
    return { success: true };
  },

  saveGallery(token: string, item: Partial<GalleryItem>): { item: GalleryItem } {
    requireStaticSession(token);
    const store = readStore();
    const safeImg = sanitizeSafeUrl(item.Image_URL || '');
    if (!safeImg) throw new Error('URL atau unggahan gambar galeri wajib valid.');
    if (item.ID_Gallery) {
      const idx = store.gallery.findIndex((g) => g.ID_Gallery === item.ID_Gallery);
      if (idx === -1) throw new Error('Foto galeri tidak ditemukan.');
      const updated: GalleryItem = {
        ...store.gallery[idx],
        ...item,
        Urutan: Math.max(1, Math.floor(Number(item.Urutan) || 1)),
        Image_URL: safeImg,
      };
      store.gallery[idx] = updated;
      writeStore(store);
      return { item: updated };
    }
    const created: GalleryItem = {
      ID_Gallery: `GAL-${String(store.gallery.length + 1).padStart(3, '0')}-${Date.now().toString().slice(-3)}`,
      Judul: item.Judul || 'Foto Baru',
      Kategori: item.Kategori || 'Panorama Bromo',
      Deskripsi: item.Deskripsi || '',
      Image_URL: safeImg,
      Urutan: Math.max(1, Math.floor(Number(item.Urutan) || store.gallery.length + 1)),
      Status: item.Status || 'Aktif',
    };
    store.gallery.push(created);
    writeStore(store);
    return { item: created };
  },

  deleteGallery(token: string, id: string): { success: boolean } {
    requireStaticSession(token);
    const store = readStore();
    store.gallery = store.gallery.filter((g) => g.ID_Gallery !== id);
    writeStore(store);
    return { success: true };
  },

  saveTestimonial(token: string, item: Partial<TestimonialItem>): { item: TestimonialItem } {
    requireStaticSession(token);
    const store = readStore();
    const created: TestimonialItem = {
      ID_Testimoni: item.ID_Testimoni || `TST-${Date.now().toString().slice(-5)}`,
      Nama: item.Nama || '',
      Asal: item.Asal || '',
      Layanan: item.Layanan || '',
      Ulasan: item.Ulasan || '',
      Tanggal: item.Tanggal || new Date().toISOString().slice(0, 10),
      Status: item.Status || 'Aktif',
    };
    store.testimonials.unshift(created);
    writeStore(store);
    return { item: created };
  },

  deleteTestimonial(token: string, id: string): { success: boolean } {
    requireStaticSession(token);
    const store = readStore();
    store.testimonials = store.testimonials.filter((t) => t.ID_Testimoni !== id);
    writeStore(store);
    return { success: true };
  },

  runSafeMigration(token: string) {
    requireStaticSession(token);
    const store = readStore();
    writeStore(store);
    return {
      result: {
        createdTables: [],
        preservedBookings: store.bookings.length,
        preservedCustomers: store.customers.length,
      },
    };
  },

  getGasExport(token: string): { files: Record<'setup.gs' | 'code.gs', string> } {
    requireStaticSession(token);
    return {
      files: {
        'setup.gs': generateSetupGs(),
        'code.gs': generateCodeGs(),
      },
    };
  },

  async testGasConnection(token: string, url: string) {
    requireStaticSession(token);
    const safeUrl = isValidGasUrlClient(url);
    if (!safeUrl) {
      throw new Error('URL Apps Script tidak valid. Gunakan https://script.google.com/macros/s/.../exec.');
    }
    const resp = await fetch(`${safeUrl}${safeUrl.includes('?') ? '&' : '?'}action=ping`);
    const data = await resp.json();
    if (!resp.ok || data.error) throw new Error(data.error || 'Gagal terhubung ke Apps Script.');
    return { ok: true, remote: data };
  },

  async syncToGas(token: string, url: string) {
    requireStaticSession(token);
    const safeUrl = isValidGasUrlClient(url);
    if (!safeUrl) {
      throw new Error('URL Apps Script tidak valid. Gunakan https://script.google.com/macros/s/.../exec.');
    }
    const store = readStore();
    const resp = await fetch(safeUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'syncSnapshot',
        snapshot: {
          settings: store.settings,
          packages: store.packages,
          rentals: store.rentals,
          adventures: store.adventures,
          culinaries: store.culinaries,
          bookings: store.bookings,
          customers: store.customers,
          gallery: store.gallery,
          testimonials: store.testimonials,
        },
      }),
    });
    const data = await resp.json();
    if (!resp.ok || data.error) throw new Error(data.error || 'Sinkronisasi ke Apps Script gagal.');
    return { ok: true, result: data };
  },
};
