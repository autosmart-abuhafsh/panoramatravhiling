import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  CalendarCheck2,
  Package,
  Car,
  Compass,
  Image,
  Users,
  Settings,
  LogOut,
  ExternalLink,
  Search,
  Download,
  Pencil,
  Trash2,
  X,
  Menu,
  Globe,
  Moon,
  Sun,
} from 'lucide-react';
import type {
  BookingItem,
  BookingStatus,
  CustomerItem,
  PaymentStatus,
  ServiceType,
  ThemeMode,
  WebsiteSettings,
} from '../../shared/types';
import {
  BOOKING_STATUSES,
  formatCurrency,
  formatRupiah,
  PAYMENT_STATUSES,
} from '../../shared/bookingLogic';
import { useI18n } from '../../shared/i18n';
import { api, type AdminDashboardPayload, type AdminUser } from '../../utils/api';
import { BrandMark } from '../ui/BrandMark';
import { ConfirmDialog } from '../ui/Toast';
import { BookingVoucherModal } from '../public/BookingVoucherModal';
import { AdminCatalogManager } from './AdminCatalogManager';
import { AdminSettingsPanel } from './AdminSettingsAndGas';

type AdminTab =
  | 'overview'
  | 'bookings'
  | 'packages'
  | 'rentals'
  | 'adventure-culinary'
  | 'gallery'
  | 'customers'
  | 'settings';

interface AdminDashboardProps {
  token: string;
  admin: AdminUser;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onLogout: () => void;
  onExitToPublic: () => void;
  onPublicDataChanged: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const NAV_MENU: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'bookings', label: 'Booking', icon: CalendarCheck2 },
  { id: 'packages', label: 'Paket Wisata', icon: Package },
  { id: 'rentals', label: 'Rental Armada', icon: Car },
  { id: 'adventure-culinary', label: 'Adventure & Kuliner', icon: Compass },
  { id: 'gallery', label: 'Galeri & Testimoni', icon: Image },
  { id: 'customers', label: 'Pelanggan', icon: Users },
  { id: 'settings', label: 'Pengaturan & Apps Script', icon: Settings },
];

const STATUS_STYLE: Record<BookingStatus, string> = {
  Pending: 'text-amber-700 dark:text-amber-400',
  Confirmed: 'text-sky-700 dark:text-sky-400',
  'Waiting Payment': 'text-orange-700 dark:text-orange-400',
  Paid: 'text-emerald-700 dark:text-emerald-400',
  Completed: 'text-[var(--brand-primary)] dark:text-emerald-300',
  Cancelled: 'text-red-600 dark:text-red-400',
};

export function AdminDashboard({
  token,
  admin,
  theme,
  onToggleTheme,
  onLogout,
  onExitToPublic,
  onPublicDataChanged,
  onNotify,
}: AdminDashboardProps) {
  const { locale, setLocale } = useI18n();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dashboard, setDashboard] = useState<AdminDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  // Booking filters & modals
  const [searchBooking, setSearchBooking] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterService, setFilterService] = useState<'Semua' | ServiceType>('Semua');
  const [filterStatus, setFilterStatus] = useState<'Semua' | BookingStatus>('Semua');
  const [editingBooking, setEditingBooking] = useState<BookingItem | null>(null);
  const [voucherBooking, setVoucherBooking] = useState<BookingItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BookingItem | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerItem | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const payload = await api.getAdminDashboard(token);
      setDashboard(payload);
    } catch (err) {
      const e = err as Error & { status?: number };
      if (e.status === 401) {
        onNotify('error', 'Sesi login berakhir. Silakan masuk kembali.');
        onLogout();
      } else {
        onNotify('error', e.message || 'Gagal memuat data dashboard.');
      }
    } finally {
      setLoading(false);
    }
  }, [token, onLogout, onNotify]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleRefreshAll = useCallback(async () => {
    await loadDashboard();
    await onPublicDataChanged();
  }, [loadDashboard, onPublicDataChanged]);

  const filteredBookings = useMemo(() => {
    if (!dashboard) return [];
    const q = searchBooking.trim().toLowerCase();
    return dashboard.bookings.filter((b) => {
      if (q) {
        const hay = `${b.Kode_Booking} ${b.Nama_Pelanggan} ${b.Nama_Produk} ${b.WhatsApp}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filterDate && b.Tanggal_Perjalanan !== filterDate) return false;
      if (filterService !== 'Semua' && b.Kategori !== filterService) return false;
      if (filterStatus !== 'Semua' && b.Status_Booking !== filterStatus) return false;
      return true;
    });
  }, [dashboard, searchBooking, filterDate, filterService, filterStatus]);

  const handleQuickStatusChange = async (
    bookingId: string,
    patch: { Status_Booking?: BookingStatus; Status_Pembayaran?: PaymentStatus },
  ) => {
    try {
      await api.updateBooking(token, bookingId, patch);
      await loadDashboard();
      onNotify('success', 'Status reservasi diperbarui.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Gagal memperbarui status.');
    }
  };

  const handleSaveBookingEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;
    try {
      await api.updateBooking(token, editingBooking.ID_Booking, {
        Tanggal_Perjalanan: editingBooking.Tanggal_Perjalanan,
        Jumlah_Peserta: editingBooking.Jumlah_Peserta,
        Kuantitas: editingBooking.Kuantitas,
        Status_Booking: editingBooking.Status_Booking,
        Status_Pembayaran: editingBooking.Status_Pembayaran,
        Permintaan_Khusus: editingBooking.Permintaan_Khusus,
        Catatan: editingBooking.Catatan,
      });
      setEditingBooking(null);
      await loadDashboard();
      onNotify('success', 'Detail reservasi berhasil diperbarui.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Gagal memperbarui reservasi.');
    }
  };

  if (loading || !dashboard) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1210] flex items-center justify-center p-6">
        <div className="space-y-3 text-center">
          <div className="w-8 h-8 border-2 border-[var(--brand-primary)] dark:border-emerald-400 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            Memuat Dashboard Administrator...
          </p>
        </div>
      </div>
    );
  }

  const { stats, settings } = dashboard;
  const maxCatCount = Math.max(1, ...stats.bookingsByCategory.map((c) => c.count));
  const activeMenuTitle = NAV_MENU.find((m) => m.id === activeTab)?.label ?? 'Dashboard';

  const inputClass =
    'w-full min-w-0 max-w-full px-3 py-2 border border-neutral-300 dark:border-[#304039] rounded-lg bg-white dark:bg-[#101714] text-[#141917] dark:text-[#F2F5F3]';

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#FAF9F6] dark:bg-[#0D1210] text-[#141917] dark:text-[#F2F5F3] flex transition-colors">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white dark:bg-[#121916] border-r border-neutral-200 dark:border-[#24302B] no-print">
        <div className="h-16 px-4 border-b border-neutral-200 dark:border-[#24302B] flex items-center overflow-hidden">
          <BrandMark
            businessName={settings.business_name}
            logoUrl={settings.logo_url}
            inverted={theme === 'dark'}
            heightClass="h-8"
            sizeClass="text-sm"
          />
        </div>

        <nav aria-label="Menu Admin" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_MENU.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`admin-nav-${item.id}`}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--brand-primary)] text-white font-semibold'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#1C2622]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-neutral-200 dark:border-[#24302B] space-y-2">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            <p className="font-semibold text-[#141917] dark:text-[#F2F5F3]">{admin.Nama_Admin}</p>
            <p>
              @{admin.Username} · {admin.Role}
            </p>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onExitToPublic}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-neutral-700 dark:text-neutral-200 border border-neutral-200 dark:border-[#2C3A34] hover:bg-neutral-50 dark:hover:bg-[#1C2622] rounded-lg whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              Website
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Keluar
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-[#141917]/60" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-64 max-w-[82vw] bg-white dark:bg-[#121916] h-full flex flex-col shadow-xl">
            <div className="h-16 px-4 border-b border-neutral-200 dark:border-[#24302B] flex items-center justify-between">
              <span className="font-display font-bold text-sm text-[var(--brand-primary)] dark:text-emerald-400">
                Admin Dashboard
              </span>
              <button type="button" onClick={() => setSidebarOpen(false)} aria-label="Tutup menu admin">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_MENU.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                      active
                        ? 'bg-[var(--brand-primary)] text-white'
                        : 'text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-neutral-200 dark:border-[#24302B] flex gap-2">
              <button
                type="button"
                onClick={onExitToPublic}
                className="flex-1 py-2 text-xs font-semibold border border-neutral-300 dark:border-[#2C3A34] rounded-lg"
              >
                Website
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="flex-1 py-2 text-xs font-semibold text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded-lg"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 w-full flex flex-col">
        {/* Top Breadcrumb Bar */}
        <header className="h-16 bg-white dark:bg-[#121916] border-b border-neutral-200 dark:border-[#24302B] px-3 sm:px-8 flex items-center justify-between gap-2 sm:gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka navigasi admin"
              className="lg:hidden p-2 rounded-lg border border-neutral-200 dark:border-[#2C3A34]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm truncate">
              <span className="text-neutral-400">Admin</span>
              <span className="mx-2 text-neutral-300 dark:text-neutral-700">/</span>
              <span className="font-display font-bold text-[#141917] dark:text-[#F2F5F3]">
                {activeMenuTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLocale(locale === 'id' ? 'en' : 'id')}
              className="inline-flex items-center gap-1 h-9 px-2.5 text-xs font-semibold border border-neutral-200 dark:border-[#2C3A34] rounded-lg hover:bg-neutral-50 dark:hover:bg-[#1C2622]"
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              {locale.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle tema"
              className="inline-flex items-center justify-center w-9 h-9 border border-neutral-200 dark:border-[#2C3A34] rounded-lg text-neutral-700 dark:text-amber-300 hover:bg-neutral-50 dark:hover:bg-[#1C2622]"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onExitToPublic}
              className="hidden sm:inline-flex px-3.5 py-2 text-xs font-semibold text-neutral-700 dark:text-neutral-200 border border-neutral-200 dark:border-[#2C3A34] hover:bg-neutral-50 dark:hover:bg-[#1C2622] rounded-lg whitespace-nowrap"
            >
              Lihat Website Publik
            </button>
          </div>
        </header>

        <main className="flex-1 p-3.5 sm:p-8 max-w-7xl w-full min-w-0 mx-auto">
          {/* ==================== TAB: OVERVIEW ==================== */}
          {activeTab === 'overview' && (
            <div className="space-y-6 sm:space-y-8 min-w-0">
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-[#141917] dark:text-[#F2F5F3]">
                  Ringkasan Operasional
                </h1>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                  Statistik real-time dari seluruh reservasi, katalog paket, armada rental, dan data pelanggan.
                </p>
              </div>

              {/* 8 KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {[
                  { label: 'Total Booking', value: String(stats.totalBookings) },
                  { label: 'Booking Pending', value: String(stats.pendingBookings) },
                  { label: 'Booking Confirmed / Paid', value: String(stats.confirmedBookings) },
                  { label: 'Total Pelanggan', value: String(stats.totalCustomers) },
                  { label: 'Paket Wisata Aktif', value: String(stats.activePackages) },
                  { label: 'Produk Rental Aktif', value: String(stats.activeRentals) },
                  { label: 'Estimasi Pendapatan', value: formatCurrency(stats.estimatedRevenue) },
                  { label: 'Pembayaran Terverifikasi', value: formatCurrency(stats.verifiedRevenue) },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl p-3.5 sm:p-5 min-w-0"
                  >
                    <p className="text-[11px] sm:text-xs text-neutral-500 dark:text-neutral-400 leading-snug">
                      {kpi.label}
                    </p>
                    <p className="mt-1.5 sm:mt-2 font-mono text-base sm:text-2xl font-bold text-[#141917] dark:text-[#F2F5F3] tabular-nums break-words">
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                <div className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl p-4 sm:p-6 min-w-0">
                  <h2 className="font-display text-base font-bold text-[#141917] dark:text-[#F2F5F3]">
                    Distribusi Booking per Layanan
                  </h2>
                  <div className="mt-5 space-y-4">
                    {stats.bookingsByCategory.map((row) => {
                      const pct = Math.round((row.count / maxCatCount) * 100);
                      return (
                        <div key={row.category} className="space-y-1.5">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-xs">
                            <span className="font-semibold text-[#141917] dark:text-[#F2F5F3]">
                              {row.category}
                            </span>
                            <span className="font-mono text-[11px] sm:text-xs text-neutral-600 dark:text-neutral-400 tabular-nums">
                              {row.count} booking · {formatCurrency(row.revenue)}
                            </span>
                          </div>
                          <div className="h-2.5 bg-neutral-100 dark:bg-[#1E2824] rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${row.count > 0 ? Math.max(8, pct) : 0}%`,
                                backgroundColor: 'var(--brand-primary)',
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl p-4 sm:p-6 min-w-0">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-[#141917] dark:text-[#F2F5F3]">
                      Booking Terbaru
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('bookings')}
                      className="text-xs font-semibold text-[var(--brand-primary)] dark:text-emerald-400 hover:underline"
                    >
                      Kelola semua
                    </button>
                  </div>
                  {dashboard.bookings.length === 0 ? (
                    <p className="mt-6 text-sm text-neutral-500 dark:text-neutral-400">
                      Belum ada reservasi masuk. Booking baru dari halaman publik akan langsung muncul di sini.
                    </p>
                  ) : (
                    <div className="mt-4 divide-y divide-neutral-100 dark:divide-[#222D28]">
                      {dashboard.bookings.slice(0, 5).map((b) => (
                        <div key={b.ID_Booking} className="py-3 flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <p className="font-semibold text-[#141917] dark:text-[#F2F5F3] truncate">
                              {b.Nama_Pelanggan}
                            </p>
                            <p className="text-neutral-500 dark:text-neutral-400 truncate">
                              <span className="font-mono">{b.Kode_Booking}</span> · {b.Nama_Produk}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-mono font-semibold text-[#141917] dark:text-[#F2F5F3] tabular-nums">
                              {formatRupiah(b.Total)}
                            </p>
                            <p className={`font-semibold ${STATUS_STYLE[b.Status_Booking]}`}>
                              {b.Status_Booking}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB: BOOKING MANAGEMENT ==================== */}
          {activeTab === 'bookings' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-[#141917] dark:text-[#F2F5F3]">
                  Manajemen Booking
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Cari berdasarkan nama/kode, filter tanggal & layanan, ubah status, verifikasi pembayaran, atau unduh voucher PDF/PNG/JPG.
                </p>
              </div>

              {/* Filter Toolbar */}
              <div className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="relative">
                  <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" aria-hidden="true" />
                  <input
                    type="text"
                    value={searchBooking}
                    onChange={(e) => setSearchBooking(e.target.value)}
                    placeholder="Cari nama atau kode booking..."
                    aria-label="Cari booking"
                    className={`${inputClass} pl-9`}
                  />
                </div>
                <input
                  type="date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  aria-label="Filter tanggal perjalanan"
                  className={inputClass}
                />
                <select
                  value={filterService}
                  onChange={(e) => setFilterService(e.target.value as 'Semua' | ServiceType)}
                  aria-label="Filter jenis layanan"
                  className={inputClass}
                >
                  <option value="Semua">Semua Layanan</option>
                  <option value="Paket Wisata">Paket Wisata</option>
                  <option value="Rental">Rental</option>
                  <option value="Adventure">Adventure</option>
                  <option value="Culinary">Culinary</option>
                </select>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as 'Semua' | BookingStatus)}
                  aria-label="Filter status booking"
                  className={inputClass}
                >
                  <option value="Semua">Semua Status</option>
                  {BOOKING_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {filteredBookings.length === 0 ? (
                <div className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl p-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
                  Tidak ada data booking yang sesuai filter saat ini.
                </div>
              ) : (
                <div className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl max-w-full overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-neutral-200 dark:border-[#26322D] bg-neutral-50 dark:bg-[#101714] text-neutral-600 dark:text-neutral-400">
                        <th className="py-3 px-4 font-semibold">Kode & Tanggal</th>
                        <th className="py-3 px-4 font-semibold">Pelanggan</th>
                        <th className="py-3 px-4 font-semibold">Produk / Layanan</th>
                        <th className="py-3 px-4 font-semibold text-right">Total</th>
                        <th className="py-3 px-4 font-semibold">Status Booking</th>
                        <th className="py-3 px-4 font-semibold">Pembayaran</th>
                        <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-[#222D28]">
                      {filteredBookings.map((b) => (
                        <tr key={b.ID_Booking} className="hover:bg-neutral-50/70 dark:hover:bg-[#1A2420]/60">
                          <td className="py-3 px-4 whitespace-nowrap">
                            <p className="font-mono font-bold text-[#141917] dark:text-[#F2F5F3]">
                              {b.Kode_Booking}
                            </p>
                            <p className="text-neutral-500 dark:text-neutral-400 font-mono">
                              {b.Tanggal_Perjalanan}
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-[#141917] dark:text-[#F2F5F3]">
                              {b.Nama_Pelanggan}
                            </p>
                            <p className="font-mono text-neutral-500 dark:text-neutral-400">+{b.WhatsApp}</p>
                          </td>
                          <td className="py-3 px-4 max-w-[220px]">
                            <p className="font-semibold text-[#141917] dark:text-[#F2F5F3] truncate">
                              {b.Nama_Produk}
                            </p>
                            <p className="text-neutral-500 dark:text-neutral-400 tabular-nums">
                              {b.Kategori} · {b.Jumlah_Peserta} org · {b.Kuantitas}x
                            </p>
                          </td>
                          <td className="py-3 px-4 font-mono font-semibold text-right tabular-nums whitespace-nowrap">
                            {formatRupiah(b.Total)}
                          </td>
                          <td className="py-3 px-4">
                            <select
                              aria-label={`Ubah status booking ${b.Kode_Booking}`}
                              value={b.Status_Booking}
                              onChange={(e) =>
                                handleQuickStatusChange(b.ID_Booking, {
                                  Status_Booking: e.target.value as BookingStatus,
                                })
                              }
                              className={`px-2 py-1.5 border border-neutral-300 dark:border-[#304039] rounded-md font-semibold bg-white dark:bg-[#101714] ${STATUS_STYLE[b.Status_Booking]}`}
                            >
                              {BOOKING_STATUSES.map((st) => (
                                <option key={st} value={st} className="text-[#141917] dark:text-[#F2F5F3]">
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 px-4">
                            <select
                              aria-label={`Ubah status pembayaran ${b.Kode_Booking}`}
                              value={b.Status_Pembayaran}
                              onChange={(e) =>
                                handleQuickStatusChange(b.ID_Booking, {
                                  Status_Pembayaran: e.target.value as PaymentStatus,
                                })
                              }
                              className="px-2 py-1.5 border border-neutral-300 dark:border-[#304039] rounded-md bg-white dark:bg-[#101714] text-neutral-800 dark:text-neutral-200"
                            >
                              {PAYMENT_STATUSES.map((ps) => (
                                <option key={ps} value={ps}>
                                  {ps}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setVoucherBooking(b)}
                              aria-label={`Preview & unduh voucher ${b.Kode_Booking}`}
                              title="Preview & Unduh PDF/PNG/JPG"
                              className="p-1.5 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#1E2824] rounded"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingBooking({ ...b })}
                              aria-label={`Edit ${b.Kode_Booking}`}
                              className="p-1.5 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#1E2824] rounded ml-1"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(b)}
                              aria-label={`Hapus ${b.Kode_Booking}`}
                              className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded ml-1"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ==================== TABS: CATALOG CRUD ==================== */}
          {(activeTab === 'packages' ||
            activeTab === 'rentals' ||
            activeTab === 'adventure-culinary' ||
            activeTab === 'gallery') && (
            <AdminCatalogManager
              section={activeTab}
              token={token}
              packages={dashboard.packages}
              rentals={dashboard.rentals}
              adventures={dashboard.adventures}
              culinaries={dashboard.culinaries}
              gallery={dashboard.gallery}
              testimonials={dashboard.testimonials}
              onRefresh={handleRefreshAll}
              onNotify={onNotify}
            />
          )}

          {/* ==================== TAB: CUSTOMERS ==================== */}
          {activeTab === 'customers' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-[#141917] dark:text-[#F2F5F3]">
                  Data Pelanggan
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Tercatat otomatis dari transaksi reservasi pelanggan lengkap dengan riwayat booking dan total nilai transaksi.
                </p>
              </div>

              {dashboard.customers.length === 0 ? (
                <div className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl p-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
                  Belum ada data pelanggan tercatat.
                </div>
              ) : (
                <div className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl max-w-full overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-neutral-200 dark:border-[#26322D] bg-neutral-50 dark:bg-[#101714] text-neutral-600 dark:text-neutral-400 text-xs">
                        <th className="py-3 px-4 font-semibold">Nama Pelanggan</th>
                        <th className="py-3 px-4 font-semibold">WhatsApp</th>
                        <th className="py-3 px-4 font-semibold">Email</th>
                        <th className="py-3 px-4 font-semibold text-right">Total Booking</th>
                        <th className="py-3 px-4 font-semibold text-right">Total Transaksi</th>
                        <th className="py-3 px-4 font-semibold">Transaksi Terakhir</th>
                        <th className="py-3 px-4 font-semibold text-right">Riwayat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-[#222D28]">
                      {dashboard.customers.map((c) => (
                        <tr key={c.ID_Customer} className="hover:bg-neutral-50/70 dark:hover:bg-[#1A2420]/60">
                          <td className="py-3 px-4 font-semibold text-[#141917] dark:text-[#F2F5F3]">
                            {c.Nama}
                          </td>
                          <td className="py-3 px-4 font-mono text-neutral-600 dark:text-neutral-300">
                            +{c.WhatsApp}
                          </td>
                          <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300">
                            {c.Email || '-'}
                          </td>
                          <td className="py-3 px-4 font-mono text-right tabular-nums">{c.Total_Booking}</td>
                          <td className="py-3 px-4 font-mono font-semibold text-right tabular-nums">
                            {formatCurrency(c.Total_Transaksi)}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-neutral-500 dark:text-neutral-400">
                            {c.Last_Booking ? c.Last_Booking.slice(0, 10) : '-'}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedCustomer(c)}
                              className="text-xs font-semibold text-[var(--brand-primary)] dark:text-emerald-400 hover:underline whitespace-nowrap"
                            >
                              Lihat Riwayat
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ==================== TAB: SETTINGS + APPS SCRIPT (code.gs & setup.gs) ==================== */}
          {activeTab === 'settings' && (
            <AdminSettingsPanel
              token={token}
              settings={settings}
              onSaved={async (next: WebsiteSettings) => {
                setDashboard((prev) => (prev ? { ...prev, settings: next } : prev));
                await onPublicDataChanged();
              }}
              onNotify={onNotify}
            />
          )}
        </main>
      </div>

      {/* Edit Booking Modal */}
      {editingBooking && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#141917]/65 flex items-center justify-center p-4 no-print"
        >
          <form
            onSubmit={handleSaveBookingEdit}
            className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 text-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#141917] dark:text-[#F2F5F3] min-w-0 break-all">
                Edit Booking <span className="font-mono">{editingBooking.Kode_Booking}</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                aria-label="Tutup modal"
                className="p-1.5 rounded-lg shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Tanggal Perjalanan</label>
                <input
                  type="date"
                  value={editingBooking.Tanggal_Perjalanan}
                  onChange={(e) =>
                    setEditingBooking({ ...editingBooking, Tanggal_Perjalanan: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Jumlah Peserta</label>
                <input
                  type="number"
                  min={1}
                  value={editingBooking.Jumlah_Peserta}
                  onChange={(e) =>
                    setEditingBooking({ ...editingBooking, Jumlah_Peserta: Number(e.target.value) })
                  }
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Kuantitas / Unit</label>
                <input
                  type="number"
                  min={1}
                  value={editingBooking.Kuantitas}
                  onChange={(e) =>
                    setEditingBooking({ ...editingBooking, Kuantitas: Number(e.target.value) })
                  }
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Status Booking</label>
                <select
                  value={editingBooking.Status_Booking}
                  onChange={(e) =>
                    setEditingBooking({
                      ...editingBooking,
                      Status_Booking: e.target.value as BookingStatus,
                    })
                  }
                  className={inputClass}
                >
                  {BOOKING_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Permintaan Khusus</label>
                <input
                  value={editingBooking.Permintaan_Khusus}
                  onChange={(e) =>
                    setEditingBooking({ ...editingBooking, Permintaan_Khusus: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Catatan</label>
                <textarea
                  rows={2}
                  value={editingBooking.Catatan}
                  onChange={(e) => setEditingBooking({ ...editingBooking, Catatan: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-[#26322D]">
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                className="px-4 py-2 text-xs font-semibold border border-neutral-300 dark:border-[#32433B] rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-semibold text-white rounded-lg"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Official Voucher Preview & Download (PDF / PNG / JPG) */}
      <BookingVoucherModal
        booking={voucherBooking}
        settings={settings}
        onClose={() => setVoucherBooking(null)}
        onNotify={onNotify}
      />

      {/* Customer Booking History Modal */}
      {selectedCustomer && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#141917]/65 flex items-center justify-center p-4 no-print"
        >
          <div className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-[#141917] dark:text-[#F2F5F3]">
                  {selectedCustomer.Nama}
                </h3>
                <p className="text-xs font-mono text-neutral-500 dark:text-neutral-400">
                  +{selectedCustomer.WhatsApp} · {selectedCustomer.Email || 'Tanpa email'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                aria-label="Tutup riwayat pelanggan"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="divide-y divide-neutral-100 dark:divide-[#222D28] border-t border-neutral-200 dark:border-[#26322D]">
              {dashboard.bookings
                .filter((b) => b.WhatsApp === selectedCustomer.WhatsApp)
                .map((b) => (
                  <div key={b.ID_Booking} className="py-3 flex justify-between text-xs gap-4">
                    <div>
                      <p className="font-mono font-bold text-[#141917] dark:text-[#F2F5F3]">
                        {b.Kode_Booking}
                      </p>
                      <p className="text-neutral-600 dark:text-neutral-300">
                        {b.Nama_Produk} ({b.Tanggal_Perjalanan})
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-semibold">{formatRupiah(b.Total)}</p>
                      <p className="text-neutral-500 dark:text-neutral-400">{b.Status_Booking}</p>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Data Booking?"
        description={
          deleteTarget
            ? `Data booking ${deleteTarget.Kode_Booking} milik ${deleteTarget.Nama_Pelanggan} akan dihapus permanen.`
            : ''
        }
        confirmLabel="Ya, Hapus Booking"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          const target = deleteTarget;
          setDeleteTarget(null);
          try {
            await api.deleteBooking(token, target.ID_Booking);
            await loadDashboard();
            onNotify('success', `Booking ${target.Kode_Booking} berhasil dihapus.`);
          } catch (err) {
            onNotify('error', err instanceof Error ? err.message : 'Gagal menghapus booking.');
          }
        }}
      />
    </div>
  );
}
