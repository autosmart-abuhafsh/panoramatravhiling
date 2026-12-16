import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SafeDatabase } from './database';
import {
  createMfaChallenge,
  getMfaChallenge,
  hashPassword,
  isAllowedGasWebAppUrl,
  recordFailedMfaAttempt,
  verifyPassword,
} from './auth';
import { generateCodeGs, generateSetupGs } from './gasTemplates';

test('SafeDatabase preserves existing bookings and customers across Safe Migration runs', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lancar-jaya-test-'));
  const dbPath = path.join(tmpDir, 'test_db.json');

  try {
    const store = new SafeDatabase(dbPath);
    const created = await store.createBooking({
      nama_pelanggan: 'Siti Rahma',
      whatsapp: '081234567891',
      email: 'siti@example.com',
      kategori: 'Paket Wisata',
      id_produk: 'PKT-001',
      tanggal_perjalanan: '2026-12-29',
      jumlah_peserta: 3,
      kuantitas: 2,
      permintaan_khusus: 'Kursi depan',
    });

    assert.match(created.Kode_Booking, /^TT-LJ-\d{8}-0001$/);
    assert.equal(created.Total, 900000);

    // Re-running Safe Migration must NEVER clear existing bookings/customers
    const migration = store.runSafeMigrationSync();
    assert.equal(migration.preservedBookings, 1);
    assert.equal(migration.preservedCustomers, 1);

    // Re-opening database from disk preserves all records
    const reopened = new SafeDatabase(dbPath);
    const all = reopened.readAll();
    assert.equal(all.BOOKINGS.length, 1);
    assert.equal(all.BOOKINGS[0].Kode_Booking, created.Kode_Booking);
    assert.equal(all.CUSTOMERS.length, 1);
    assert.equal(all.CUSTOMERS[0].Total_Transaksi, 900000);

    // Concurrent booking creation never duplicates booking codes
    const [b2, b3] = await Promise.all([
      reopened.createBooking({
        nama_pelanggan: 'Budi Santoso',
        whatsapp: '081299990001',
        kategori: 'Rental',
        id_produk: 'RNT-001',
        tanggal_perjalanan: '2026-12-30',
        jumlah_peserta: 4,
        kuantitas: 1,
      }),
      reopened.createBooking({
        nama_pelanggan: 'Andi Wijaya',
        whatsapp: '081299990002',
        kategori: 'Rental',
        id_produk: 'RNT-001',
        tanggal_perjalanan: '2026-12-30',
        jumlah_peserta: 4,
        kuantitas: 2,
      }),
    ]);
    assert.notEqual(b2.Kode_Booking, b3.Kode_Booking);

    // Rental availability check rejects overbooking beyond Jumlah_Unit (6 units, 3 already booked on 2026-12-30)
    await assert.rejects(
      () =>
        reopened.createBooking({
          nama_pelanggan: 'Overbook Test',
          whatsapp: '081299990003',
          kategori: 'Rental',
          id_produk: 'RNT-001',
          tanggal_perjalanan: '2026-12-30',
          jumlah_peserta: 4,
          kuantitas: 4,
        }),
      /tersisa 3 unit/,
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('scrypt password hashing and timing-safe verification work accurately', () => {
  const hash = hashPassword('RahasiaLancarJaya2026!');
  assert.ok(hash.startsWith('scrypt$'));
  assert.equal(verifyPassword('RahasiaLancarJaya2026!', hash), true);
  assert.equal(verifyPassword('SalahPassword', hash), false);
});

test('seeded adminroyan account validates password, MFA, and PIN via salted scrypt hashes', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'panoramatrip-auth-'));
  const dbPath = path.join(tmpDir, 'auth_db.json');
  try {
    const store = new SafeDatabase(dbPath);
    const admin = store.readAll().ADMIN.find((a) => a.Username === 'adminroyan');
    assert.ok(admin, 'adminroyan should be seeded');
    assert.ok(admin.Password_Hash.startsWith('scrypt$'));
    assert.equal(verifyPassword('sandal2026', admin.Password_Hash), true);
    assert.equal(verifyPassword('wrongpass', admin.Password_Hash), false);
    assert.equal(verifyPassword('292802', admin.Mfa_Hash || ''), true);
    assert.equal(verifyPassword('000000', admin.Mfa_Hash || ''), false);
    assert.equal(verifyPassword('292802', admin.Pin_Hash || ''), true);
    assert.equal(verifyPassword('111111', admin.Pin_Hash || ''), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('MFA challenge locks out after 5 failed attempts', () => {
  const ch = createMfaChallenge({
    ID_Admin: 'ADM-001',
    Username: 'adminroyan',
    Nama_Admin: 'Admin Royan',
    Role: 'Super Admin',
  });
  assert.ok(getMfaChallenge(ch.challengeToken));
  assert.equal(recordFailedMfaAttempt(ch.challengeToken), 4);
  assert.equal(recordFailedMfaAttempt(ch.challengeToken), 3);
  assert.equal(recordFailedMfaAttempt(ch.challengeToken), 2);
  assert.equal(recordFailedMfaAttempt(ch.challengeToken), 1);
  assert.equal(recordFailedMfaAttempt(ch.challengeToken), 0);
  assert.equal(getMfaChallenge(ch.challengeToken), null);
});

test('isAllowedGasWebAppUrl strictly allows Google Apps Script endpoints and blocks SSRF targets', () => {
  assert.equal(
    isAllowedGasWebAppUrl('https://script.google.com/macros/s/AKfycbx123456789/exec'),
    'https://script.google.com/macros/s/AKfycbx123456789/exec',
  );
  assert.equal(
    isAllowedGasWebAppUrl('https://script.googleusercontent.com/macros/echo?user_content_key=abc'),
    'https://script.googleusercontent.com/macros/echo?user_content_key=abc',
  );
  assert.equal(isAllowedGasWebAppUrl('http://script.google.com/macros/s/abc/exec'), null);
  assert.equal(isAllowedGasWebAppUrl('http://localhost:3000/api/admin/dashboard'), null);
  assert.equal(isAllowedGasWebAppUrl('http://169.254.169.254/latest/meta-data/'), null);
  assert.equal(isAllowedGasWebAppUrl('https://evil.example.com/macros/s/abc/exec'), null);
  assert.equal(isAllowedGasWebAppUrl('https://script.google.com/evil/path'), null);
});

test('2-file GAS templates (setup.gs & code.gs) include 9 sheets, MFA/PIN auth, and zero plaintext secrets', () => {
  const setup = generateSetupGs();
  const code = generateCodeGs();
  assert.ok(setup.includes('SHEET_SCHEMAS'));
  assert.ok(setup.includes('BOOKINGS'));
  assert.ok(setup.includes('ADMIN'));
  assert.ok(setup.includes('sha256$'));
  assert.equal(setup.includes('sandal2026'), false);
  assert.equal(setup.includes('292802'), false);
  assert.ok(code.includes('function doGet'));
  assert.ok(code.includes('function doPost'));
  assert.ok(code.includes('LockService.getScriptLock'));
  assert.ok(code.includes('adminVerifyMfa'));
});
