import { useState } from 'react';
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import type { WebsiteSettings } from '../../shared/types';
import { useI18n } from '../../shared/i18n';
import { api, type AdminAuthStatus, type AdminUser } from '../../utils/api';
import { BrandMark } from '../ui/BrandMark';

interface AdminAuthGateProps {
  authStatus: AdminAuthStatus;
  settings: WebsiteSettings;
  onAuthenticated: (token: string, admin: AdminUser) => void;
  onBackPublic: () => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function AdminAuthGate({
  authStatus,
  settings,
  onAuthenticated,
  onBackPublic,
  onNotify,
}: AdminAuthGateProps) {
  const { locale, t } = useI18n();
  const [username, setUsername] = useState(authStatus.needsSetup ? 'adminroyan' : '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [namaAdmin, setNamaAdmin] = useState('Admin Panorama Trip');

  // Step 2 MFA + PIN challenge state (strictly in memory)
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [adminPreview, setAdminPreview] = useState<{ Username: string; Nama_Admin: string } | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [pinCode, setPinCode] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password administrator minimal 8 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak cocok.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.bootstrapAdmin({
        username: username.trim(),
        password,
        nama_admin: namaAdmin.trim(),
      });
      onNotify('success', 'Akun administrator berhasil diinisialisasi.');
      onAuthenticated(res.token, res.admin);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat akun administrator.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStep1Login = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError(
        locale === 'en'
          ? 'Admin ID and password are required.'
          : 'ID Admin dan password wajib diisi.',
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.loginAdmin({ username: username.trim(), password });
      setChallengeToken(res.challengeToken);
      setAdminPreview(res.adminPreview);
      setMfaCode('');
      setPinCode('');
      onNotify(
        'info',
        locale === 'en'
          ? 'Credentials accepted. Complete MFA & PIN verification.'
          : 'ID & Password valid. Lanjutkan verifikasi MFA & Kode PIN.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ID Admin atau password salah.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStep2VerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challengeToken) return;
    setError('');
    if (!mfaCode.trim() || !pinCode.trim()) {
      setError(
        locale === 'en'
          ? 'Both MFA Security Password and PIN Code are required.'
          : 'MFA Security Password dan Kode PIN wajib diisi.',
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.verifyMfa({
        challengeToken,
        mfaCode: mfaCode.trim(),
        pinCode: pinCode.trim(),
      });
      onNotify('success', `Selamat datang, ${res.admin.Nama_Admin}.`);
      onAuthenticated(res.token, res.admin);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Verifikasi MFA atau PIN gagal.';
      setError(msg);
      if (msg.toLowerCase().includes('kedaluwarsa') || msg.toLowerCase().includes('terkunci')) {
        setChallengeToken(null);
        setAdminPreview(null);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full min-w-0 max-w-full px-3.5 py-2.5 text-sm border border-neutral-300 dark:border-[#304039] rounded-lg bg-white dark:bg-[#101714] text-[#141917] dark:text-[#F2F5F3] placeholder:text-neutral-400 focus:outline-2 focus:outline-[var(--brand-primary)]';

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1210] flex flex-col justify-center px-4 py-8 sm:py-12 transition-colors overflow-x-clip">
      <div className="max-w-md w-full mx-auto min-w-0">
        <button
          type="button"
          onClick={onBackPublic}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-600 dark:text-neutral-300 hover:text-[#141917] dark:hover:text-white mb-6 sm:mb-8"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          {t('admin.backPublic')}
        </button>

        <div className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-2xl p-5 sm:p-9 shadow-xs min-w-0">
          <div className="mb-5 sm:mb-6">
            <BrandMark
              businessName={settings.business_name}
              logoUrl={settings.logo_url}
              heightClass="h-8 sm:h-9"
            />
          </div>

          {authStatus.needsSetup ? (
            <>
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--brand-primary)] dark:text-emerald-400">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Inisialisasi Administrator Pertama Kali</span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-bold text-[#141917] dark:text-[#F2F5F3]">
                Buat Akun Super Admin
              </h1>
              <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                Tetapkan kredensial utama Anda—password di-hash aman di server dan form ini akan terkunci otomatis setelah selesai.
              </p>

              <form onSubmit={handleBootstrap} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="setup-nama"
                    className="block text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] mb-1"
                  >
                    Nama Administrator
                  </label>
                  <input
                    id="setup-nama"
                    type="text"
                    required
                    value={namaAdmin}
                    onChange={(e) => setNamaAdmin(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label
                    htmlFor="setup-user"
                    className="block text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] mb-1"
                  >
                    ID Admin (Username)
                  </label>
                  <input
                    id="setup-user"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label
                    htmlFor="setup-pass"
                    className="block text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] mb-1"
                  >
                    Password (Minimal 8 Karakter)
                  </label>
                  <input
                    id="setup-pass"
                    type="password"
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label
                    htmlFor="setup-pass-confirm"
                    className="block text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] mb-1"
                  >
                    Konfirmasi Password
                  </label>
                  <input
                    id="setup-pass-confirm"
                    type="password"
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={inputClass}
                  />
                </div>

                {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 text-sm font-semibold text-white rounded-lg hover:opacity-95 disabled:opacity-50"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  {submitting ? 'Mengamankan Akun...' : 'Simpan & Masuk Dashboard'}
                </button>
              </form>
            </>
          ) : challengeToken && adminPreview ? (
            <>
              {/* STEP 2: MFA SECURITY PASSWORD + 6-DIGIT PIN */}
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--brand-accent)]">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Tahap 2 / 2 · Multi-Factor Authentication (MFA & PIN)</span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-bold text-[#141917] dark:text-[#F2F5F3]">
                {t('admin.mfaStepTitle')}
              </h1>
              <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
                {t('admin.mfaStepDesc')}
              </p>

              <div className="mt-4 px-3.5 py-2.5 rounded-lg bg-[#EFE9DF]/70 dark:bg-[#1A2420] border border-neutral-200 dark:border-[#26322D] text-xs flex flex-wrap items-center justify-between gap-2">
                <span className="text-neutral-700 dark:text-neutral-200 min-w-0 break-all">
                  Akun: <strong className="font-mono">@{adminPreview.Username}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setChallengeToken(null);
                    setAdminPreview(null);
                    setError('');
                  }}
                  className="font-semibold text-[var(--brand-primary)] dark:text-emerald-400 hover:underline shrink-0"
                >
                  {t('admin.changeAccount')}
                </button>
              </div>

              <form onSubmit={handleStep2VerifyMfa} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="login-mfa"
                    className="block text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] mb-1"
                  >
                    {t('admin.mfaLabel')}
                  </label>
                  <div className="relative">
                    <KeyRound
                      className="w-4 h-4 text-neutral-400 absolute left-3 top-3"
                      aria-hidden="true"
                    />
                    <input
                      id="login-mfa"
                      data-testid="admin-mfa-input"
                      type="password"
                      inputMode="numeric"
                      required
                      autoComplete="one-time-code"
                      value={mfaCode}
                      onChange={(e) => setMfaCode(e.target.value)}
                      placeholder="Masukkan MFA Security Password"
                      className={`${inputClass} pl-9 font-mono tracking-widest`}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-pin"
                    className="block text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] mb-1"
                  >
                    {t('admin.pinLabel')}
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-neutral-400 absolute left-3 top-3"
                      aria-hidden="true"
                    />
                    <input
                      id="login-pin"
                      data-testid="admin-pin-input"
                      type="password"
                      inputMode="numeric"
                      maxLength={8}
                      required
                      autoComplete="off"
                      value={pinCode}
                      onChange={(e) => setPinCode(e.target.value)}
                      placeholder="Masukkan Kode PIN 6-digit"
                      className={`${inputClass} pl-9 font-mono tracking-widest`}
                    />
                  </div>
                </div>

                {error && (
                  <p data-testid="admin-auth-error" className="text-xs font-medium text-red-600 dark:text-red-400">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  data-testid="admin-mfa-submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 text-sm font-semibold text-white rounded-lg hover:opacity-95 disabled:opacity-50"
                  style={{ backgroundColor: 'var(--brand-accent)' }}
                >
                  {submitting ? 'Memverifikasi MFA & PIN...' : t('admin.verifyEnter')}
                </button>
              </form>
            </>
          ) : (
            <>
              {/* STEP 1: ADMIN ID + PASSWORD */}
              <div className="flex items-center gap-2 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>Tahap 1 / 2 · {t('admin.restricted')}</span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-bold text-[#141917] dark:text-[#F2F5F3]">
                {t('admin.loginTitle')}
              </h1>
              <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
                {t('admin.loginDesc')}
              </p>

              <form onSubmit={handleStep1Login} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="login-user"
                    className="block text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] mb-1"
                  >
                    {t('admin.idLabel')}
                  </label>
                  <input
                    id="login-user"
                    data-testid="admin-username-input"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Masukkan ID admin"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label
                    htmlFor="login-pass"
                    className="block text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] mb-1"
                  >
                    {t('admin.passLabel')}
                  </label>
                  <input
                    id="login-pass"
                    data-testid="admin-password-input"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className={inputClass}
                  />
                </div>

                {error && (
                  <p data-testid="admin-auth-error" className="text-xs font-medium text-red-600 dark:text-red-400">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  data-testid="admin-step1-submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 text-sm font-semibold text-white rounded-lg hover:opacity-95 disabled:opacity-50"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  {submitting ? 'Memverifikasi...' : t('admin.continueMfa')}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
