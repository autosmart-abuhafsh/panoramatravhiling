import type {
  AdventureItem,
  BookingItem,
  CreateBookingInput,
  CulinaryItem,
  CustomerItem,
  DashboardStats,
  GalleryItem,
  PackageItem,
  PublicBootstrapData,
  RentalItem,
  TestimonialItem,
  WebsiteSettings,
} from '../shared/types';
import { computeDashboardStats } from '../shared/bookingLogic';
import { STATIC_FALLBACK_PUBLIC_DATA } from './staticFallbackData';
import { staticFallbackApi } from './staticFallbackApi';

export interface AdminUser {
  ID_Admin: string;
  Username: string;
  Nama_Admin: string;
  Role: 'Super Admin' | 'Admin';
}

export interface AdminAuthStatus {
  needsSetup: boolean;
  usesEnvOverride: boolean;
  authenticated: boolean;
  admin: AdminUser | null;
}

export interface LoginStep1Response {
  mfaRequired: boolean;
  challengeToken: string;
  adminPreview: {
    Username: string;
    Nama_Admin: string;
  };
}

export interface AdminDashboardPayload {
  stats: DashboardStats;
  settings: WebsiteSettings;
  packages: PackageItem[];
  rentals: RentalItem[];
  adventures: AdventureItem[];
  culinaries: CulinaryItem[];
  bookings: BookingItem[];
  customers: CustomerItem[];
  gallery: GalleryItem[];
  testimonials: TestimonialItem[];
}

export interface PublicBookingStatusResult {
  Kode_Booking: string;
  Tanggal_Booking: string;
  Nama_Pelanggan: string;
  WhatsApp_Masked: string;
  Nama_Produk: string;
  Kategori: string;
  Sub_Kategori: string;
  Tanggal_Perjalanan: string;
  Jumlah_Peserta: number;
  Kuantitas: number;
  Harga: number;
  Total: number;
  Status_Booking: string;
  Status_Pembayaran: string;
  Updated_At: string;
}

function getConfiguredGasEndpoint(): string {
  const envUrl = (import.meta.env.VITE_GAS_WEBAPP_URL as string | undefined)?.trim() || '';
  if (envUrl.startsWith('https://script.google.com/macros/s/')) return envUrl;
  try {
    const saved = localStorage.getItem('panoramatrip_gas_url') || '';
    if (saved.startsWith('https://script.google.com/macros/s/')) return saved;
  } catch {
    // ignore storage errors
  }
  return '';
}

async function requestGasPost<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  const gasUrl = getConfiguredGasEndpoint();
  if (!gasUrl) {
    throw new Error('Server API belum terhubung. Atur Google Apps Script Web App URL di Dashboard Admin.');
  }
  const resp = await fetch(gasUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, ...payload }),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || data.error) {
    throw new Error(data.error || `Google Apps Script gagal (${resp.status}).`);
  }
  return data as T;
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  let response: Response;
  try {
    response = await fetch(url, { ...options, headers });
  } catch {
    const err = new Error('Backend Express tidak tersedia.') as Error & { staticHost?: boolean };
    err.staticHost = true;
    throw err;
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const err = new Error(`Backend Express tidak tersedia (${response.status}).`) as Error & {
      status?: number;
      staticHost?: boolean;
    };
    err.status = response.status;
    err.staticHost = true;
    throw err;
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || `Permintaan gagal (${response.status}).`) as Error & {
      status?: number;
      fieldErrors?: Record<string, string>;
    };
    err.status = response.status;
    err.fieldErrors = data.fieldErrors;
    throw err;
  }
  return data as T;
}

function isStaticHostError(err: unknown): boolean {
  return Boolean((err as { staticHost?: boolean } | null)?.staticHost);
}

async function withStaticFallback<T>(
  expressCall: () => Promise<T>,
  staticCall: () => Promise<T> | T,
): Promise<T> {
  try {
    return await expressCall();
  } catch (err) {
    if (isStaticHostError(err)) {
      return await staticCall();
    }
    throw err;
  }
}

export const api = {
  getPublicBootstrap: async (): Promise<PublicBootstrapData> => {
    return withStaticFallback(
      () => requestJson<PublicBootstrapData>('/api/public/bootstrap'),
      async () => {
        const gasUrl = getConfiguredGasEndpoint();
        if (gasUrl) {
          try {
            const resp = await fetch(`${gasUrl}${gasUrl.includes('?') ? '&' : '?'}action=bootstrap`);
            const data = await resp.json();
            if (data && data.settings) {
              return {
                ...STATIC_FALLBACK_PUBLIC_DATA,
                ...data,
                settings: { ...STATIC_FALLBACK_PUBLIC_DATA.settings, ...data.settings },
              };
            }
          } catch {
            // fall through to local static store
          }
        }
        return staticFallbackApi.getPublicBootstrap();
      },
    );
  },

  createBooking: async (payload: CreateBookingInput): Promise<{ booking: BookingItem }> => {
    return withStaticFallback(
      () =>
        requestJson<{ booking: BookingItem }>('/api/public/bookings', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
      () =>
        getConfiguredGasEndpoint()
          ? requestGasPost<{ booking: BookingItem }>('createBooking', { payload })
          : staticFallbackApi.createBooking(payload),
    );
  },

  lookupBookingByCode: async (code: string): Promise<{ booking: PublicBookingStatusResult }> => {
    const clean = code.trim().toUpperCase();
    return withStaticFallback(
      () =>
        requestJson<{ booking: PublicBookingStatusResult }>(
          `/api/public/bookings/${encodeURIComponent(clean)}`,
        ),
      async () => {
        const gasUrl = getConfiguredGasEndpoint();
        if (gasUrl) {
          const resp = await fetch(
            `${gasUrl}${gasUrl.includes('?') ? '&' : '?'}action=lookupBooking&code=${encodeURIComponent(clean)}`,
          );
          const data = await resp.json();
          if (data.error) throw new Error(data.error);
          return data;
        }
        return staticFallbackApi.lookupBookingByCode(clean);
      },
    );
  },

  getAdminAuthStatus: async (token?: string | null): Promise<AdminAuthStatus> => {
    return withStaticFallback(
      () => requestJson<AdminAuthStatus>('/api/admin/auth/status', {}, token),
      () => staticFallbackApi.getAdminAuthStatus(token),
    );
  },

  bootstrapAdmin: (payload: { username: string; password: string; nama_admin: string }) =>
    requestJson<{ token: string; admin: AdminUser }>('/api/admin/auth/bootstrap', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  loginAdmin: async (payload: { username: string; password: string }): Promise<LoginStep1Response> => {
    return withStaticFallback(
      () =>
        requestJson<LoginStep1Response>('/api/admin/auth/login', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
      () =>
        getConfiguredGasEndpoint()
          ? requestGasPost<LoginStep1Response>('adminLogin', payload)
          : staticFallbackApi.loginAdmin(payload),
    );
  },

  verifyMfa: async (payload: {
    challengeToken: string;
    mfaCode: string;
    pinCode: string;
  }): Promise<{ token: string; admin: AdminUser }> => {
    return withStaticFallback(
      () =>
        requestJson<{ token: string; admin: AdminUser }>('/api/admin/auth/verify-mfa', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
      () =>
        getConfiguredGasEndpoint()
          ? requestGasPost<{ token: string; admin: AdminUser }>('adminVerifyMfa', payload)
          : staticFallbackApi.verifyMfa(payload),
    );
  },

  updateAdminCredentials: (
    token: string,
    payload: { currentPin: string; newPassword?: string; newMfa?: string; newPin?: string },
  ) =>
    withStaticFallback(
      () =>
        requestJson<{ success: boolean }>(
          '/api/admin/auth/credentials',
          { method: 'PUT', body: JSON.stringify(payload) },
          token,
        ),
      () => staticFallbackApi.updateAdminCredentials(token, payload),
    ),

  logoutAdmin: (token: string) =>
    withStaticFallback(
      () => requestJson<{ success: boolean }>('/api/admin/auth/logout', { method: 'POST' }, token),
      () =>
        getConfiguredGasEndpoint()
          ? requestGasPost<{ success: boolean }>('adminLogout', { token })
          : staticFallbackApi.logoutAdmin(token),
    ),

  getAdminDashboard: (token: string) =>
    withStaticFallback(
      () => requestJson<AdminDashboardPayload>('/api/admin/dashboard', {}, token),
      async () => {
        if (getConfiguredGasEndpoint()) {
          const remote = await requestGasPost<Omit<AdminDashboardPayload, 'stats'>>('adminDashboard', {
            token,
          });
          return {
            ...remote,
            settings: { ...STATIC_FALLBACK_PUBLIC_DATA.settings, ...remote.settings },
            stats: computeDashboardStats(
              remote.bookings || [],
              remote.packages || [],
              remote.rentals || [],
              remote.customers || [],
            ),
          };
        }
        return staticFallbackApi.getAdminDashboard(token);
      },
    ),

  updateSettings: (token: string, settings: Partial<WebsiteSettings>) =>
    withStaticFallback(
      () =>
        requestJson<{ settings: WebsiteSettings }>(
          '/api/admin/settings',
          { method: 'PUT', body: JSON.stringify(settings) },
          token,
        ),
      async () => {
        if (getConfiguredGasEndpoint()) {
          await requestGasPost('adminSaveSettings', { token, settings });
        }
        return staticFallbackApi.updateSettings(token, settings);
      },
    ),

  updateBooking: (token: string, id: string, patch: Record<string, unknown>) =>
    withStaticFallback(
      () =>
        requestJson<{ booking: BookingItem }>(
          `/api/admin/bookings/${encodeURIComponent(id)}`,
          { method: 'PATCH', body: JSON.stringify(patch) },
          token,
        ),
      async () => {
        if (getConfiguredGasEndpoint()) {
          const res = await requestGasPost<{ item: BookingItem }>('adminSaveEntity', {
            token,
            sheetName: 'BOOKINGS',
            idColumn: 'ID_Booking',
            record: { ID_Booking: id, ...patch },
          });
          return { booking: res.item };
        }
        return staticFallbackApi.updateBooking(token, id, patch);
      },
    ),

  deleteBooking: (token: string, id: string) =>
    withStaticFallback(
      () =>
        requestJson<{ success: boolean }>(
          `/api/admin/bookings/${encodeURIComponent(id)}`,
          { method: 'DELETE' },
          token,
        ),
      async () => {
        if (getConfiguredGasEndpoint()) {
          await requestGasPost('adminDeleteEntity', {
            token,
            sheetName: 'BOOKINGS',
            idColumn: 'ID_Booking',
            idValue: id,
          });
          return { success: true };
        }
        return staticFallbackApi.deleteBooking(token, id);
      },
    ),

  savePackage: (token: string, item: Partial<PackageItem>) =>
    withStaticFallback(
      () =>
        item.ID_Paket
          ? requestJson<{ item: PackageItem }>(
              `/api/admin/packages/${encodeURIComponent(item.ID_Paket)}`,
              { method: 'PUT', body: JSON.stringify(item) },
              token,
            )
          : requestJson<{ item: PackageItem }>(
              '/api/admin/packages',
              { method: 'POST', body: JSON.stringify(item) },
              token,
            ),
      () =>
        getConfiguredGasEndpoint()
          ? requestGasPost<{ item: PackageItem }>('adminSaveEntity', {
              token,
              sheetName: 'PACKAGES',
              idColumn: 'ID_Paket',
              record: item,
            })
          : staticFallbackApi.savePackage(token, item),
    ),

  deletePackage: (token: string, id: string) =>
    withStaticFallback(
      () =>
        requestJson<{ success: boolean }>(
          `/api/admin/packages/${encodeURIComponent(id)}`,
          { method: 'DELETE' },
          token,
        ),
      async () => {
        if (getConfiguredGasEndpoint()) {
          await requestGasPost('adminDeleteEntity', {
            token,
            sheetName: 'PACKAGES',
            idColumn: 'ID_Paket',
            idValue: id,
          });
          return { success: true };
        }
        return staticFallbackApi.deletePackage(token, id);
      },
    ),

  saveRental: (token: string, item: Partial<RentalItem>) =>
    withStaticFallback(
      () =>
        item.ID_Rental
          ? requestJson<{ item: RentalItem }>(
              `/api/admin/rentals/${encodeURIComponent(item.ID_Rental)}`,
              { method: 'PUT', body: JSON.stringify(item) },
              token,
            )
          : requestJson<{ item: RentalItem }>(
              '/api/admin/rentals',
              { method: 'POST', body: JSON.stringify(item) },
              token,
            ),
      () =>
        getConfiguredGasEndpoint()
          ? requestGasPost<{ item: RentalItem }>('adminSaveEntity', {
              token,
              sheetName: 'RENTAL',
              idColumn: 'ID_Rental',
              record: item,
            })
          : staticFallbackApi.saveRental(token, item),
    ),

  deleteRental: (token: string, id: string) =>
    withStaticFallback(
      () =>
        requestJson<{ success: boolean }>(
          `/api/admin/rentals/${encodeURIComponent(id)}`,
          { method: 'DELETE' },
          token,
        ),
      async () => {
        if (getConfiguredGasEndpoint()) {
          await requestGasPost('adminDeleteEntity', {
            token,
            sheetName: 'RENTAL',
            idColumn: 'ID_Rental',
            idValue: id,
          });
          return { success: true };
        }
        return staticFallbackApi.deleteRental(token, id);
      },
    ),

  saveAdventure: (token: string, item: Partial<AdventureItem>) =>
    withStaticFallback(
      () =>
        item.ID_Adventure
          ? requestJson<{ item: AdventureItem }>(
              `/api/admin/adventures/${encodeURIComponent(item.ID_Adventure)}`,
              { method: 'PUT', body: JSON.stringify(item) },
              token,
            )
          : requestJson<{ item: AdventureItem }>(
              '/api/admin/adventures',
              { method: 'POST', body: JSON.stringify(item) },
              token,
            ),
      () =>
        getConfiguredGasEndpoint()
          ? requestGasPost<{ item: AdventureItem }>('adminSaveEntity', {
              token,
              sheetName: 'ADVENTURE',
              idColumn: 'ID_Adventure',
              record: item,
            })
          : staticFallbackApi.saveAdventure(token, item),
    ),

  deleteAdventure: (token: string, id: string) =>
    withStaticFallback(
      () =>
        requestJson<{ success: boolean }>(
          `/api/admin/adventures/${encodeURIComponent(id)}`,
          { method: 'DELETE' },
          token,
        ),
      async () => {
        if (getConfiguredGasEndpoint()) {
          await requestGasPost('adminDeleteEntity', {
            token,
            sheetName: 'ADVENTURE',
            idColumn: 'ID_Adventure',
            idValue: id,
          });
          return { success: true };
        }
        return staticFallbackApi.deleteAdventure(token, id);
      },
    ),

  saveCulinary: (token: string, item: Partial<CulinaryItem>) =>
    withStaticFallback(
      () =>
        item.ID_Culinary
          ? requestJson<{ item: CulinaryItem }>(
              `/api/admin/culinaries/${encodeURIComponent(item.ID_Culinary)}`,
              { method: 'PUT', body: JSON.stringify(item) },
              token,
            )
          : requestJson<{ item: CulinaryItem }>(
              '/api/admin/culinaries',
              { method: 'POST', body: JSON.stringify(item) },
              token,
            ),
      () =>
        getConfiguredGasEndpoint()
          ? requestGasPost<{ item: CulinaryItem }>('adminSaveEntity', {
              token,
              sheetName: 'CULINARY',
              idColumn: 'ID_Culinary',
              record: item,
            })
          : staticFallbackApi.saveCulinary(token, item),
    ),

  deleteCulinary: (token: string, id: string) =>
    withStaticFallback(
      () =>
        requestJson<{ success: boolean }>(
          `/api/admin/culinaries/${encodeURIComponent(id)}`,
          { method: 'DELETE' },
          token,
        ),
      async () => {
        if (getConfiguredGasEndpoint()) {
          await requestGasPost('adminDeleteEntity', {
            token,
            sheetName: 'CULINARY',
            idColumn: 'ID_Culinary',
            idValue: id,
          });
          return { success: true };
        }
        return staticFallbackApi.deleteCulinary(token, id);
      },
    ),

  saveGallery: (token: string, item: Partial<GalleryItem>) =>
    withStaticFallback(
      () =>
        item.ID_Gallery
          ? requestJson<{ item: GalleryItem }>(
              `/api/admin/gallery/${encodeURIComponent(item.ID_Gallery)}`,
              { method: 'PUT', body: JSON.stringify(item) },
              token,
            )
          : requestJson<{ item: GalleryItem }>(
              '/api/admin/gallery',
              { method: 'POST', body: JSON.stringify(item) },
              token,
            ),
      () =>
        getConfiguredGasEndpoint()
          ? requestGasPost<{ item: GalleryItem }>('adminSaveEntity', {
              token,
              sheetName: 'GALLERY',
              idColumn: 'ID_Gallery',
              record: item,
            })
          : staticFallbackApi.saveGallery(token, item),
    ),

  deleteGallery: (token: string, id: string) =>
    withStaticFallback(
      () =>
        requestJson<{ success: boolean }>(
          `/api/admin/gallery/${encodeURIComponent(id)}`,
          { method: 'DELETE' },
          token,
        ),
      async () => {
        if (getConfiguredGasEndpoint()) {
          await requestGasPost('adminDeleteEntity', {
            token,
            sheetName: 'GALLERY',
            idColumn: 'ID_Gallery',
            idValue: id,
          });
          return { success: true };
        }
        return staticFallbackApi.deleteGallery(token, id);
      },
    ),

  saveTestimonial: (token: string, item: Partial<TestimonialItem>) =>
    withStaticFallback(
      () =>
        requestJson<{ item: TestimonialItem }>(
          '/api/admin/testimonials',
          { method: 'POST', body: JSON.stringify(item) },
          token,
        ),
      () =>
        getConfiguredGasEndpoint()
          ? requestGasPost<{ item: TestimonialItem }>('adminSaveEntity', {
              token,
              sheetName: 'TESTIMONIALS',
              idColumn: 'ID_Testimoni',
              record: item,
            })
          : staticFallbackApi.saveTestimonial(token, item),
    ),

  deleteTestimonial: (token: string, id: string) =>
    withStaticFallback(
      () =>
        requestJson<{ success: boolean }>(
          `/api/admin/testimonials/${encodeURIComponent(id)}`,
          { method: 'DELETE' },
          token,
        ),
      async () => {
        if (getConfiguredGasEndpoint()) {
          await requestGasPost('adminDeleteEntity', {
            token,
            sheetName: 'TESTIMONIALS',
            idColumn: 'ID_Testimoni',
            idValue: id,
          });
          return { success: true };
        }
        return staticFallbackApi.deleteTestimonial(token, id);
      },
    ),

  runSafeMigration: (token: string) =>
    withStaticFallback(
      () =>
        requestJson<{
          result: { createdTables: string[]; preservedBookings: number; preservedCustomers: number };
        }>('/api/admin/safe-migration', { method: 'POST' }, token),
      () => staticFallbackApi.runSafeMigration(token),
    ),

  getGasExport: (token: string) =>
    withStaticFallback(
      () =>
        requestJson<{ files: Record<'setup.gs' | 'code.gs', string> }>(
          '/api/admin/gas-export',
          {},
          token,
        ),
      () => staticFallbackApi.getGasExport(token),
    ),

  testGasConnection: (token: string, url: string) =>
    withStaticFallback(
      () =>
        requestJson<{ ok: boolean; remote?: Record<string, unknown> }>(
          '/api/admin/gas-test',
          { method: 'POST', body: JSON.stringify({ url }) },
          token,
        ),
      () => staticFallbackApi.testGasConnection(token, url),
    ),

  syncToGas: (token: string, url: string) =>
    withStaticFallback(
      () =>
        requestJson<{ ok: boolean; result?: Record<string, unknown> }>(
          '/api/admin/gas-sync',
          { method: 'POST', body: JSON.stringify({ url }) },
          token,
        ),
      () => staticFallbackApi.syncToGas(token, url),
    ),
};

export function readImageFileAsDataUrl(file: File, maxDimension = 1200): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      reject(new Error('Format gambar harus PNG, JPG, atau WEBP.'));
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      reject(new Error('Ukuran file maksimal 4 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        if (scale >= 1) {
          resolve(rawUrl);
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const outType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outType, 0.86));
      };
      img.onerror = () => reject(new Error('File gambar tidak valid.'));
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}
