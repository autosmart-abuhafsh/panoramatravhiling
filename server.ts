import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  consumeMfaChallenge,
  createMfaChallenge,
  createSession,
  extractBearerToken,
  getMfaChallenge,
  getSession,
  hashPassword,
  isAllowedGasWebAppUrl,
  recordFailedMfaAttempt,
  revokeSession,
  safeCompareStrings,
  verifyPassword,
} from './src/server/auth';
import { db } from './src/server/database';
import { generateCodeGs, generateSetupGs } from './src/server/gasTemplates';
import {
  BOOKING_STATUSES,
  computeDashboardStats,
  PAYMENT_STATUSES,
} from './src/shared/bookingLogic';
import type { BookingStatus, PaymentStatus } from './src/shared/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '5mb' }));

// Security headers (iframe-safe for AI Studio preview)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Middleware: verify server-side admin session Bearer token
function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const token = extractBearerToken(req.headers.authorization);
  const session = getSession(token);
  if (!session) {
    res.status(401).json({ error: 'Sesi administrator tidak valid atau telah berakhir. Silakan login kembali.' });
    return;
  }
  (req as express.Request & { adminSession?: typeof session }).adminSession = session;
  next();
}

function getEnvAdminOverride(): {
  username: string;
  passcode: string;
  mfaCode: string;
  pinCode: string;
} | null {
  const passcode = (process.env.ADMIN_PASSCODE ?? '').trim();
  if (!passcode) return null;
  const username = (process.env.ADMIN_USERNAME ?? 'adminroyan').trim().toLowerCase() || 'adminroyan';
  const mfaCode = (process.env.ADMIN_MFA_CODE ?? '').trim();
  const pinCode = (process.env.ADMIN_PIN_CODE ?? '').trim();
  return { username, passcode, mfaCode, pinCode };
}

/* ==================== PUBLIC API ROUTES ==================== */

app.get('/api/public/bootstrap', (_req, res) => {
  try {
    const data = db.readAll();
    res.json({
      settings: db.getSettings(),
      packages: data.PACKAGES.filter((p) => p.Status === 'Aktif'),
      rentals: data.RENTAL.filter((r) => r.Status === 'Aktif'),
      adventures: data.ADVENTURE.filter((a) => a.Status === 'Aktif'),
      culinaries: data.CULINARY.filter((c) => c.Status === 'Aktif'),
      gallery: [...data.GALLERY]
        .filter((g) => g.Status === 'Aktif')
        .sort((a, b) => a.Urutan - b.Urutan),
      testimonials: data.TESTIMONIALS.filter((t) => t.Status === 'Aktif'),
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal memuat data publik.' });
  }
});

app.post('/api/public/bookings', async (req, res) => {
  try {
    const booking = await db.createBooking(req.body);
    res.status(201).json({ booking });
  } catch (err) {
    const fieldErrors = (err as Error & { fieldErrors?: Record<string, string> }).fieldErrors;
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Gagal membuat reservasi.',
      fieldErrors,
    });
  }
});

app.get('/api/public/bookings/:code', (req, res) => {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    if (!code || !/^TT-LJ-\d{8}-\d{4,}$/.test(code)) {
      res.status(400).json({ error: 'Format kode booking tidak valid (contoh: TT-LJ-20261216-0001).' });
      return;
    }
    const all = db.readAll();
    const found = all.BOOKINGS.find((b) => b.Kode_Booking.toUpperCase() === code);
    if (!found) {
      res.status(404).json({ error: 'Kode booking tidak ditemukan.' });
      return;
    }
    // Return limited public booking summary (mask WhatsApp/Email PII)
    const maskedWa =
      found.WhatsApp.length > 6
        ? `${found.WhatsApp.slice(0, 4)}****${found.WhatsApp.slice(-3)}`
        : '****';
    res.json({
      booking: {
        Kode_Booking: found.Kode_Booking,
        Tanggal_Booking: found.Tanggal_Booking,
        Nama_Pelanggan: found.Nama_Pelanggan,
        WhatsApp_Masked: maskedWa,
        Nama_Produk: found.Nama_Produk,
        Kategori: found.Kategori,
        Sub_Kategori: found.Sub_Kategori,
        Tanggal_Perjalanan: found.Tanggal_Perjalanan,
        Jumlah_Peserta: found.Jumlah_Peserta,
        Kuantitas: found.Kuantitas,
        Harga: found.Harga,
        Total: found.Total,
        Status_Booking: found.Status_Booking,
        Status_Pembayaran: found.Status_Pembayaran,
        Updated_At: found.Updated_At,
      },
    });
  } catch {
    res.status(500).json({ error: 'Gagal memeriksa status booking.' });
  }
});

/* ==================== ADMIN AUTH ROUTES ==================== */

app.get('/api/admin/auth/status', (req, res) => {
  const envOverride = getEnvAdminOverride();
  const activeAdmins = db.getActiveAdmins();
  const needsSetup = !envOverride && activeAdmins.length === 0;
  const token = extractBearerToken(req.headers.authorization);
  const session = getSession(token);
  res.json({
    needsSetup,
    usesEnvOverride: Boolean(envOverride),
    authenticated: Boolean(session),
    admin: session
      ? {
          ID_Admin: session.adminId,
          Username: session.username,
          Nama_Admin: session.namaAdmin,
          Role: session.role,
        }
      : null,
  });
});

app.post('/api/admin/auth/bootstrap', async (req, res) => {
  try {
    if (getEnvAdminOverride()) {
      res.status(403).json({ error: 'Autentikasi admin dikelola melalui variabel lingkungan server.' });
      return;
    }
    if (db.getActiveAdmins().length > 0) {
      res.status(403).json({ error: 'Akun administrator sudah aktif. Pendaftaran publik tidak diizinkan.' });
      return;
    }
    const username = String(req.body?.username ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const namaAdmin = String(req.body?.nama_admin ?? '').trim();

    if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
      res.status(400).json({ error: 'Username harus 3–32 karakter (huruf kecil, angka, titik, atau garis bawah).' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password minimal 8 karakter.' });
      return;
    }

    const passwordHash = hashPassword(password);
    const created = await db.bootstrapFirstAdmin(username, passwordHash, namaAdmin || 'Administrator');
    const session = createSession(created);
    res.status(201).json({
      token: session.token,
      admin: {
        ID_Admin: created.ID_Admin,
        Username: created.Username,
        Nama_Admin: created.Nama_Admin,
        Role: created.Role,
      },
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal membuat akun admin.' });
  }
});

app.post('/api/admin/auth/login', (req, res) => {
  const username = String(req.body?.username ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  if (!username || !password) {
    res.status(400).json({ error: 'ID Admin dan password wajib diisi.' });
    return;
  }

  const envOverride = getEnvAdminOverride();
  if (envOverride) {
    const userMatch = safeCompareStrings(username, envOverride.username);
    const passMatch = safeCompareStrings(password, envOverride.passcode);
    if (!userMatch || !passMatch) {
      res.status(401).json({ error: 'ID Admin atau password salah.' });
      return;
    }
    const challenge = createMfaChallenge({
      ID_Admin: 'ADM-ENV',
      Username: envOverride.username,
      Nama_Admin: 'Super Admin',
      Role: 'Super Admin',
      usesEnvOverride: true,
    });
    res.json({
      mfaRequired: true,
      challengeToken: challenge.challengeToken,
      adminPreview: {
        Username: challenge.username,
        Nama_Admin: challenge.namaAdmin,
      },
    });
    return;
  }

  const admins = db.getActiveAdmins();
  const target = admins.find((a) => a.Username.toLowerCase() === username);
  if (!target || !verifyPassword(password, target.Password_Hash)) {
    res.status(401).json({ error: 'ID Admin atau password salah.' });
    return;
  }

  const challenge = createMfaChallenge({
    ID_Admin: target.ID_Admin,
    Username: target.Username,
    Nama_Admin: target.Nama_Admin,
    Role: target.Role,
    usesEnvOverride: false,
  });

  res.json({
    mfaRequired: true,
    challengeToken: challenge.challengeToken,
    adminPreview: {
      Username: target.Username,
      Nama_Admin: target.Nama_Admin,
    },
  });
});

app.post('/api/admin/auth/verify-mfa', (req, res) => {
  const challengeToken = String(req.body?.challengeToken ?? '').trim();
  const mfaCode = String(req.body?.mfaCode ?? '').trim();
  const pinCode = String(req.body?.pinCode ?? '').trim();

  if (!challengeToken || !mfaCode || !pinCode) {
    res.status(400).json({ error: 'MFA Security Password dan Kode PIN wajib diisi.' });
    return;
  }

  const challenge = getMfaChallenge(challengeToken);
  if (!challenge) {
    res.status(401).json({ error: 'Sesi verifikasi MFA berakhir atau terkunci. Silakan login kembali.' });
    return;
  }

  let mfaValid = false;
  let pinValid = false;

  const envOverride = getEnvAdminOverride();
  const activeAdmins = db.getActiveAdmins();
  const targetAdmin = activeAdmins.find((a) => a.ID_Admin === challenge.adminId) ?? activeAdmins[0];

  if (challenge.usesEnvOverride && envOverride) {
    mfaValid = envOverride.mfaCode
      ? safeCompareStrings(mfaCode, envOverride.mfaCode)
      : Boolean(targetAdmin && verifyPassword(mfaCode, targetAdmin.Mfa_Hash));
    pinValid = envOverride.pinCode
      ? safeCompareStrings(pinCode, envOverride.pinCode)
      : Boolean(targetAdmin && verifyPassword(pinCode, targetAdmin.Pin_Hash));
  } else if (targetAdmin) {
    mfaValid = verifyPassword(mfaCode, targetAdmin.Mfa_Hash);
    pinValid = verifyPassword(pinCode, targetAdmin.Pin_Hash);
  }

  if (!mfaValid || !pinValid) {
    const remaining = recordFailedMfaAttempt(challengeToken);
    res.status(401).json({
      error:
        remaining > 0
          ? `MFA Security Password atau Kode PIN salah. Sisa percobaan: ${remaining}.`
          : 'Terlalu banyak percobaan gagal. Silakan ulangi login dari awal.',
    });
    return;
  }

  consumeMfaChallenge(challengeToken);
  const session = createSession({
    ID_Admin: challenge.adminId,
    Username: challenge.username,
    Nama_Admin: challenge.namaAdmin,
    Role: challenge.role,
  });

  res.json({
    token: session.token,
    admin: {
      ID_Admin: session.adminId,
      Username: session.username,
      Nama_Admin: session.namaAdmin,
      Role: session.role,
    },
  });
});

app.put('/api/admin/auth/credentials', requireAdmin, async (req, res) => {
  try {
    const session = (req as express.Request & { adminSession?: { adminId: string } }).adminSession;
    if (!session || session.adminId === 'ADM-ENV') {
      res.status(403).json({ error: 'Kredensial dikelola melalui variabel lingkungan server.' });
      return;
    }
    const currentPin = String(req.body?.currentPin ?? '').trim();
    const newPassword = String(req.body?.newPassword ?? '').trim();
    const newMfa = String(req.body?.newMfa ?? '').trim();
    const newPin = String(req.body?.newPin ?? '').trim();

    const admins = db.getActiveAdmins();
    const current = admins.find((a) => a.ID_Admin === session.adminId);
    if (!current || !verifyPassword(currentPin, current.Pin_Hash)) {
      res.status(401).json({ error: 'Kode PIN saat ini tidak valid.' });
      return;
    }

    const patch: { passwordHash?: string; mfaHash?: string; pinHash?: string } = {};
    if (newPassword) {
      if (newPassword.length < 8) {
        res.status(400).json({ error: 'Password baru minimal 8 karakter.' });
        return;
      }
      patch.passwordHash = hashPassword(newPassword);
    }
    if (newMfa) {
      if (newMfa.length < 6) {
        res.status(400).json({ error: 'MFA Security Password minimal 6 karakter/digit.' });
        return;
      }
      patch.mfaHash = hashPassword(newMfa);
    }
    if (newPin) {
      if (!/^\d{6}$/.test(newPin)) {
        res.status(400).json({ error: 'Kode PIN baru harus tepat 6 digit angka.' });
        return;
      }
      patch.pinHash = hashPassword(newPin);
    }

    await db.updateAdminCredentials(current.ID_Admin, patch);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal memperbarui keamanan akun.' });
  }
});

app.post('/api/admin/auth/logout', (req, res) => {
  const token = extractBearerToken(req.headers.authorization);
  revokeSession(token);
  res.json({ success: true });
});

/* ==================== PROTECTED ADMIN CRUD ROUTES ==================== */

app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
  const data = db.readAll();
  const stats = computeDashboardStats(data.BOOKINGS, data.PACKAGES, data.RENTAL, data.CUSTOMERS);
  res.json({
    stats,
    settings: db.getSettings(),
    packages: data.PACKAGES,
    rentals: data.RENTAL,
    adventures: data.ADVENTURE,
    culinaries: data.CULINARY,
    bookings: data.BOOKINGS,
    customers: data.CUSTOMERS,
    gallery: [...data.GALLERY].sort((a, b) => a.Urutan - b.Urutan),
    testimonials: data.TESTIMONIALS,
  });
});

app.put('/api/admin/settings', requireAdmin, async (req, res) => {
  try {
    const updated = await db.updateSettings(req.body ?? {});
    res.json({ settings: updated });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal memperbarui pengaturan.' });
  }
});

// Bookings management
app.patch('/api/admin/bookings/:id', requireAdmin, async (req, res) => {
  try {
    const body = req.body ?? {};
    if (body.Status_Booking && !BOOKING_STATUSES.includes(body.Status_Booking as BookingStatus)) {
      res.status(400).json({ error: 'Status booking tidak valid.' });
      return;
    }
    if (body.Status_Pembayaran && !PAYMENT_STATUSES.includes(body.Status_Pembayaran as PaymentStatus)) {
      res.status(400).json({ error: 'Status pembayaran tidak valid.' });
      return;
    }
    const updated = await db.updateBooking(String(req.params.id), body);
    res.json({ booking: updated });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal memperbarui booking.' });
  }
});

app.delete('/api/admin/bookings/:id', requireAdmin, async (req, res) => {
  try {
    await db.deleteBooking(String(req.params.id));
    res.json({ success: true });
  } catch (err) {
    res.status(404).json({ error: err instanceof Error ? err.message : 'Booking tidak ditemukan.' });
  }
});

// Packages CRUD
app.post('/api/admin/packages', requireAdmin, async (req, res) => {
  try {
    const item = await db.savePackage(req.body);
    res.status(201).json({ item });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal menyimpan paket.' });
  }
});

app.put('/api/admin/packages/:id', requireAdmin, async (req, res) => {
  try {
    const item = await db.savePackage({ ...req.body, ID_Paket: String(req.params.id) });
    res.json({ item });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal memperbarui paket.' });
  }
});

app.delete('/api/admin/packages/:id', requireAdmin, async (req, res) => {
  await db.deletePackage(String(req.params.id));
  res.json({ success: true });
});

// Rentals CRUD
app.post('/api/admin/rentals', requireAdmin, async (req, res) => {
  try {
    const item = await db.saveRental(req.body);
    res.status(201).json({ item });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal menyimpan produk rental.' });
  }
});

app.put('/api/admin/rentals/:id', requireAdmin, async (req, res) => {
  try {
    const item = await db.saveRental({ ...req.body, ID_Rental: String(req.params.id) });
    res.json({ item });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal memperbarui produk rental.' });
  }
});

app.delete('/api/admin/rentals/:id', requireAdmin, async (req, res) => {
  await db.deleteRental(String(req.params.id));
  res.json({ success: true });
});

// Adventure CRUD
app.post('/api/admin/adventures', requireAdmin, async (req, res) => {
  try {
    const item = await db.saveAdventure(req.body);
    res.status(201).json({ item });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal menyimpan aktivitas adventure.' });
  }
});

app.put('/api/admin/adventures/:id', requireAdmin, async (req, res) => {
  try {
    const item = await db.saveAdventure({ ...req.body, ID_Adventure: String(req.params.id) });
    res.json({ item });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal memperbarui aktivitas adventure.' });
  }
});

app.delete('/api/admin/adventures/:id', requireAdmin, async (req, res) => {
  await db.deleteAdventure(String(req.params.id));
  res.json({ success: true });
});

// Culinary CRUD
app.post('/api/admin/culinaries', requireAdmin, async (req, res) => {
  try {
    const item = await db.saveCulinary(req.body);
    res.status(201).json({ item });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal menyimpan destinasi kuliner.' });
  }
});

app.put('/api/admin/culinaries/:id', requireAdmin, async (req, res) => {
  try {
    const item = await db.saveCulinary({ ...req.body, ID_Culinary: String(req.params.id) });
    res.json({ item });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal memperbarui destinasi kuliner.' });
  }
});

app.delete('/api/admin/culinaries/:id', requireAdmin, async (req, res) => {
  await db.deleteCulinary(String(req.params.id));
  res.json({ success: true });
});

// Gallery CRUD
app.post('/api/admin/gallery', requireAdmin, async (req, res) => {
  try {
    const item = await db.saveGallery(req.body);
    res.status(201).json({ item });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal menyimpan foto galeri.' });
  }
});

app.put('/api/admin/gallery/:id', requireAdmin, async (req, res) => {
  try {
    const item = await db.saveGallery({ ...req.body, ID_Gallery: String(req.params.id) });
    res.json({ item });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal memperbarui foto galeri.' });
  }
});

app.delete('/api/admin/gallery/:id', requireAdmin, async (req, res) => {
  await db.deleteGallery(String(req.params.id));
  res.json({ success: true });
});

// Testimonials CRUD (verified customer reviews entered by Admin)
app.post('/api/admin/testimonials', requireAdmin, async (req, res) => {
  try {
    const item = await db.saveTestimonial(req.body);
    res.status(201).json({ item });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal menyimpan testimoni.' });
  }
});

app.delete('/api/admin/testimonials/:id', requireAdmin, async (req, res) => {
  await db.deleteTestimonial(String(req.params.id));
  res.json({ success: true });
});

// Safe Migration trigger + Google Apps Script 2-file Export (setup.gs, code.gs) + Server Sync
app.post('/api/admin/safe-migration', requireAdmin, (_req, res) => {
  const result = db.runSafeMigrationSync();
  res.json({ result });
});

app.get('/api/admin/gas-export', requireAdmin, (_req, res) => {
  res.json({
    files: {
      'setup.gs': generateSetupGs(),
      'code.gs': generateCodeGs(),
    },
  });
});

app.post('/api/admin/gas-test', requireAdmin, async (req, res) => {
  try {
    const rawUrl = String(req.body?.url ?? db.getSettings().gas_webapp_url ?? '');
    const safeUrl = isAllowedGasWebAppUrl(rawUrl);
    if (!safeUrl) {
      res.status(400).json({ error: 'URL Google Apps Script tidak valid. Harus https://script.google.com/macros/s/.../exec' });
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const resp = await fetch(`${safeUrl}${safeUrl.includes('?') ? '&' : '?'}action=ping`, {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timer);
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || data.error) {
      res.status(502).json({ error: data.error || `Server GAS mengembalikan status ${resp.status}.` });
      return;
    }
    res.json({ ok: true, remote: data });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'Gagal menghubungi server Apps Script.' });
  }
});

app.post('/api/admin/gas-sync', requireAdmin, async (req, res) => {
  try {
    const rawUrl = String(req.body?.url ?? db.getSettings().gas_webapp_url ?? '');
    const safeUrl = isAllowedGasWebAppUrl(rawUrl);
    if (!safeUrl) {
      res.status(400).json({ error: 'Isi dan simpan URL Web App Google Apps Script terlebih dahulu.' });
      return;
    }
    const all = db.readAll();
    const snapshot = {
      settings: db.getSettings(),
      packages: all.PACKAGES,
      rentals: all.RENTAL,
      adventures: all.ADVENTURE,
      culinaries: all.CULINARY,
      bookings: all.BOOKINGS,
      customers: all.CUSTOMERS,
      gallery: all.GALLERY,
      testimonials: all.TESTIMONIALS,
    };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    const resp = await fetch(safeUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'syncSnapshot', snapshot }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || data.error) {
      res.status(502).json({ error: data.error || 'Sinkronisasi ke Google Sheets gagal.' });
      return;
    }
    res.json({ ok: true, result: data });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'Gagal menyinkronkan ke Apps Script.' });
  }
});

// SEO endpoints (robots.txt & sitemap.xml)
app.get('/robots.txt', (req, res) => {
  const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${origin}/sitemap.xml\n`);
});

app.get('/sitemap.xml', (req, res) => {
  const origin = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const routes = ['', '/paket-wisata', '/rental', '/adventure', '/kuliner', '/galeri', '/tentang-kami', '/kontak', '/booking'];
  const urls = routes
    .map((r) => `  <url><loc>${origin}${r}</loc><changefreq>weekly</changefreq></url>`)
    .join('\n');
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`);
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Traveling Trip – Lancar Jaya server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
