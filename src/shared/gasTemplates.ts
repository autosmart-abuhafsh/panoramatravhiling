/**
 * Shared 2-file Google Apps Script backend bundle (usable by both Node Express server
 * and standalone Vercel / GitHub Pages static deployments):
 * 1. setup.gs — Safe Migration & Google Sheets initialization (9 core sheets + TESTIMONIALS),
 *               initializes hashed Super Admin account (adminroyan + MFA + PIN hashes, zero plaintext)
 * 2. code.gs  — Full JSON REST API (doGet / doPost) + LockService + MFA & PIN auth + CRUD + Sync
 *               for direct integration with Panorama Trip deployed on Vercel, GitHub Pages, or Node server.
 */

export function generateSetupGs(): string {
  return `/**
 * PANORAMA TRIP (TRAVELING TRIP – LANCAR JAYA)
 * File 1 dari 2: setup.gs
 * Deskripsi: Safe Migration & Inisialisasi Database Google Sheets (9 Sheet Utama + Testimoni)
 *
 * ATURAN SAFE MIGRATION:
 * - TIDAK PERNAH menggunakan sheet.clear() pada data yang sudah ada.
 * - Hanya membuat sheet yang belum ada dan menambahkan header yang kurang.
 * - Mempertahankan 100% data BOOKINGS, CUSTOMERS, dan pengaturan lama.
 */

var SHEET_SCHEMAS = {
  ADMIN: ['ID_Admin', 'Username', 'Password_Hash', 'Mfa_Hash', 'Pin_Hash', 'Nama_Admin', 'Role', 'Status', 'Created_At'],
  SETTINGS: ['ID', 'Setting_Key', 'Setting_Value', 'Updated_At'],
  PACKAGES: [
    'ID_Paket', 'Nama_Paket', 'Kategori', 'Deskripsi', 'Destinasi', 'Harga',
    'Durasi', 'Kapasitas', 'Fasilitas', 'Include', 'Exclude', 'Bonus',
    'Image_URL', 'Featured', 'Status', 'Created_At'
  ],
  RENTAL: [
    'ID_Rental', 'Nama_Produk', 'Kategori', 'Deskripsi', 'Spesifikasi',
    'Fasilitas', 'Harga', 'Durasi', 'Kapasitas', 'Jumlah_Unit', 'Image_URL', 'Status'
  ],
  ADVENTURE: [
    'ID_Adventure', 'Nama_Aktivitas', 'Lokasi', 'Deskripsi', 'Durasi',
    'Harga', 'Tingkat_Kesulitan', 'Fasilitas', 'Persyaratan', 'Image_URL', 'Status'
  ],
  CULINARY: [
    'ID_Culinary', 'Nama_Destinasi', 'Lokasi', 'Deskripsi',
    'Rekomendasi_Menu', 'Estimasi_Harga', 'Image_URL', 'Status'
  ],
  BOOKINGS: [
    'ID_Booking', 'Kode_Booking', 'Tanggal_Booking', 'Nama_Pelanggan', 'WhatsApp',
    'Email', 'ID_Produk', 'Nama_Produk', 'Kategori', 'Sub_Kategori',
    'Tanggal_Perjalanan', 'Jumlah_Peserta', 'Kuantitas', 'Harga', 'Total',
    'Permintaan_Khusus', 'Catatan', 'Status_Booking', 'Status_Pembayaran', 'Updated_At'
  ],
  CUSTOMERS: [
    'ID_Customer', 'Nama', 'WhatsApp', 'Email',
    'Total_Booking', 'Total_Transaksi', 'Last_Booking'
  ],
  GALLERY: [
    'ID_Gallery', 'Judul', 'Kategori', 'Deskripsi', 'Image_URL', 'Urutan', 'Status'
  ],
  TESTIMONIALS: [
    'ID_Testimoni', 'Nama', 'Asal', 'Layanan', 'Ulasan', 'Tanggal', 'Status'
  ]
};

var DEFAULT_SETTINGS_MAP = {
  business_name: 'Panorama Trip',
  tagline: 'Explore Nature. Enjoy The Journey.',
  logo_url: '',
  hero_image_url: '',
  hero_headline: 'Jelajahi Keindahan Alam, Ciptakan Pengalaman Perjalanan yang Tak Terlupakan.',
  hero_description: 'Layanan paket wisata Bromo, sewa Jeep 4x4, sepeda trail, hiking adventure, dan wisata kuliner terorganisasi.',
  about_profile: 'Panorama Trip (Traveling Trip – Lancar Jaya) menghadirkan layanan perjalanan wisata alam dan petualangan profesional.',
  about_description: 'Seluruh informasi bisnis, harga, dan kontak dapat diperbarui langsung dari Dashboard Admin.',
  about_vision: 'Menjadi mitra perjalanan wisata alam dan petualangan paling terpercaya.',
  about_mission: 'Pelayanan profesional | Armada terawat | Proses reservasi transparan',
  whatsapp_number: '6280000000000',
  address: 'Perbarui alamat melalui Dashboard Admin',
  email: 'info@panoramatrip.example',
  instagram_url: '',
  facebook_url: '',
  google_maps_url: '',
  operating_hours: 'Senin – Minggu, 06.00 – 21.00 WIB',
  brand_primary_color: '#163A2B',
  brand_accent_color: '#D96B27',
  footer_info: 'Layanan wisata alam, Bromo, sewa Jeep, sepeda, trail, hiking, dan kuliner.',
  gas_webapp_url: ''
};

// Precomputed salted SHA-256 hashes untuk akun Super Admin awal (tanpa menyimpan plaintext password/PIN)
var DEFAULT_ADMIN_SEED = {
  ID_Admin: 'ADM-001',
  Username: 'adminroyan',
  Password_Hash: 'sha256$b89774fe3613a6ab$cb4e927be52118fe05234d809e9e47793b1e4e62e280196f2678c333a1e9728e',
  Mfa_Hash: 'sha256$3065beb1ef3affde$eba743582292e716240c8f3f2e3761b5b5efefc1e75db8e7b2b2edd4c69a8af6',
  Pin_Hash: 'sha256$b0946096840b9786$1e1ae301956a5155a34ec6c58e71327d8a6518a485bd6428db4592354686f0e9',
  Nama_Admin: 'Admin Royan (Panorama Trip)',
  Role: 'Super Admin',
  Status: 'Aktif'
};

/**
 * Jalankan fungsi ini SATU KALI dari Editor Apps Script (Klik Run -> runSafeMigration).
 * Aman dijalankan ulang kapan saja tanpa menghapus data lama.
 */
function runSafeMigration() {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var summary = [];

    Object.keys(SHEET_SCHEMAS).forEach(function (sheetName) {
      var expectedHeaders = SHEET_SCHEMAS[sheetName];
      var sheet = ss.getSheetByName(sheetName);

      if (!sheet) {
        sheet = ss.insertSheet(sheetName);
        sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
        sheet.setFrozenRows(1);
        sheet.getRange(1, 1, 1, expectedHeaders.length).setFontWeight('bold');
        summary.push('Sheet dibuat: ' + sheetName);
      } else {
        var lastCol = Math.max(sheet.getLastColumn(), 1);
        var currentHeaders = sheet.getLastRow() > 0
          ? sheet.getRange(1, 1, 1, lastCol).getValues()[0]
          : [];

        if (sheet.getLastRow() === 0 || currentHeaders.join('').trim() === '') {
          sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
          sheet.setFrozenRows(1);
          summary.push('Header dibuat pada sheet kosong: ' + sheetName);
        } else {
          var existingSet = {};
          currentHeaders.forEach(function (h) { existingSet[String(h).trim()] = true; });
          var added = [];
          expectedHeaders.forEach(function (h) {
            if (!existingSet[h]) {
              var nextCol = sheet.getLastColumn() + 1;
              sheet.getRange(1, nextCol).setValue(h).setFontWeight('bold');
              added.push(h);
            }
          });
          if (added.length > 0) {
            summary.push('Kolom ditambahkan di ' + sheetName + ': ' + added.join(', '));
          }
        }
      }
    });

    seedMissingSettings_(ss);
    seedDefaultAdminIfEmpty_(ss);

    Logger.log('Safe Migration selesai: ' + (summary.length ? summary.join(' | ') : 'Semua sheet sudah lengkap.'));
    return { success: true, changes: summary };
  } finally {
    lock.releaseLock();
  }
}

function seedMissingSettings_(ss) {
  var sheet = ss.getSheetByName('SETTINGS');
  var rows = sheet.getDataRange().getValues();
  var existingKeys = {};
  for (var i = 1; i < rows.length; i++) {
    existingKeys[String(rows[i][1]).trim()] = true;
  }
  var nowIso = new Date().toISOString();
  var idx = rows.length;
  Object.keys(DEFAULT_SETTINGS_MAP).forEach(function (key) {
    if (!existingKeys[key]) {
      idx += 1;
      sheet.appendRow(['SET-' + Utilities.formatString('%03d', idx), key, DEFAULT_SETTINGS_MAP[key], nowIso]);
    }
  });
}

function seedDefaultAdminIfEmpty_(ss) {
  var sheet = ss.getSheetByName('ADMIN');
  if (sheet.getLastRow() <= 1) {
    sheet.appendRow([
      DEFAULT_ADMIN_SEED.ID_Admin,
      DEFAULT_ADMIN_SEED.Username,
      DEFAULT_ADMIN_SEED.Password_Hash,
      DEFAULT_ADMIN_SEED.Mfa_Hash,
      DEFAULT_ADMIN_SEED.Pin_Hash,
      DEFAULT_ADMIN_SEED.Nama_Admin,
      DEFAULT_ADMIN_SEED.Role,
      DEFAULT_ADMIN_SEED.Status,
      new Date().toISOString()
    ]);
  }
}

function hashSecretGas_(plain) {
  var salt = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + String(plain));
  var hex = digest.map(function (b) {
    var v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
  return 'sha256$' + salt + '$' + hex;
}

/**
 * Helper opsional di Editor Apps Script untuk menambah admin baru atau merotasi password/MFA/PIN.
 */
function createOrResetAdmin(username, plainPassword, plainMfa, plainPin, namaAdmin) {
  runSafeMigration();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('ADMIN');
  var values = sheet.getDataRange().getValues();
  var targetUser = String(username || '').trim().toLowerCase();
  var rowValues = [
    'ADM-' + Utilities.formatString('%03d', values.length),
    targetUser,
    hashSecretGas_(plainPassword),
    hashSecretGas_(plainMfa),
    hashSecretGas_(plainPin),
    namaAdmin || 'Administrator',
    'Super Admin',
    'Aktif',
    new Date().toISOString()
  ];
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][1]).trim().toLowerCase() === targetUser) {
      rowValues[0] = values[i][0];
      sheet.getRange(i + 1, 1, 1, rowValues.length).setValues([rowValues]);
      return { success: true, updated: targetUser };
    }
  }
  sheet.appendRow(rowValues);
  return { success: true, created: targetUser };
}
`;
}

export function generateCodeGs(): string {
  return `/**
 * PANORAMA TRIP (TRAVELING TRIP – LANCAR JAYA)
 * File 2 dari 2: code.gs
 * Deskripsi: Server API Google Apps Script (JSON REST API) untuk integrasi langsung dengan
 *            Website Panorama Trip di Vercel (vercel.app), GitHub Pages (github.io), maupun Node Server.
 *
 * CARA DEPLOY:
 * 1. Tempel setup.gs dan code.gs di Apps Script pada Google Spreadsheet Anda.
 * 2. Jalankan fungsi runSafeMigration() di setup.gs satu kali.
 * 3. Klik Deploy -> New Deployment -> Web App:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 4. Salin Web App URL (https://script.google.com/macros/s/.../exec) dan tempel di
 *    Dashboard Admin -> Pengaturan Website -> Integrasi Server Apps Script.
 */

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : 'ping';
    if (action === 'ping') {
      return jsonResponse_({
        ok: true,
        service: 'panorama-trip-gas-api',
        timestamp: new Date().toISOString()
      });
    }
    if (action === 'bootstrap') {
      return jsonResponse_(getPublicData());
    }
    if (action === 'lookupBooking') {
      var code = String((e.parameter && e.parameter.code) || '').trim().toUpperCase();
      return jsonResponse_({ booking: lookupPublicBooking_(code) });
    }
    return jsonResponse_({ error: 'Action GET tidak dikenali.' });
  } catch (err) {
    return jsonResponse_({ error: err.message || String(err) });
  }
}

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var body = JSON.parse(raw);
    var action = String(body.action || '');
    var token = String(body.token || '');

    if (action === 'ping') {
      return jsonResponse_({ ok: true, service: 'panorama-trip-gas-api', timestamp: new Date().toISOString() });
    }
    if (action === 'bootstrap') {
      return jsonResponse_(getPublicData());
    }
    if (action === 'createBooking') {
      return jsonResponse_({ booking: createPublicBooking(body.payload || {}) });
    }
    if (action === 'adminLogin') {
      return jsonResponse_(adminLoginStep1(body.username, body.password));
    }
    if (action === 'adminVerifyMfa') {
      return jsonResponse_(adminVerifyMfaStep2(body.challengeToken, body.mfaCode, body.pinCode));
    }
    if (action === 'adminLogout') {
      return jsonResponse_(adminLogout(token));
    }
    if (action === 'adminDashboard') {
      return jsonResponse_(getAdminDashboardData(token));
    }
    if (action === 'adminSaveSettings') {
      return jsonResponse_(adminSaveSettings(token, body.settings || {}));
    }
    if (action === 'adminSaveEntity') {
      return jsonResponse_({ item: adminSaveEntity(token, body.sheetName, body.idColumn, body.record || {}) });
    }
    if (action === 'adminDeleteEntity') {
      return jsonResponse_(adminDeleteEntity(token, body.sheetName, body.idColumn, body.idValue));
    }
    if (action === 'syncSnapshot') {
      return jsonResponse_(syncSnapshotFromServer_(body.snapshot || {}));
    }

    return jsonResponse_({ error: 'Action POST tidak dikenali: ' + action });
  } catch (err) {
    return jsonResponse_({ error: err.message || String(err) });
  }
}

/* ==================== HELPER SHEETS ==================== */

function getSheetRecords_(sheetName) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    runSafeMigration();
    sheet = ss.getSheetByName(sheetName);
  }
  var values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];
  var headers = values[0];
  var results = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    if (row.join('').trim() === '') continue;
    var obj = {};
    for (var c = 0; c < headers.length; c++) {
      obj[String(headers[c]).trim()] = row[c];
    }
    results.push(obj);
  }
  return results;
}

function upsertSheetRecord_(sheetName, idColumn, record) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    runSafeMigration();
    sheet = ss.getSheetByName(sheetName);
  }
  var values = sheet.getDataRange().getValues();
  var headers = values[0];
  var idColIndex = headers.indexOf(idColumn);
  if (idColIndex === -1) throw new Error('Kolom ID tidak ditemukan: ' + idColumn);

  var rowValues = headers.map(function (h) {
    return record[h] !== undefined ? record[h] : '';
  });

  for (var i = 1; i < values.length; i++) {
    if (String(values[i][idColIndex]) === String(record[idColumn])) {
      sheet.getRange(i + 1, 1, 1, headers.length).setValues([rowValues]);
      return record;
    }
  }
  sheet.appendRow(rowValues);
  return record;
}

function deleteSheetRecord_(sheetName, idColumn, idValue) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(sheetName);
  var values = sheet.getDataRange().getValues();
  var headers = values[0];
  var idColIndex = headers.indexOf(idColumn);
  for (var i = values.length - 1; i >= 1; i--) {
    if (String(values[i][idColIndex]) === String(idValue)) {
      sheet.deleteRow(i + 1);
      return true;
    }
  }
  return false;
}

/* ==================== AUTH + MFA + PIN (SERVER-SIDE) ==================== */

function verifySecretGas_(plain, storedHash) {
  if (!storedHash || String(storedHash).indexOf('sha256$') !== 0) return false;
  var parts = String(storedHash).split('$');
  if (parts.length !== 3) return false;
  var salt = parts[1];
  var expectedHex = parts[2];
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + String(plain));
  var actualHex = digest.map(function (b) {
    var v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
  return actualHex === expectedHex;
}

function adminLoginStep1(username, password) {
  var user = String(username || '').trim().toLowerCase();
  var pass = String(password || '');
  if (!user || !pass) throw new Error('ID Admin dan password wajib diisi.');

  var admins = getSheetRecords_('ADMIN');
  var found = null;
  for (var i = 0; i < admins.length; i++) {
    if (String(admins[i].Username).trim().toLowerCase() === user && admins[i].Status === 'Aktif') {
      found = admins[i];
      break;
    }
  }
  if (!found || !verifySecretGas_(pass, found.Password_Hash)) {
    throw new Error('ID Admin atau password tidak sesuai.');
  }

  var challengeToken = Utilities.getUuid();
  CacheService.getScriptCache().put('MFA_' + challengeToken, JSON.stringify({
    ID_Admin: found.ID_Admin,
    Username: found.Username,
    Nama_Admin: found.Nama_Admin,
    Role: found.Role,
    Mfa_Hash: found.Mfa_Hash,
    Pin_Hash: found.Pin_Hash
  }), 300);

  return {
    mfaRequired: true,
    challengeToken: challengeToken,
    adminPreview: { Username: found.Username, Nama_Admin: found.Nama_Admin }
  };
}

function adminVerifyMfaStep2(challengeToken, mfaCode, pinCode) {
  if (!challengeToken) throw new Error('Sesi tantangan MFA tidak valid.');
  var raw = CacheService.getScriptCache().get('MFA_' + challengeToken);
  if (!raw) throw new Error('Sesi MFA telah kedaluwarsa. Silakan login ulang.');
  var ch = JSON.parse(raw);

  var mfaOk = verifySecretGas_(String(mfaCode || '').trim(), ch.Mfa_Hash);
  var pinOk = verifySecretGas_(String(pinCode || '').trim(), ch.Pin_Hash);
  if (!mfaOk || !pinOk) {
    throw new Error('MFA Security Password atau Kode PIN tidak sesuai.');
  }

  CacheService.getScriptCache().remove('MFA_' + challengeToken);
  var token = Utilities.getUuid() + '-' + Utilities.getUuid();
  var sessionObj = {
    ID_Admin: ch.ID_Admin,
    Username: ch.Username,
    Nama_Admin: ch.Nama_Admin,
    Role: ch.Role
  };
  CacheService.getScriptCache().put('SESSION_' + token, JSON.stringify(sessionObj), 21600);
  return { token: token, admin: sessionObj };
}

function requireAdminSession_(token) {
  if (!token) throw new Error('Sesi tidak valid. Silakan login kembali.');
  var cached = CacheService.getScriptCache().get('SESSION_' + token);
  if (!cached) throw new Error('Sesi berakhir atau tidak terautentikasi.');
  return JSON.parse(cached);
}

function adminLogout(token) {
  if (token) CacheService.getScriptCache().remove('SESSION_' + token);
  return { success: true };
}

/* ==================== PUBLIC API ==================== */

function getPublicData() {
  var settingRows = getSheetRecords_('SETTINGS');
  var settings = {};
  settingRows.forEach(function (r) { settings[r.Setting_Key] = r.Setting_Value; });

  return {
    settings: settings,
    packages: getSheetRecords_('PACKAGES').filter(function (p) { return p.Status === 'Aktif'; }),
    rentals: getSheetRecords_('RENTAL').filter(function (r) { return r.Status === 'Aktif'; }),
    adventures: getSheetRecords_('ADVENTURE').filter(function (a) { return a.Status === 'Aktif'; }),
    culinaries: getSheetRecords_('CULINARY').filter(function (c) { return c.Status === 'Aktif'; }),
    gallery: getSheetRecords_('GALLERY')
      .filter(function (g) { return g.Status === 'Aktif'; })
      .sort(function (a, b) { return Number(a.Urutan || 99) - Number(b.Urutan || 99); }),
    testimonials: getSheetRecords_('TESTIMONIALS').filter(function (t) { return t.Status === 'Aktif'; })
  };
}

function lookupPublicBooking_(code) {
  var all = getSheetRecords_('BOOKINGS');
  for (var i = 0; i < all.length; i++) {
    if (String(all[i].Kode_Booking).toUpperCase() === code) {
      var b = all[i];
      var wa = String(b.WhatsApp || '');
      return {
        Kode_Booking: b.Kode_Booking,
        Tanggal_Booking: b.Tanggal_Booking,
        Nama_Pelanggan: b.Nama_Pelanggan,
        WhatsApp_Masked: wa.length > 6 ? wa.slice(0, 4) + '****' + wa.slice(-3) : '****',
        Nama_Produk: b.Nama_Produk,
        Kategori: b.Kategori,
        Sub_Kategori: b.Sub_Kategori,
        Tanggal_Perjalanan: b.Tanggal_Perjalanan,
        Jumlah_Peserta: Number(b.Jumlah_Peserta) || 1,
        Kuantitas: Number(b.Kuantitas) || 1,
        Harga: Number(b.Harga) || 0,
        Total: Number(b.Total) || 0,
        Status_Booking: b.Status_Booking,
        Status_Pembayaran: b.Status_Pembayaran,
        Updated_At: b.Updated_At
      };
    }
  }
  throw new Error('Kode booking tidak ditemukan.');
}

/* ==================== BOOKING ENGINE (LOCKSERVICE) ==================== */

function createPublicBooking(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var nama = String(payload.nama_pelanggan || '').trim();
    var wa = String(payload.whatsapp || '').replace(/[^\\d]/g, '');
    if (wa.indexOf('0') === 0) wa = '62' + wa.slice(1);
    var tanggal = String(payload.tanggal_perjalanan || '').trim();
    var peserta = Math.max(1, parseInt(payload.jumlah_peserta, 10) || 1);
    var qty = Math.max(1, parseInt(payload.kuantitas, 10) || 1);

    if (nama.length < 2) throw new Error('Nama lengkap wajib diisi.');
    if (wa.length < 10) throw new Error('Nomor WhatsApp tidak valid.');
    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(tanggal)) throw new Error('Tanggal perjalanan wajib dipilih.');

    var harga = 0;
    var namaProduk = '';
    var subKategori = '';
    var kategori = String(payload.kategori || 'Paket Wisata');

    if (kategori === 'Paket Wisata') {
      var pkg = getSheetRecords_('PACKAGES').filter(function (p) { return p.ID_Paket === payload.id_produk && p.Status === 'Aktif'; })[0];
      if (!pkg) throw new Error('Paket wisata tidak ditemukan.');
      namaProduk = pkg.Nama_Paket; subKategori = pkg.Kategori; harga = Number(pkg.Harga) || 0;
    } else if (kategori === 'Rental') {
      var rnt = getSheetRecords_('RENTAL').filter(function (r) { return r.ID_Rental === payload.id_produk && r.Status === 'Aktif'; })[0];
      if (!rnt) throw new Error('Unit rental tidak ditemukan.');
      var existingBookings = getSheetRecords_('BOOKINGS');
      var used = 0;
      existingBookings.forEach(function (b) {
        if (b.ID_Produk === rnt.ID_Rental && String(b.Tanggal_Perjalanan).slice(0, 10) === tanggal && b.Status_Booking !== 'Cancelled') {
          used += Number(b.Kuantitas) || 0;
        }
      });
      if (qty > (Number(rnt.Jumlah_Unit) - used)) {
        throw new Error('Unit rental tidak mencukupi pada tanggal yang dipilih.');
      }
      namaProduk = rnt.Nama_Produk; subKategori = rnt.Kategori; harga = Number(rnt.Harga) || 0;
    } else if (kategori === 'Adventure') {
      var adv = getSheetRecords_('ADVENTURE').filter(function (a) { return a.ID_Adventure === payload.id_produk && a.Status === 'Aktif'; })[0];
      if (!adv) throw new Error('Aktivitas adventure tidak ditemukan.');
      namaProduk = adv.Nama_Aktivitas; subKategori = adv.Tingkat_Kesulitan; harga = Number(adv.Harga) || 0;
    } else if (kategori === 'Culinary') {
      var cul = getSheetRecords_('CULINARY').filter(function (c) { return c.ID_Culinary === payload.id_produk && c.Status === 'Aktif'; })[0];
      if (!cul) throw new Error('Destinasi kuliner tidak ditemukan.');
      namaProduk = cul.Nama_Destinasi; subKategori = 'Wisata Kuliner'; harga = Number(cul.Estimasi_Harga) || 0;
    }

    var now = new Date();
    var datePart = Utilities.formatDate(now, 'Asia/Jakarta', 'yyyyMMdd');
    var prefix = 'TT-LJ-' + datePart + '-';
    var bookings = getSheetRecords_('BOOKINGS');
    var maxSeq = 0;
    bookings.forEach(function (b) {
      var code = String(b.Kode_Booking || '');
      if (code.indexOf(prefix) === 0) {
        var seq = parseInt(code.slice(prefix.length), 10);
        if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
      }
    });

    var record = {
      ID_Booking: 'BKG-' + now.getTime(),
      Kode_Booking: prefix + Utilities.formatString('%04d', maxSeq + 1),
      Tanggal_Booking: now.toISOString(),
      Nama_Pelanggan: nama,
      WhatsApp: wa,
      Email: String(payload.email || '').trim(),
      ID_Produk: payload.id_produk,
      Nama_Produk: namaProduk,
      Kategori: kategori,
      Sub_Kategori: subKategori,
      Tanggal_Perjalanan: tanggal,
      Jumlah_Peserta: peserta,
      Kuantitas: qty,
      Harga: harga,
      Total: Math.round(harga * qty),
      Permintaan_Khusus: String(payload.permintaan_khusus || '').trim(),
      Catatan: String(payload.catatan || '').trim(),
      Status_Booking: 'Pending',
      Status_Pembayaran: 'Unpaid',
      Updated_At: now.toISOString()
    };

    upsertSheetRecord_('BOOKINGS', 'ID_Booking', record);
    syncCustomerFromBooking_(record);
    return record;
  } finally {
    lock.releaseLock();
  }
}

function syncCustomerFromBooking_(booking) {
  var customers = getSheetRecords_('CUSTOMERS');
  var found = null;
  for (var i = 0; i < customers.length; i++) {
    if (String(customers[i].WhatsApp) === String(booking.WhatsApp)) {
      found = customers[i]; break;
    }
  }
  if (!found) {
    upsertSheetRecord_('CUSTOMERS', 'ID_Customer', {
      ID_Customer: 'CST-' + Utilities.formatString('%04d', customers.length + 1),
      Nama: booking.Nama_Pelanggan,
      WhatsApp: booking.WhatsApp,
      Email: booking.Email,
      Total_Booking: 1,
      Total_Transaksi: booking.Total,
      Last_Booking: booking.Tanggal_Booking
    });
  } else {
    found.Nama = booking.Nama_Pelanggan;
    if (booking.Email) found.Email = booking.Email;
    found.Total_Booking = (Number(found.Total_Booking) || 0) + 1;
    found.Total_Transaksi = (Number(found.Total_Transaksi) || 0) + (Number(booking.Total) || 0);
    found.Last_Booking = booking.Tanggal_Booking;
    upsertSheetRecord_('CUSTOMERS', 'ID_Customer', found);
  }
}

/* ==================== ADMIN PROTECTED API & SAFE SYNC ==================== */

function getAdminDashboardData(token) {
  requireAdminSession_(token);
  var settingRows = getSheetRecords_('SETTINGS');
  var settings = {};
  settingRows.forEach(function (r) { settings[r.Setting_Key] = r.Setting_Value; });
  return {
    settings: settings,
    packages: getSheetRecords_('PACKAGES'),
    rentals: getSheetRecords_('RENTAL'),
    adventures: getSheetRecords_('ADVENTURE'),
    culinaries: getSheetRecords_('CULINARY'),
    bookings: getSheetRecords_('BOOKINGS'),
    customers: getSheetRecords_('CUSTOMERS'),
    gallery: getSheetRecords_('GALLERY'),
    testimonials: getSheetRecords_('TESTIMONIALS')
  };
}

function adminSaveEntity(token, sheetName, idColumn, record) {
  requireAdminSession_(token);
  var allowed = ['PACKAGES', 'RENTAL', 'ADVENTURE', 'CULINARY', 'GALLERY', 'BOOKINGS', 'TESTIMONIALS'];
  if (allowed.indexOf(sheetName) === -1) throw new Error('Sheet tidak diizinkan.');
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (!record[idColumn]) record[idColumn] = sheetName.slice(0, 3) + '-' + new Date().getTime();
    if (sheetName === 'BOOKINGS') record.Updated_At = new Date().toISOString();
    return upsertSheetRecord_(sheetName, idColumn, record);
  } finally {
    lock.releaseLock();
  }
}

function adminDeleteEntity(token, sheetName, idColumn, idValue) {
  requireAdminSession_(token);
  var allowed = ['PACKAGES', 'RENTAL', 'ADVENTURE', 'CULINARY', 'GALLERY', 'BOOKINGS', 'TESTIMONIALS'];
  if (allowed.indexOf(sheetName) === -1) throw new Error('Sheet tidak diizinkan.');
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    return { deleted: deleteSheetRecord_(sheetName, idColumn, idValue) };
  } finally {
    lock.releaseLock();
  }
}

function adminSaveSettings(token, settingsObj) {
  requireAdminSession_(token);
  return upsertSettingsMap_(settingsObj);
}

function upsertSettingsMap_(settingsObj) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName('SETTINGS');
    var rows = sheet.getDataRange().getValues();
    var nowIso = new Date().toISOString();
    var keyRowMap = {};
    for (var i = 1; i < rows.length; i++) {
      keyRowMap[String(rows[i][1]).trim()] = i + 1;
    }
    Object.keys(settingsObj).forEach(function (k) {
      if (keyRowMap[k]) {
        sheet.getRange(keyRowMap[k], 3, 1, 2).setValues([[String(settingsObj[k] || ''), nowIso]]);
      } else {
        sheet.appendRow(['SET-' + new Date().getTime(), k, String(settingsObj[k] || ''), nowIso]);
      }
    });
    return { success: true, updated_at: nowIso };
  } finally {
    lock.releaseLock();
  }
}

function syncSnapshotFromServer_(snapshot) {
  runSafeMigration();
  var counts = {};
  if (snapshot.settings) upsertSettingsMap_(snapshot.settings);
  var map = [
    ['packages', 'PACKAGES', 'ID_Paket'],
    ['rentals', 'RENTAL', 'ID_Rental'],
    ['adventures', 'ADVENTURE', 'ID_Adventure'],
    ['culinaries', 'CULINARY', 'ID_Culinary'],
    ['bookings', 'BOOKINGS', 'ID_Booking'],
    ['customers', 'CUSTOMERS', 'ID_Customer'],
    ['gallery', 'GALLERY', 'ID_Gallery'],
    ['testimonials', 'TESTIMONIALS', 'ID_Testimoni']
  ];
  map.forEach(function (cfg) {
    var list = snapshot[cfg[0]] || [];
    list.forEach(function (rec) { upsertSheetRecord_(cfg[1], cfg[2], rec); });
    counts[cfg[1]] = list.length;
  });
  return { ok: true, synced: counts, timestamp: new Date().toISOString() };
}
`;
}
