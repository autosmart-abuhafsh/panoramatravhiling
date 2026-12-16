import { useState } from 'react';
import { Plus, Pencil, Trash2, Upload, X } from 'lucide-react';
import type {
  AdventureDifficulty,
  AdventureItem,
  CulinaryItem,
  EntityStatus,
  GalleryCategory,
  GalleryItem,
  PackageCategory,
  PackageItem,
  RentalCategory,
  RentalItem,
  TestimonialItem,
} from '../../shared/types';
import { formatRupiah } from '../../shared/bookingLogic';
import { api, readImageFileAsDataUrl } from '../../utils/api';
import { ResilientImage } from '../ui/ResilientImage';
import { ConfirmDialog } from '../ui/Toast';

type CatalogSection = 'packages' | 'rentals' | 'adventure-culinary' | 'gallery';

interface AdminCatalogManagerProps {
  section: CatalogSection;
  token: string;
  packages: PackageItem[];
  rentals: RentalItem[];
  adventures: AdventureItem[];
  culinaries: CulinaryItem[];
  gallery: GalleryItem[];
  testimonials: TestimonialItem[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const PACKAGE_CATS: PackageCategory[] = [
  'Paket Wisata Bromo',
  'Paket Wisata Alam',
  'Paket Wisata Keluarga',
  'Paket Wisata Rombongan',
  'Paket Wisata Custom',
];
const RENTAL_CATS: RentalCategory[] = ['Jeep Bromo', 'Sepeda', 'Sepeda Trail'];
const DIFFICULTIES: AdventureDifficulty[] = ['Pemula', 'Menengah', 'Menantang'];
const GALLERY_CATS: GalleryCategory[] = [
  'Panorama Bromo',
  'Jeep Adventure',
  'Hiking',
  'Cycling',
  'Aktivitas Wisata',
  'Kuliner',
  'Dokumentasi Pelanggan',
];

function ImageInputRow({
  value,
  onChange,
  label = 'Foto Produk (Unggah atau URL)',
  onError,
}: {
  value: string;
  onChange: (val: string) => void;
  label?: string;
  onError: (msg: string) => void;
}) {
  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 1200);
      onChange(dataUrl);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal membaca file gambar.');
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-200">{label}</label>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://... atau /src/assets/images/..."
          className="flex-1 min-w-0 max-w-full px-3 py-2 text-xs border border-neutral-300 dark:border-[#304039] rounded-lg bg-white dark:bg-[#101714] text-[#141917] dark:text-[#F2F5F3]"
        />
        <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-neutral-300 dark:border-[#304039] hover:bg-neutral-50 dark:hover:bg-[#1E2824] text-[#141917] dark:text-[#F2F5F3] rounded-lg cursor-pointer whitespace-nowrap">
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          Unggah Foto
          <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleFile} />
        </label>
      </div>
    </div>
  );
}

export function AdminCatalogManager({
  section,
  token,
  packages,
  rentals,
  adventures,
  culinaries,
  gallery,
  testimonials,
  onRefresh,
  onNotify,
}: AdminCatalogManagerProps) {
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    description: string;
    action: () => Promise<void>;
  } | null>(null);

  // Modal editor states
  const [pkgDraft, setPkgDraft] = useState<Partial<PackageItem> | null>(null);
  const [rntDraft, setRntDraft] = useState<Partial<RentalItem> | null>(null);
  const [advDraft, setAdvDraft] = useState<Partial<AdventureItem> | null>(null);
  const [culDraft, setCulDraft] = useState<Partial<CulinaryItem> | null>(null);
  const [galDraft, setGalDraft] = useState<Partial<GalleryItem> | null>(null);
  const [testiDraft, setTestiDraft] = useState<Partial<TestimonialItem> | null>(null);

  const runSave = async (fn: () => Promise<unknown>, successMsg: string, close: () => void) => {
    setSaving(true);
    try {
      await fn();
      await onRefresh();
      close();
      onNotify('success', successMsg);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Gagal menyimpan data.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 min-w-0 max-w-full">
      {/* ==================== PACKAGES CRUD ==================== */}
      {section === 'packages' && (
        <div className="space-y-5 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#141917] dark:text-[#F2F5F3]">
                Manajemen Paket Wisata
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Semua perubahan harga, fasilitas, dan status langsung tampil di katalog publik.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setPkgDraft({
                  Nama_Paket: '',
                  Kategori: 'Paket Wisata Bromo',
                  Deskripsi: '',
                  Destinasi: '',
                  Harga: 0,
                  Durasi: '1 Hari',
                  Kapasitas: '1 – 5 Orang',
                  Fasilitas: '',
                  Include: '',
                  Exclude: '',
                  Bonus: 'Cendera mata sesuai paket pilihan',
                  Image_URL: '/src/assets/images/hero_bromo_sunrise_1797411867938.jpg',
                  Featured: false,
                  Status: 'Aktif',
                })
              }
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white rounded-lg whitespace-nowrap"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Tambah Paket Wisata
            </button>
          </div>

          <div className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl max-w-full overflow-x-auto">
            <table className="w-full min-w-[660px] text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-[#26322D] bg-neutral-50 dark:bg-[#101714] text-neutral-600 dark:text-neutral-400 text-xs">
                  <th className="py-3 px-4 font-semibold">Paket</th>
                  <th className="py-3 px-4 font-semibold">Kategori</th>
                  <th className="py-3 px-4 font-semibold">Durasi / Kapasitas</th>
                  <th className="py-3 px-4 font-semibold text-right">Harga</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-[#222D28]">
                {packages.map((p) => (
                  <tr key={p.ID_Paket} className="hover:bg-neutral-50/70 dark:hover:bg-[#1A2420]/60">
                    <td className="py-3 px-4 font-semibold text-[#141917] dark:text-[#F2F5F3] max-w-[260px]">
                      <div className="truncate">{p.Nama_Paket}</div>
                      {p.Featured && (
                        <span className="text-[11px] font-normal text-[var(--brand-accent)]">
                          Paket Unggulan Homepage
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-neutral-600 whitespace-nowrap">{p.Kategori}</td>
                    <td className="py-3 px-4 text-neutral-600">
                      {p.Durasi} · {p.Kapasitas}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-right tabular-nums whitespace-nowrap">
                      {formatRupiah(p.Harga)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          p.Status === 'Aktif' ? 'text-emerald-700' : 'text-neutral-400'
                        }`}
                      >
                        {p.Status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setPkgDraft({ ...p })}
                        aria-label={`Edit ${p.Nama_Paket}`}
                        className="p-2 text-neutral-600 hover:text-[#141917] rounded-lg hover:bg-neutral-100"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            title: 'Hapus Paket Wisata?',
                            description: `Paket "${p.Nama_Paket}" akan dihapus dari katalog. Riwayat booking yang sudah ada tetap aman.`,
                            action: async () => {
                              await api.deletePackage(token, p.ID_Paket);
                              await onRefresh();
                              onNotify('success', 'Paket wisata dihapus.');
                            },
                          })
                        }
                        aria-label={`Hapus ${p.Nama_Paket}`}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg ml-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== RENTAL CRUD ==================== */}
      {section === 'rentals' && (
        <div className="space-y-5 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#141917] dark:text-[#F2F5F3]">
                Manajemen Rental (Jeep, Sepeda, Trail)
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Atur jumlah unit, harga sewa, kapasitas, dan status ketersediaan armada.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setRntDraft({
                  Nama_Produk: '',
                  Kategori: 'Jeep Bromo',
                  Deskripsi: '',
                  Spesifikasi: '',
                  Fasilitas: '',
                  Harga: 0,
                  Durasi: 'Per Hari',
                  Kapasitas: '1 Orang',
                  Jumlah_Unit: 3,
                  Image_URL: '/src/assets/images/jeep_bromo_adventure_1797411872060.jpg',
                  Status: 'Aktif',
                })
              }
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white rounded-lg whitespace-nowrap"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Tambah Unit Rental
            </button>
          </div>

          <div className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl max-w-full overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-[#26322D] bg-neutral-50 dark:bg-[#101714] text-neutral-600 dark:text-neutral-400 text-xs">
                  <th className="py-3 px-4 font-semibold">Produk Rental</th>
                  <th className="py-3 px-4 font-semibold">Kategori</th>
                  <th className="py-3 px-4 font-semibold text-right">Stok Unit</th>
                  <th className="py-3 px-4 font-semibold text-right">Harga Sewa</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-[#222D28]">
                {rentals.map((r) => (
                  <tr key={r.ID_Rental} className="hover:bg-neutral-50/70 dark:hover:bg-[#1A2420]/60">
                    <td className="py-3 px-4 font-semibold text-[#141917] dark:text-[#F2F5F3]">{r.Nama_Produk}</td>
                    <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300 whitespace-nowrap">{r.Kategori}</td>
                    <td className="py-3 px-4 font-mono text-right tabular-nums">{r.Jumlah_Unit} Unit</td>
                    <td className="py-3 px-4 font-mono font-semibold text-right tabular-nums whitespace-nowrap">
                      {formatRupiah(r.Harga)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          r.Status === 'Aktif' ? 'text-emerald-700' : 'text-neutral-400'
                        }`}
                      >
                        {r.Status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setRntDraft({ ...r })}
                        aria-label={`Edit ${r.Nama_Produk}`}
                        className="p-2 text-neutral-600 hover:text-[#141917] rounded-lg hover:bg-neutral-100"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            title: 'Hapus Produk Rental?',
                            description: `Unit rental "${r.Nama_Produk}" akan dihapus permanen dari katalog.`,
                            action: async () => {
                              await api.deleteRental(token, r.ID_Rental);
                              await onRefresh();
                              onNotify('success', 'Produk rental dihapus.');
                            },
                          })
                        }
                        aria-label={`Hapus ${r.Nama_Produk}`}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg ml-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== ADVENTURE & CULINARY CRUD ==================== */}
      {section === 'adventure-culinary' && (
        <div className="space-y-10">
          {/* Adventure */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#141917]">
                  Hiking & Adventure
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Kelola aktivitas pendakian, trail, dan petualangan alam.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setAdvDraft({
                    Nama_Aktivitas: '',
                    Lokasi: '',
                    Deskripsi: '',
                    Durasi: '4 Jam',
                    Harga: 0,
                    Tingkat_Kesulitan: 'Pemula',
                    Fasilitas: '',
                    Persyaratan: '',
                    Image_URL: '/src/assets/images/hiking_mountain_trail_1797411869676.jpg',
                    Status: 'Aktif',
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white rounded-lg whitespace-nowrap"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Tambah Adventure
              </button>
            </div>

            <div className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl max-w-full overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-[#26322D] bg-neutral-50 dark:bg-[#101714] text-neutral-600 dark:text-neutral-400 text-xs">
                    <th className="py-3 px-4 font-semibold">Aktivitas</th>
                    <th className="py-3 px-4 font-semibold">Kesulitan</th>
                    <th className="py-3 px-4 font-semibold">Durasi</th>
                    <th className="py-3 px-4 font-semibold text-right">Harga</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-[#222D28]">
                  {adventures.map((a) => (
                    <tr key={a.ID_Adventure} className="hover:bg-neutral-50/70 dark:hover:bg-[#1A2420]/60">
                      <td className="py-3 px-4 font-semibold text-[#141917] dark:text-[#F2F5F3]">{a.Nama_Aktivitas}</td>
                      <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300">{a.Tingkat_Kesulitan}</td>
                      <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300">{a.Durasi}</td>
                      <td className="py-3 px-4 font-mono font-semibold text-right tabular-nums">
                        {formatRupiah(a.Harga)}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold text-emerald-700">{a.Status}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setAdvDraft({ ...a })}
                          aria-label={`Edit ${a.Nama_Aktivitas}`}
                          className="p-2 text-neutral-600 hover:bg-neutral-100 rounded-lg"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              title: 'Hapus Aktivitas Adventure?',
                              description: `Aktivitas "${a.Nama_Aktivitas}" akan dihapus.`,
                              action: async () => {
                                await api.deleteAdventure(token, a.ID_Adventure);
                                await onRefresh();
                                onNotify('success', 'Aktivitas adventure dihapus.');
                              },
                            })
                          }
                          aria-label={`Hapus ${a.Nama_Aktivitas}`}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg ml-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Culinary */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#141917]">Culinary Trip</h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Kelola destinasi wisata kuliner dan rekomendasi menu daerah.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setCulDraft({
                    Nama_Destinasi: '',
                    Lokasi: '',
                    Deskripsi: '',
                    Rekomendasi_Menu: '',
                    Estimasi_Harga: 0,
                    Image_URL: '/src/assets/images/culinary_east_java_1797411870891.jpg',
                    Status: 'Aktif',
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white rounded-lg whitespace-nowrap"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Tambah Destinasi Kuliner
              </button>
            </div>

            <div className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-xl max-w-full overflow-x-auto">
              <table className="w-full min-w-[580px] text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-[#26322D] bg-neutral-50 dark:bg-[#101714] text-neutral-600 dark:text-neutral-400 text-xs">
                    <th className="py-3 px-4 font-semibold">Destinasi Kuliner</th>
                    <th className="py-3 px-4 font-semibold">Lokasi</th>
                    <th className="py-3 px-4 font-semibold text-right">Estimasi</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-[#222D28]">
                  {culinaries.map((c) => (
                    <tr key={c.ID_Culinary} className="hover:bg-neutral-50/70 dark:hover:bg-[#1A2420]/60">
                      <td className="py-3 px-4 font-semibold text-[#141917] dark:text-[#F2F5F3]">{c.Nama_Destinasi}</td>
                      <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300">{c.Lokasi}</td>
                      <td className="py-3 px-4 font-mono font-semibold text-right tabular-nums">
                        {formatRupiah(c.Estimasi_Harga)}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold text-emerald-700">{c.Status}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setCulDraft({ ...c })}
                          aria-label={`Edit ${c.Nama_Destinasi}`}
                          className="p-2 text-neutral-600 hover:bg-neutral-100 rounded-lg"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              title: 'Hapus Destinasi Kuliner?',
                              description: `Destinasi "${c.Nama_Destinasi}" akan dihapus.`,
                              action: async () => {
                                await api.deleteCulinary(token, c.ID_Culinary);
                                await onRefresh();
                                onNotify('success', 'Destinasi kuliner dihapus.');
                              },
                            })
                          }
                          aria-label={`Hapus ${c.Nama_Destinasi}`}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg ml-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== GALLERY & TESTIMONIALS CRUD ==================== */}
      {section === 'gallery' && (
        <div className="space-y-10">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#141917]">Manajemen Galeri</h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Unggah foto dokumentasi, atur kategori, dan urutkan tampilan di halaman publik.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setGalDraft({
                    Judul: '',
                    Kategori: 'Panorama Bromo',
                    Deskripsi: '',
                    Image_URL: '',
                    Urutan: gallery.length + 1,
                    Status: 'Aktif',
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white rounded-lg whitespace-nowrap"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Unggah Foto Galeri
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {gallery.map((g) => (
                <div
                  key={g.ID_Gallery}
                  className="bg-white border border-neutral-200 rounded-xl overflow-hidden flex flex-col"
                >
                  <ResilientImage src={g.Image_URL} alt={g.Judul} aspectClass="aspect-[4/3]" />
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs text-neutral-500">
                        Urutan #{g.Urutan} · {g.Kategori} · {g.Status}
                      </p>
                      <h3 className="font-display font-bold text-sm text-[#141917] mt-1">{g.Judul}</h3>
                    </div>
                    <div className="flex items-center justify-end gap-1 border-t border-neutral-100 pt-2">
                      <button
                        type="button"
                        onClick={() => setGalDraft({ ...g })}
                        aria-label={`Edit foto ${g.Judul}`}
                        className="px-2.5 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 rounded-lg"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            title: 'Hapus Foto Galeri?',
                            description: `Foto "${g.Judul}" akan dihapus permanen dari galeri.`,
                            action: async () => {
                              await api.deleteGallery(token, g.ID_Gallery);
                              await onRefresh();
                              onNotify('success', 'Foto galeri dihapus.');
                            },
                          })
                        }
                        aria-label={`Hapus foto ${g.Judul}`}
                        className="px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Verified Testimonials */}
          <div className="space-y-4 pt-6 border-t border-neutral-200">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#141917]">
                  Testimoni Pelanggan Terverifikasi
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Tambahkan ulasan nyata dari wisatawan yang telah menyelesaikan perjalanan.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setTestiDraft({
                    Nama: '',
                    Asal: '',
                    Layanan: 'Paket Wisata Bromo',
                    Ulasan: '',
                    Tanggal: new Date().toISOString().slice(0, 10),
                    Status: 'Aktif',
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white rounded-lg whitespace-nowrap"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Tambah Testimoni Asli
              </button>
            </div>

            {testimonials.length === 0 ? (
              <div className="bg-white border border-neutral-200 rounded-xl p-6 text-sm text-neutral-600">
                Belum ada testimoni yang dipublikasikan.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {testimonials.map((t) => (
                  <div
                    key={t.ID_Testimoni}
                    className="bg-white border border-neutral-200 rounded-xl p-5 flex flex-col justify-between gap-3"
                  >
                    <p className="text-sm text-neutral-700">“{t.Ulasan}”</p>
                    <div className="flex items-center justify-between text-xs border-t border-neutral-100 pt-3">
                      <span>
                        <strong>{t.Nama}</strong> ({t.Asal}) · {t.Layanan}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            title: 'Hapus Testimoni?',
                            description: `Hapus ulasan dari ${t.Nama}?`,
                            action: async () => {
                              await api.deleteTestimonial(token, t.ID_Testimoni);
                              await onRefresh();
                              onNotify('success', 'Testimoni dihapus.');
                            },
                          })
                        }
                        className="text-red-600 font-semibold hover:underline"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== PACKAGE EDITOR MODAL ==================== */}
      {pkgDraft && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-[#141917]/65 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSave(
                () => api.savePackage(token, pkgDraft),
                pkgDraft.ID_Paket ? 'Paket wisata diperbarui.' : 'Paket wisata baru ditambahkan.',
                () => setPkgDraft(null),
              );
            }}
            className="bg-white border border-neutral-200 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">
                {pkgDraft.ID_Paket ? 'Edit Paket Wisata' : 'Tambah Paket Wisata Baru'}
              </h3>
              <button type="button" onClick={() => setPkgDraft(null)} aria-label="Tutup modal">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Nama Paket *</label>
                <input
                  required
                  value={pkgDraft.Nama_Paket ?? ''}
                  onChange={(e) => setPkgDraft({ ...pkgDraft, Nama_Paket: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Kategori</label>
                <select
                  value={pkgDraft.Kategori ?? 'Paket Wisata Bromo'}
                  onChange={(e) => setPkgDraft({ ...pkgDraft, Kategori: e.target.value as PackageCategory })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                >
                  {PACKAGE_CATS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Harga (Rp, 0 = Hubungi Admin)</label>
                <input
                  type="number"
                  min={0}
                  value={pkgDraft.Harga ?? 0}
                  onChange={(e) => setPkgDraft({ ...pkgDraft, Harga: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Durasi</label>
                <input
                  value={pkgDraft.Durasi ?? ''}
                  onChange={(e) => setPkgDraft({ ...pkgDraft, Durasi: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Kapasitas</label>
                <input
                  value={pkgDraft.Kapasitas ?? ''}
                  onChange={(e) => setPkgDraft({ ...pkgDraft, Kapasitas: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Destinasi</label>
                <input
                  value={pkgDraft.Destinasi ?? ''}
                  onChange={(e) => setPkgDraft({ ...pkgDraft, Destinasi: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Deskripsi</label>
                <textarea
                  rows={2}
                  value={pkgDraft.Deskripsi ?? ''}
                  onChange={(e) => setPkgDraft({ ...pkgDraft, Deskripsi: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Fasilitas</label>
                <input
                  value={pkgDraft.Fasilitas ?? ''}
                  onChange={(e) => setPkgDraft({ ...pkgDraft, Fasilitas: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Include (pisahkan dengan |)</label>
                <textarea
                  rows={2}
                  value={pkgDraft.Include ?? ''}
                  onChange={(e) => setPkgDraft({ ...pkgDraft, Include: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Exclude (pisahkan dengan |)</label>
                <textarea
                  rows={2}
                  value={pkgDraft.Exclude ?? ''}
                  onChange={(e) => setPkgDraft({ ...pkgDraft, Exclude: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Bonus Cendera Mata</label>
                <input
                  value={pkgDraft.Bonus ?? ''}
                  onChange={(e) => setPkgDraft({ ...pkgDraft, Bonus: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <ImageInputRow
                  value={pkgDraft.Image_URL ?? ''}
                  onChange={(v) => setPkgDraft({ ...pkgDraft, Image_URL: v })}
                  onError={(m) => onNotify('error', m)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Status</label>
                <select
                  value={pkgDraft.Status ?? 'Aktif'}
                  onChange={(e) => setPkgDraft({ ...pkgDraft, Status: e.target.value as EntityStatus })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Nonaktif">Nonaktif</option>
                </select>
              </div>
              <div className="flex items-center gap-2 pt-5">
                <input
                  id="pkg-featured"
                  type="checkbox"
                  checked={Boolean(pkgDraft.Featured)}
                  onChange={(e) => setPkgDraft({ ...pkgDraft, Featured: e.target.checked })}
                />
                <label htmlFor="pkg-featured" className="text-xs font-semibold">
                  Tampilkan di Paket Unggulan Homepage
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200">
              <button type="button" onClick={() => setPkgDraft(null)} className="px-4 py-2 text-xs font-semibold border border-neutral-300 rounded-lg">
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-semibold text-white rounded-lg"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                {saving ? 'Menyimpan...' : 'Simpan Paket'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== RENTAL EDITOR MODAL ==================== */}
      {rntDraft && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-[#141917]/65 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSave(
                () => api.saveRental(token, rntDraft),
                rntDraft.ID_Rental ? 'Produk rental diperbarui.' : 'Produk rental baru ditambahkan.',
                () => setRntDraft(null),
              );
            }}
            className="bg-white border border-neutral-200 rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">
                {rntDraft.ID_Rental ? 'Edit Produk Rental' : 'Tambah Produk Rental'}
              </h3>
              <button type="button" onClick={() => setRntDraft(null)} aria-label="Tutup modal">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Nama Produk *</label>
                <input
                  required
                  value={rntDraft.Nama_Produk ?? ''}
                  onChange={(e) => setRntDraft({ ...rntDraft, Nama_Produk: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Kategori</label>
                <select
                  value={rntDraft.Kategori ?? 'Jeep Bromo'}
                  onChange={(e) => setRntDraft({ ...rntDraft, Kategori: e.target.value as RentalCategory })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                >
                  {RENTAL_CATS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Harga Sewa (Rp)</label>
                <input
                  type="number"
                  min={0}
                  value={rntDraft.Harga ?? 0}
                  onChange={(e) => setRntDraft({ ...rntDraft, Harga: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Durasi Sewa</label>
                <input
                  value={rntDraft.Durasi ?? ''}
                  onChange={(e) => setRntDraft({ ...rntDraft, Durasi: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Kapasitas</label>
                <input
                  value={rntDraft.Kapasitas ?? ''}
                  onChange={(e) => setRntDraft({ ...rntDraft, Kapasitas: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Jumlah Unit Tersedia</label>
                <input
                  type="number"
                  min={0}
                  value={rntDraft.Jumlah_Unit ?? 1}
                  onChange={(e) => setRntDraft({ ...rntDraft, Jumlah_Unit: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Status</label>
                <select
                  value={rntDraft.Status ?? 'Aktif'}
                  onChange={(e) => setRntDraft({ ...rntDraft, Status: e.target.value as EntityStatus })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Nonaktif">Nonaktif</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Spesifikasi</label>
                <input
                  value={rntDraft.Spesifikasi ?? ''}
                  onChange={(e) => setRntDraft({ ...rntDraft, Spesifikasi: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Fasilitas</label>
                <input
                  value={rntDraft.Fasilitas ?? ''}
                  onChange={(e) => setRntDraft({ ...rntDraft, Fasilitas: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Deskripsi</label>
                <textarea
                  rows={2}
                  value={rntDraft.Deskripsi ?? ''}
                  onChange={(e) => setRntDraft({ ...rntDraft, Deskripsi: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <ImageInputRow
                  value={rntDraft.Image_URL ?? ''}
                  onChange={(v) => setRntDraft({ ...rntDraft, Image_URL: v })}
                  onError={(m) => onNotify('error', m)}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200">
              <button type="button" onClick={() => setRntDraft(null)} className="px-4 py-2 text-xs font-semibold border border-neutral-300 rounded-lg">
                Batal
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2 text-xs font-semibold text-white rounded-lg" style={{ backgroundColor: 'var(--brand-primary)' }}>
                {saving ? 'Menyimpan...' : 'Simpan Rental'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== ADVENTURE EDITOR MODAL ==================== */}
      {advDraft && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-[#141917]/65 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSave(
                () => api.saveAdventure(token, advDraft),
                'Aktivitas adventure disimpan.',
                () => setAdvDraft(null),
              );
            }}
            className="bg-white border border-neutral-200 rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Kelola Aktivitas Adventure</h3>
              <button type="button" onClick={() => setAdvDraft(null)} aria-label="Tutup modal"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Nama Aktivitas *</label>
                <input required value={advDraft.Nama_Aktivitas ?? ''} onChange={(e) => setAdvDraft({ ...advDraft, Nama_Aktivitas: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 rounded-lg" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Lokasi</label>
                <input value={advDraft.Lokasi ?? ''} onChange={(e) => setAdvDraft({ ...advDraft, Lokasi: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Tingkat Kesulitan</label>
                <select value={advDraft.Tingkat_Kesulitan ?? 'Pemula'} onChange={(e) => setAdvDraft({ ...advDraft, Tingkat_Kesulitan: e.target.value as AdventureDifficulty })} className="w-full px-3 py-2 border border-neutral-300 rounded-lg">
                  {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Durasi</label>
                <input value={advDraft.Durasi ?? ''} onChange={(e) => setAdvDraft({ ...advDraft, Durasi: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Harga (Rp)</label>
                <input type="number" min={0} value={advDraft.Harga ?? 0} onChange={(e) => setAdvDraft({ ...advDraft, Harga: Number(e.target.value) })} className="w-full px-3 py-2 border border-neutral-300 rounded-lg font-mono" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Status</label>
                <select value={advDraft.Status ?? 'Aktif'} onChange={(e) => setAdvDraft({ ...advDraft, Status: e.target.value as EntityStatus })} className="w-full px-3 py-2 border border-neutral-300 rounded-lg">
                  <option value="Aktif">Aktif</option>
                  <option value="Nonaktif">Nonaktif</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Deskripsi</label>
                <textarea rows={2} value={advDraft.Deskripsi ?? ''} onChange={(e) => setAdvDraft({ ...advDraft, Deskripsi: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 rounded-lg" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Fasilitas</label>
                <input value={advDraft.Fasilitas ?? ''} onChange={(e) => setAdvDraft({ ...advDraft, Fasilitas: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 rounded-lg" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Persyaratan Peserta</label>
                <input value={advDraft.Persyaratan ?? ''} onChange={(e) => setAdvDraft({ ...advDraft, Persyaratan: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 rounded-lg" />
              </div>
              <div className="sm:col-span-2">
                <ImageInputRow value={advDraft.Image_URL ?? ''} onChange={(v) => setAdvDraft({ ...advDraft, Image_URL: v })} onError={(m) => onNotify('error', m)} />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200">
              <button type="button" onClick={() => setAdvDraft(null)} className="px-4 py-2 text-xs font-semibold border border-neutral-300 rounded-lg">Batal</button>
              <button type="submit" disabled={saving} className="px-5 py-2 text-xs font-semibold text-white rounded-lg" style={{ backgroundColor: 'var(--brand-primary)' }}>Simpan</button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== CULINARY EDITOR MODAL ==================== */}
      {culDraft && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-[#141917]/65 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSave(
                () => api.saveCulinary(token, culDraft),
                'Destinasi kuliner disimpan.',
                () => setCulDraft(null),
              );
            }}
            className="bg-white border border-neutral-200 rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Kelola Destinasi Kuliner</h3>
              <button type="button" onClick={() => setCulDraft(null)} aria-label="Tutup modal"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Nama Destinasi *</label>
                <input required value={culDraft.Nama_Destinasi ?? ''} onChange={(e) => setCulDraft({ ...culDraft, Nama_Destinasi: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 rounded-lg" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Lokasi</label>
                <input value={culDraft.Lokasi ?? ''} onChange={(e) => setCulDraft({ ...culDraft, Lokasi: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Estimasi Biaya (Rp)</label>
                <input type="number" min={0} value={culDraft.Estimasi_Harga ?? 0} onChange={(e) => setCulDraft({ ...culDraft, Estimasi_Harga: Number(e.target.value) })} className="w-full px-3 py-2 border border-neutral-300 rounded-lg font-mono" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Status</label>
                <select value={culDraft.Status ?? 'Aktif'} onChange={(e) => setCulDraft({ ...culDraft, Status: e.target.value as EntityStatus })} className="w-full px-3 py-2 border border-neutral-300 rounded-lg">
                  <option value="Aktif">Aktif</option>
                  <option value="Nonaktif">Nonaktif</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Rekomendasi Menu</label>
                <input value={culDraft.Rekomendasi_Menu ?? ''} onChange={(e) => setCulDraft({ ...culDraft, Rekomendasi_Menu: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 rounded-lg" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Deskripsi</label>
                <textarea rows={2} value={culDraft.Deskripsi ?? ''} onChange={(e) => setCulDraft({ ...culDraft, Deskripsi: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 rounded-lg" />
              </div>
              <div className="sm:col-span-2">
                <ImageInputRow value={culDraft.Image_URL ?? ''} onChange={(v) => setCulDraft({ ...culDraft, Image_URL: v })} onError={(m) => onNotify('error', m)} />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200">
              <button type="button" onClick={() => setCulDraft(null)} className="px-4 py-2 text-xs font-semibold border border-neutral-300 rounded-lg">Batal</button>
              <button type="submit" disabled={saving} className="px-5 py-2 text-xs font-semibold text-white rounded-lg" style={{ backgroundColor: 'var(--brand-primary)' }}>Simpan</button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== GALLERY EDITOR MODAL ==================== */}
      {galDraft && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-[#141917]/65 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSave(
                () => api.saveGallery(token, galDraft),
                'Foto galeri disimpan.',
                () => setGalDraft(null),
              );
            }}
            className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] text-[#141917] dark:text-[#F2F5F3] rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Kelola Foto Galeri</h3>
              <button type="button" onClick={() => setGalDraft(null)} aria-label="Tutup modal"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold mb-1">Judul Foto *</label>
                <input required value={galDraft.Judul ?? ''} onChange={(e) => setGalDraft({ ...galDraft, Judul: e.target.value })} className="w-full min-w-0 px-3 py-2 border border-neutral-300 dark:border-[#304039] rounded-lg bg-white dark:bg-[#101714]" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Kategori</label>
                  <select value={galDraft.Kategori ?? 'Panorama Bromo'} onChange={(e) => setGalDraft({ ...galDraft, Kategori: e.target.value as GalleryCategory })} className="w-full min-w-0 px-3 py-2 border border-neutral-300 dark:border-[#304039] rounded-lg bg-white dark:bg-[#101714]">
                    {GALLERY_CATS.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Urutan Tampilan</label>
                  <input type="number" min={1} value={galDraft.Urutan ?? 1} onChange={(e) => setGalDraft({ ...galDraft, Urutan: Number(e.target.value) })} className="w-full min-w-0 px-3 py-2 border border-neutral-300 dark:border-[#304039] rounded-lg bg-white dark:bg-[#101714] font-mono" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Deskripsi</label>
                <textarea rows={2} value={galDraft.Deskripsi ?? ''} onChange={(e) => setGalDraft({ ...galDraft, Deskripsi: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 rounded-lg" />
              </div>
              <ImageInputRow value={galDraft.Image_URL ?? ''} onChange={(v) => setGalDraft({ ...galDraft, Image_URL: v })} label="File Foto / URL *" onError={(m) => onNotify('error', m)} />
              <div>
                <label className="block text-xs font-semibold mb-1">Status</label>
                <select value={galDraft.Status ?? 'Aktif'} onChange={(e) => setGalDraft({ ...galDraft, Status: e.target.value as EntityStatus })} className="w-full px-3 py-2 border border-neutral-300 rounded-lg">
                  <option value="Aktif">Aktif</option>
                  <option value="Nonaktif">Nonaktif</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200">
              <button type="button" onClick={() => setGalDraft(null)} className="px-4 py-2 text-xs font-semibold border border-neutral-300 rounded-lg">Batal</button>
              <button type="submit" disabled={saving} className="px-5 py-2 text-xs font-semibold text-white rounded-lg" style={{ backgroundColor: 'var(--brand-primary)' }}>Simpan Foto</button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== TESTIMONIAL EDITOR MODAL ==================== */}
      {testiDraft && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-[#141917]/65 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSave(
                () => api.saveTestimonial(token, testiDraft),
                'Testimoni terverifikasi ditambahkan.',
                () => setTestiDraft(null),
              );
            }}
            className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] text-[#141917] dark:text-[#F2F5F3] rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Tambah Testimoni Pelanggan</h3>
              <button type="button" onClick={() => setTestiDraft(null)} aria-label="Tutup modal"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Nama Pelanggan *</label>
                  <input required value={testiDraft.Nama ?? ''} onChange={(e) => setTestiDraft({ ...testiDraft, Nama: e.target.value })} className="w-full min-w-0 px-3 py-2 border border-neutral-300 dark:border-[#304039] rounded-lg bg-white dark:bg-[#101714]" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Kota Asal / Instansi *</label>
                  <input required value={testiDraft.Asal ?? ''} onChange={(e) => setTestiDraft({ ...testiDraft, Asal: e.target.value })} className="w-full min-w-0 px-3 py-2 border border-neutral-300 dark:border-[#304039] rounded-lg bg-white dark:bg-[#101714]" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Layanan yang Digunakan *</label>
                <input required value={testiDraft.Layanan ?? ''} onChange={(e) => setTestiDraft({ ...testiDraft, Layanan: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Isi Ulasan Asli *</label>
                <textarea required rows={3} value={testiDraft.Ulasan ?? ''} onChange={(e) => setTestiDraft({ ...testiDraft, Ulasan: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 rounded-lg" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200">
              <button type="button" onClick={() => setTestiDraft(null)} className="px-4 py-2 text-xs font-semibold border border-neutral-300 rounded-lg">Batal</button>
              <button type="submit" disabled={saving} className="px-5 py-2 text-xs font-semibold text-white rounded-lg" style={{ backgroundColor: 'var(--brand-primary)' }}>Simpan</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={confirmDelete?.title ?? ''}
        description={confirmDelete?.description ?? ''}
        confirmLabel="Ya, Hapus"
        destructive
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          const act = confirmDelete.action;
          setConfirmDelete(null);
          try {
            await act();
          } catch (err) {
            onNotify('error', err instanceof Error ? err.message : 'Gagal menghapus data.');
          }
        }}
      />
    </div>
  );
}
