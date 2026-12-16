import { useEffect, useState } from 'react';
import {
  Check,
  CloudUpload,
  Copy,
  Database,
  Download,
  Globe,
  KeyRound,
  Link2,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type { WebsiteSettings } from '../../shared/types';
import { api, readImageFileAsDataUrl } from '../../utils/api';
import { resolveAssetUrl } from '../../utils/assets';

interface AdminSettingsPanelProps {
  token: string;
  settings: WebsiteSettings;
  onSaved: (next: WebsiteSettings) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

/* ==================== 2-FILE GOOGLE APPS SCRIPT MODULE (code.gs & setup.gs) ==================== */

export function AdminGasExportPanel({
  token,
  gasUrl,
  onGasUrlChange,
  onNotify,
}: {
  token: string;
  gasUrl?: string;
  onGasUrlChange?: (url: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}) {
  const [files, setFiles] = useState<Record<'setup.gs' | 'code.gs', string> | null>(null);
  const [activeFile, setActiveFile] = useState<'setup.gs' | 'code.gs'>('setup.gs');
  const [copied, setCopied] = useState(false);
  const [localGasUrl, setLocalGasUrl] = useState(gasUrl || '');
  const [testing, setTesting] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    setLocalGasUrl(gasUrl || '');
  }, [gasUrl]);

  useEffect(() => {
    api
      .getGasExport(token)
      .then((res) => setFiles(res.files))
      .catch((err) => onNotify('error', err instanceof Error ? err.message : 'Gagal memuat kode Apps Script.'));
  }, [token, onNotify]);

  const handleCopy = async () => {
    if (!files) return;
    await navigator.clipboard.writeText(files[activeFile]);
    setCopied(true);
    onNotify('success', `Kode ${activeFile} berhasil disalin ke clipboard.`);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = (name: 'setup.gs' | 'code.gs') => {
    if (!files) return;
    const blob = new Blob([files[name]], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleTestGas = async () => {
    const target = localGasUrl.trim();
    if (!target) {
      onNotify('error', 'Masukkan URL Google Apps Script Web App terlebih dahulu.');
      return;
    }
    setTesting(true);
    try {
      await api.testGasConnection(token, target);
      onNotify('success', 'Koneksi server Google Apps Script berhasil terhubung!');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Gagal menguji koneksi Apps Script.');
    } finally {
      setTesting(false);
    }
  };

  const handleSyncGas = async () => {
    const target = localGasUrl.trim();
    if (!target) {
      onNotify('error', 'Masukkan URL Google Apps Script Web App terlebih dahulu.');
      return;
    }
    setSyncing(true);
    try {
      await api.syncToGas(token, target);
      onNotify('success', 'Snapshot database berhasil disinkronkan ke Google Sheets!');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Gagal menyinkronkan ke Apps Script.');
    } finally {
      setSyncing(false);
    }
  };

  const inputClass =
    'w-full min-w-0 max-w-full px-3.5 py-2.5 text-xs font-mono border border-neutral-300 dark:border-[#304039] rounded-lg bg-white dark:bg-[#101714] text-[#141917] dark:text-[#F2F5F3]';

  return (
    <div
      data-testid="gas-integration-section"
      className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl p-4 sm:p-6 space-y-5 min-w-0 max-w-full overflow-hidden"
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--brand-accent)]">
          <Link2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Integrasi Server & Database Google Apps Script (2 File)</span>
        </div>
        <h3 className="mt-1 font-display text-base sm:text-lg font-bold text-[#141917] dark:text-[#F2F5F3] break-words">
          Google Sheets Database — <span className="font-mono">setup.gs</span> &{' '}
          <span className="font-mono">code.gs</span>
        </h3>
        <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-1 leading-relaxed break-words">
          Salin kedua kode berikut ke Google Apps Script Anda (<span className="font-mono">setup.gs</span> untuk membuat 9 Sheet + Safe Migration + akun MFA/PIN, dan{' '}
          <span className="font-mono">code.gs</span> untuk REST API Web App). Setelah Deploy sebagai Web App, tempel URL <span className="font-mono">/exec</span> di bawah ini agar sinkron dengan Vercel & GitHub Pages.
        </p>
      </div>

      {/* GAS Endpoint URL + Test & Sync */}
      <div className="p-3.5 sm:p-4 rounded-xl bg-[#FAF9F6] dark:bg-[#101714] border border-neutral-200 dark:border-[#26322D] space-y-3 min-w-0">
        <label htmlFor="gas-webapp-url" className="block text-xs font-semibold text-[#141917] dark:text-[#F2F5F3] break-words">
          URL Web App Google Apps Script (<span className="font-mono break-all">https://script.google.com/macros/s/.../exec</span>)
        </label>
        <div className="flex flex-col sm:flex-row gap-2 min-w-0">
          <input
            id="gas-webapp-url"
            type="url"
            value={localGasUrl}
            onChange={(e) => {
              setLocalGasUrl(e.target.value);
              onGasUrlChange?.(e.target.value);
            }}
            placeholder="https://script.google.com/macros/s/AKfycb.../exec"
            className={inputClass}
          />
          <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={testing}
              onClick={handleTestGas}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-[#141917] dark:text-[#F2F5F3] border border-neutral-300 dark:border-[#32433B] hover:bg-neutral-100 dark:hover:bg-[#1E2824] rounded-lg whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {testing ? 'Menguji...' : 'Test Koneksi'}
            </button>
            <button
              type="button"
              disabled={syncing}
              onClick={handleSyncGas}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-white rounded-lg whitespace-nowrap hover:opacity-95"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <CloudUpload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {syncing ? 'Sinkron...' : 'Sinkron ke Sheets'}
            </button>
          </div>
        </div>
      </div>

      {/* 2-Tab Code Switcher: setup.gs & code.gs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Kode Google Apps Script"
          className="grid grid-cols-2 sm:flex gap-1.5 p-1 bg-neutral-100 dark:bg-[#101714] border border-neutral-200 dark:border-[#26322D] rounded-xl w-full sm:w-auto"
        >
          {(['setup.gs', 'code.gs'] as const).map((fname) => (
            <button
              key={fname}
              type="button"
              role="tab"
              data-testid={`gas-tab-${fname}`}
              aria-selected={activeFile === fname}
              onClick={() => setActiveFile(fname)}
              className={`px-3 sm:px-4 py-2 text-xs font-mono font-semibold rounded-lg transition-colors text-center ${
                activeFile === fname
                  ? 'bg-white dark:bg-[#212E28] text-[#141917] dark:text-[#F2F5F3] shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              {fname}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            disabled={!files}
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 text-xs font-semibold text-white rounded-lg whitespace-nowrap"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            {copied ? <Check className="w-4 h-4 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
            {copied ? 'Tersalin' : `Salin ${activeFile}`}
          </button>
          <button
            type="button"
            disabled={!files}
            onClick={() => handleDownload(activeFile)}
            className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 text-xs font-semibold text-[#141917] dark:text-[#F2F5F3] border border-neutral-300 dark:border-[#32433B] hover:bg-neutral-50 dark:hover:bg-[#1E2824] rounded-lg whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" />
            Unduh {activeFile}
          </button>
        </div>
      </div>

      <div className="bg-[#0F1512] text-neutral-100 rounded-xl border border-neutral-800 overflow-hidden max-w-full min-w-0">
        <div className="px-3.5 sm:px-4 py-2.5 border-b border-neutral-800 text-[11px] sm:text-xs font-mono text-neutral-400 flex flex-wrap justify-between gap-2">
          <span>{activeFile}</span>
          <span>Google Sheets (9 Sheet · Safe Migration · MFA & PIN · LockService)</span>
        </div>
        <pre className="p-3 sm:p-4 text-[11px] sm:text-xs font-mono overflow-x-auto max-h-[380px] sm:max-h-[420px] max-w-full leading-relaxed">
          <code>{files ? files[activeFile] : 'Memuat kode Google Apps Script...'}</code>
        </pre>
      </div>

      {/* Vercel & GitHub Pages Deploy Summary */}
      <div className="p-3.5 sm:p-4 rounded-xl bg-[#EFE9DF]/60 dark:bg-[#1A2420] border border-neutral-200 dark:border-[#26322D] text-xs text-neutral-700 dark:text-neutral-300 space-y-1.5 break-words">
        <p className="font-display font-bold text-[#141917] dark:text-[#F2F5F3]">
          Siap Deploy ke Vercel (vercel.app) & GitHub Pages (github.io)
        </p>
        <p>
          • <strong>Vercel:</strong> Konfigurasi <span className="font-mono">vercel.json</span> sudah terpasang — cukup hubungkan repo di Vercel dan isi environment variable <span className="font-mono break-all">VITE_GAS_WEBAPP_URL</span> dengan URL Apps Script Web App Anda.
        </p>
        <p>
          • <strong>GitHub Pages:</strong> Workflow otomatis <span className="font-mono break-all">.github/workflows/deploy-pages.yml</span> + relative asset build & <span className="font-mono">404.html</span> sudah siap aktif pada branch <span className="font-mono">main</span>.
        </p>
      </div>
    </div>
  );
}

/* ==================== MAIN ADMIN SETTINGS PANEL ==================== */

export function AdminSettingsPanel({
  token,
  settings,
  onSaved,
  onNotify,
}: AdminSettingsPanelProps) {
  const [form, setForm] = useState<WebsiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [migrating, setMigrating] = useState(false);

  // Admin credential / MFA / PIN rotation state
  const [currentPin, setCurrentPin] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newMfa, setNewMfa] = useState('');
  const [newPin, setNewPin] = useState('');
  const [updatingCreds, setUpdatingCreds] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleUploadImage = async (
    field: 'logo_url' | 'hero_image_url',
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file, field === 'logo_url' ? 800 : 1600);
      setForm((prev) => ({ ...prev, [field]: dataUrl }));
      onNotify(
        'info',
        field === 'logo_url'
          ? 'Pratinjau logo resmi dimuat. Klik Simpan Pengaturan.'
          : 'Gambar hero dimuat. Klik Simpan Pengaturan.',
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Gagal membaca file gambar.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateSettings(token, form);
      onSaved(res.settings);
      onNotify('success', 'Pengaturan website, logo, dan URL Apps Script berhasil disimpan.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  const handleSafeMigration = async () => {
    setMigrating(true);
    try {
      const res = await api.runSafeMigration(token);
      onNotify(
        'success',
        `Safe Migration selesai. ${res.result.preservedBookings} booking & ${res.result.preservedCustomers} pelanggan tetap aman.`,
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Safe migration gagal.');
    } finally {
      setMigrating(false);
    }
  };

  const handleUpdateCredentials = async () => {
    if (!currentPin.trim()) {
      onNotify('error', 'Masukkan Kode PIN saat ini untuk mengonfirmasi perubahan keamanan.');
      return;
    }
    if (!newPassword.trim() && !newMfa.trim() && !newPin.trim()) {
      onNotify('error', 'Isi minimal satu field baru (Password / MFA / PIN).');
      return;
    }
    setUpdatingCreds(true);
    try {
      await api.updateAdminCredentials(token, {
        currentPin: currentPin.trim(),
        newPassword: newPassword.trim() || undefined,
        newMfa: newMfa.trim() || undefined,
        newPin: newPin.trim() || undefined,
      });
      setCurrentPin('');
      setNewPassword('');
      setNewMfa('');
      setNewPin('');
      onNotify('success', 'Kredensial keamanan admin (Password / MFA / PIN) berhasil diperbarui.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Gagal memperbarui kredensial.');
    } finally {
      setUpdatingCreds(false);
    }
  };

  const cardClass =
    'bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl p-4 sm:p-6 space-y-4 min-w-0';
  const inputClass =
    'w-full min-w-0 max-w-full px-3 py-2 border border-neutral-300 dark:border-[#304039] rounded-lg bg-white dark:bg-[#101714] text-[#141917] dark:text-[#F2F5F3]';

  return (
    <div className="space-y-6 sm:space-y-8 max-w-4xl w-full min-w-0">
      <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#141917] dark:text-[#F2F5F3]">
              Pengaturan Website, Logo Brand & Database Apps Script
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Semua perubahan langsung diterapkan ke Navbar, Splash Loader, Hero, Kontak, Voucher Booking, dan Footer publik.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-lg whitespace-nowrap shrink-0"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        </div>

        {/* Official Logo Upload */}
        <section className={cardClass}>
          <div>
            <h3 className="font-display text-base font-bold text-[#141917] dark:text-[#F2F5F3]">
              Logo Resmi Brand (Proporsi Asli Terjaga)
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Default menggunakan logo resmi Panorama Trip. Anda dapat mengganti dengan unggahan PNG/WEBP/JPG kapan saja.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 sm:gap-5">
            <div className="w-full sm:w-48 h-24 rounded-xl border border-dashed border-neutral-300 dark:border-[#32433B] bg-[#FAF9F6] dark:bg-[#101714] flex items-center justify-center p-3">
              {form.logo_url ? (
                <img
                  src={resolveAssetUrl(form.logo_url)}
                  alt="Pratinjau Logo Resmi"
                  className="max-h-full max-w-full object-contain rounded-lg"
                />
              ) : (
                <span className="text-xs text-neutral-400 text-center">Belum ada logo resmi</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white rounded-lg cursor-pointer"
                style={{ backgroundColor: 'var(--brand-accent)' }}
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                Unggah Logo Resmi
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => handleUploadImage('logo_url', e)}
                />
              </label>
              {form.logo_url && (
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, logo_url: '' }))}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Hapus Logo
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-neutral-100 dark:border-[#222D28] text-sm">
            <div>
              <label htmlFor="set-primary-color" className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">
                Warna Utama Brand (Sesuaikan dengan Logo)
              </label>
              <div className="flex items-center gap-2.5">
                <input
                  id="set-primary-color"
                  type="color"
                  value={form.brand_primary_color}
                  onChange={(e) => setForm({ ...form, brand_primary_color: e.target.value })}
                  className="w-11 h-10 rounded border border-neutral-300 dark:border-[#304039] cursor-pointer"
                />
                <input
                  type="text"
                  value={form.brand_primary_color}
                  onChange={(e) => setForm({ ...form, brand_primary_color: e.target.value })}
                  className="flex-1 px-3 py-2 text-xs font-mono border border-neutral-300 dark:border-[#304039] rounded-lg bg-white dark:bg-[#101714] text-[#141917] dark:text-[#F2F5F3]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="set-accent-color" className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">
                Warna Aksen CTA (Sunset Orange / Aksen Logo)
              </label>
              <div className="flex items-center gap-2.5">
                <input
                  id="set-accent-color"
                  type="color"
                  value={form.brand_accent_color}
                  onChange={(e) => setForm({ ...form, brand_accent_color: e.target.value })}
                  className="w-11 h-10 rounded border border-neutral-300 dark:border-[#304039] cursor-pointer"
                />
                <input
                  type="text"
                  value={form.brand_accent_color}
                  onChange={(e) => setForm({ ...form, brand_accent_color: e.target.value })}
                  className="flex-1 px-3 py-2 text-xs font-mono border border-neutral-300 dark:border-[#304039] rounded-lg bg-white dark:bg-[#101714] text-[#141917] dark:text-[#F2F5F3]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Business Identity & Contact */}
        <section className={`${cardClass} text-sm`}>
          <h3 className="font-display text-base font-bold text-[#141917] dark:text-[#F2F5F3]">
            Identitas Bisnis & Informasi Kontak
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">Nama Bisnis</label>
              <input
                value={form.business_name}
                onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">Tagline</label>
              <input
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">
                Nomor WhatsApp Admin (Format 628xxx)
              </label>
              <input
                value={form.whatsapp_number}
                onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
                placeholder="6281234567890"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">Email Resmi</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">Alamat Bisnis</label>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">Jam Operasional</label>
              <input
                value={form.operating_hours}
                onChange={(e) => setForm({ ...form, operating_hours: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">Tautan Google Maps</label>
              <input
                value={form.google_maps_url}
                onChange={(e) => setForm({ ...form, google_maps_url: e.target.value })}
                placeholder="https://maps.google.com/..."
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">URL Instagram</label>
              <input
                value={form.instagram_url}
                onChange={(e) => setForm({ ...form, instagram_url: e.target.value })}
                placeholder="https://instagram.com/..."
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">URL Facebook</label>
              <input
                value={form.facebook_url}
                onChange={(e) => setForm({ ...form, facebook_url: e.target.value })}
                placeholder="https://facebook.com/..."
                className={inputClass}
              />
            </div>
          </div>
        </section>

        {/* Homepage & About Content */}
        <section className={`${cardClass} text-sm`}>
          <h3 className="font-display text-base font-bold text-[#141917] dark:text-[#F2F5F3]">
            Konten Homepage, Tentang Kami & Footer
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">
                Foto Hero Homepage (URL atau Unggah)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={form.hero_image_url}
                  onChange={(e) => setForm({ ...form, hero_image_url: e.target.value })}
                  className={`${inputClass} text-xs flex-1`}
                />
                <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-neutral-300 dark:border-[#32433B] hover:bg-neutral-50 dark:hover:bg-[#1E2824] rounded-lg cursor-pointer whitespace-nowrap text-[#141917] dark:text-[#F2F5F3]">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  Unggah Hero
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => handleUploadImage('hero_image_url', e)}
                  />
                </label>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">Headline Hero</label>
              <input
                value={form.hero_headline}
                onChange={(e) => setForm({ ...form, hero_headline: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">Deskripsi Hero</label>
              <textarea
                rows={2}
                value={form.hero_description}
                onChange={(e) => setForm({ ...form, hero_description: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">Profil Tentang Kami</label>
              <textarea
                rows={2}
                value={form.about_profile}
                onChange={(e) => setForm({ ...form, about_profile: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">Deskripsi Bisnis</label>
              <textarea
                rows={2}
                value={form.about_description}
                onChange={(e) => setForm({ ...form, about_description: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">Visi</label>
                <textarea
                  rows={3}
                  value={form.about_vision}
                  onChange={(e) => setForm({ ...form, about_vision: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">
                  Misi (pisahkan poin dengan |)
                </label>
                <textarea
                  rows={3}
                  value={form.about_mission}
                  onChange={(e) => setForm({ ...form, about_mission: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">Informasi Footer</label>
              <input
                value={form.footer_info}
                onChange={(e) => setForm({ ...form, footer_info: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
        </section>

        {/* Embedded Google Apps Script (2 Files: setup.gs & code.gs) inside Pengaturan Dashboard Admin */}
        <AdminGasExportPanel
          token={token}
          gasUrl={form.gas_webapp_url}
          onGasUrlChange={(url) => setForm((prev) => ({ ...prev, gas_webapp_url: url }))}
          onNotify={onNotify}
        />

        {/* Save button bottom */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-lg"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            {saving ? 'Menyimpan...' : 'Simpan Semua Pengaturan'}
          </button>
        </div>
      </form>

      {/* Admin Security Rotation (Password / MFA / PIN) */}
      <section className={cardClass}>
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--brand-primary)] dark:text-emerald-400">
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          <span>Keamanan Akun Admin (Password · MFA · Kode PIN)</span>
        </div>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Semua kredensial disimpan menggunakan hash kriptografi salted (scrypt) di server. Masukkan Kode PIN saat ini untuk mengubah Password, MFA Security Password, atau PIN.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">
              Kode PIN Saat Ini (Wajib) *
            </label>
            <input
              type="password"
              inputMode="numeric"
              value={currentPin}
              onChange={(e) => setCurrentPin(e.target.value)}
              placeholder="PIN aktif saat ini"
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">
              Password Baru (Opsional, min. 8 karakter)
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Kosongkan jika tidak diubah"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">
              MFA Security Password Baru (Opsional)
            </label>
            <input
              type="password"
              inputMode="numeric"
              value={newMfa}
              onChange={(e) => setNewMfa(e.target.value)}
              placeholder="Min. 6 digit"
              className={`${inputClass} font-mono`}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1 text-[#141917] dark:text-[#F2F5F3]">
              Kode PIN Baru (Opsional)
            </label>
            <input
              type="password"
              inputMode="numeric"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
              placeholder="Min. 6 digit"
              className={`${inputClass} font-mono`}
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="button"
            disabled={updatingCreds}
            onClick={handleUpdateCredentials}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white rounded-lg"
            style={{ backgroundColor: 'var(--brand-accent)' }}
          >
            <KeyRound className="w-4 h-4" aria-hidden="true" />
            {updatingCreds ? 'Memperbarui...' : 'Perbarui Keamanan Admin'}
          </button>
        </div>
      </section>

      {/* Safe Migration Utility */}
      <section className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl p-4 sm:p-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-display text-base font-bold text-[#141917] dark:text-[#F2F5F3]">
            Pemeliharaan Database (Safe Migration)
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Memeriksa kelengkapan seluruh 9 tabel database tanpa pernah menghapus data booking atau pelanggan yang sudah ada.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSafeMigration}
          disabled={migrating}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#141917] dark:text-[#F2F5F3] border border-neutral-300 dark:border-[#32433B] hover:bg-neutral-50 dark:hover:bg-[#1E2824] rounded-lg whitespace-nowrap shrink-0"
        >
          <Database className="w-4 h-4" aria-hidden="true" />
          {migrating ? 'Memeriksa...' : 'Jalankan Safe Migration'}
        </button>
      </section>
    </div>
  );
}
