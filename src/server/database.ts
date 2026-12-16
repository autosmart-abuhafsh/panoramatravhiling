import fs from 'node:fs';
import path from 'node:path';
import type {
  AdminRecord,
  AdventureItem,
  BookingItem,
  BookingStatus,
  CreateBookingInput,
  CulinaryItem,
  CustomerItem,
  DatabaseSchema,
  GalleryItem,
  PackageItem,
  PaymentStatus,
  RentalItem,
  SettingRow,
  TestimonialItem,
  WebsiteSettings,
} from '../shared/types';
import {
  calculateBookingTotal,
  generateBookingCode,
  normalizeWhatsAppNumber,
  sanitizeHexColor,
  sanitizeSafeUrl,
  validateBookingInput,
} from '../shared/bookingLogic';

import { isAllowedGasWebAppUrl } from './auth';

export const GENERATED_IMAGES = {
  PANORAMATRIP_LOGO: '/src/assets/images/panoramatrip_logo_1797417847633.jpg',
  HERO_BROMO: '/src/assets/images/hero_bromo_sunrise_1797411867938.jpg',
  JEEP_BROMO: '/src/assets/images/jeep_bromo_adventure_1797411872060.jpg',
  HIKING_TRAIL: '/src/assets/images/hiking_mountain_trail_1797411869676.jpg',
  TRAIL_BIKE: '/src/assets/images/trail_bike_adventure_1797411870922.jpg',
  CYCLING_NATURE: '/src/assets/images/cycling_highland_nature_1797411868406.jpg',
  CULINARY_JAVA: '/src/assets/images/culinary_east_java_1797411870891.jpg',
} as const;

// Precomputed salted scrypt hashes for the initial Super Admin account (no plaintext credentials stored)
const INITIAL_ADMIN_SEED = {
  ID_Admin: 'ADM-001',
  Username: 'adminroyan',
  Password_Hash:
    'scrypt$4fb7d92c4e5842e87bd1b8c8560a070a$b741a744c73f1b64db46d43abdcac5fb379dc49b4063a3dd5ae507a4092bbfbc24f5c237b6ecfd7f309fa41f92e3f537be9465e8a4103a7cfb3faf271e870242',
  Mfa_Hash:
    'scrypt$d61641d0aa1efeba5b0e8ca60c3230b5$b29399af060181de08c126c029b06f422adc7dd62203a8bee5c07094601f979331945bb16388e0fab0396ae5c7d953384922cd15264e8b72b420c68a9ced5b8d',
  Pin_Hash:
    'scrypt$e0fbd837e29e5f88bdbf8222301e92af$c3bf63935b595702d504255ba33919c29b30ced76ef72e3bca68c33a2089c127c805252c9514bce27b015b4a999102d427f743710044cb38840dd55e71129696',
  Nama_Admin: 'Admin Royan (Panorama Trip)',
  Role: 'Super Admin' as const,
  Status: 'Aktif' as const,
};

export const DEFAULT_SETTINGS: WebsiteSettings = {
  business_name: 'Panorama Trip',
  tagline: 'Explore Nature. Enjoy The Journey.',
  logo_url: GENERATED_IMAGES.PANORAMATRIP_LOGO,
  hero_image_url: GENERATED_IMAGES.HERO_BROMO,
  hero_headline: 'Jelajahi Keindahan Alam, Ciptakan Pengalaman Perjalanan yang Tak Terlupakan.',
  hero_description:
    'Layanan perjalanan wisata Bromo, sewa Jeep 4x4, sepeda trail, hiking adventure, dan wisata kuliner terorganisasi dengan reservasi online yang transparan.',
  about_profile:
    'Panorama Trip (Traveling Trip – Lancar Jaya) menghadirkan layanan wisata alam, petualangan pegunungan, dan armada rental pilihan yang dikelola secara profesional untuk wisatawan lokal, keluarga, komunitas, maupun rombongan.',
  about_description:
    'Setiap rencana perjalanan kami susun dengan mengutamakan kenyamanan, keamanan armada, ketepatan waktu, serta transparansi informasi fasilitas agar pelanggan menikmati perjalanan tanpa hambatan.',
  about_vision:
    'Menjadi mitra perjalanan wisata alam dan petualangan paling terpercaya dengan standar pelayanan profesional dan pengalaman yang berkesan.',
  about_mission:
    'Menyediakan paket wisata dan armada rental terawat | Memberikan proses pemesanan digital yang cepat dan jelas | Menjaga keamanan serta kenyamanan di setiap destinasi | Menghadirkan pelayanan ramah dan bonus cendera mata sesuai paket pilihan.',
  whatsapp_number: '6280000000000',
  address: 'Alamat kantor & titik temu dapat diperbarui melalui Dashboard Admin.',
  email: 'info@panoramatrip.example',
  instagram_url: '',
  facebook_url: '',
  google_maps_url: '',
  operating_hours: 'Senin – Minggu, 06.00 – 21.00 WIB (Jadwal dapat diatur di Admin)',
  brand_primary_color: '#163A2B',
  brand_accent_color: '#D96B27',
  footer_info:
    'Layanan perjalanan wisata alam, Gunung Bromo, sewa Jeep, sepeda, trail, hiking, dan wisata kuliner.',
  gas_webapp_url: '',
  updated_at: new Date().toISOString(),
};

function createStarterPackages(): PackageItem[] {
  const now = new Date().toISOString();
  return [
    {
      ID_Paket: 'PKT-001',
      Nama_Paket: 'Paket Wisata Bromo Sunrise Eksklusif',
      Kategori: 'Paket Wisata Bromo',
      Deskripsi:
        'Perjalanan menikmati matahari terbit dari titik pandang terbaik kawasan Tengger, dilanjutkan eksplorasi Kawah Bromo, Pasir Berbisik, dan Bukit Teletubbies dengan Jeep 4x4 terawat.',
      Destinasi: 'Penanjakan Sunrise Point, Lautan Pasir, Kawah Bromo, Pura Luhur Poten, Padang Savana',
      Harga: 450000,
      Durasi: '1 Hari (Midnight – Siang)',
      Kapasitas: '1 – 5 Orang / Jeep',
      Fasilitas: 'Armada Jeep 4x4, Driver berpengalaman, Tiket masuk kawasan (sesuai konfirmasi), Dokumentasi standar',
      Include: 'Jeep 4x4 PP dari meeting point | Driver & BBM | Parkir kawasan wisata | Air mineral',
      Exclude: 'Pengeluaran pribadi | Sewa kuda di Kawah Bromo | Makan di luar kesepakatan',
      Bonus: 'Cendera mata khas perjalanan sesuai paket yang dipilih',
      Image_URL: GENERATED_IMAGES.HERO_BROMO,
      Featured: true,
      Status: 'Aktif',
      Created_At: now,
    },
    {
      ID_Paket: 'PKT-002',
      Nama_Paket: 'Paket Wisata Alam & Eksplorasi Savana',
      Kategori: 'Paket Wisata Alam',
      Deskripsi:
        'Jelajahi lanskap pegunungan, jalur hutan pinus, serta perbukitan hijau Jawa Timur dengan ritme perjalanan santai dan spot fotografi alam terbaik.',
      Destinasi: 'Padang Savana, Bukit Perbukitan Hijau, Jalur Hutan Pinus Pegunungan',
      Harga: 375000,
      Durasi: '1 Hari (06.00 – 16.00 WIB)',
      Kapasitas: '2 – 6 Orang',
      Fasilitas: 'Transportasi lokal, Pemandu rute, Air mineral, Waktu eksplorasi fleksibel',
      Include: 'Kendaraan operasional | Driver & pemandu rute | Air mineral | Parkir destinasi',
      Exclude: 'Makan siang pribadi | Kebutuhan obat & perlengkapan pribadi',
      Bonus: 'Cendera mata perjalanan sesuai ketentuan paket',
      Image_URL: GENERATED_IMAGES.HIKING_TRAIL,
      Featured: true,
      Status: 'Aktif',
      Created_At: now,
    },
    {
      ID_Paket: 'PKT-003',
      Nama_Paket: 'Paket Wisata Keluarga Nyaman',
      Kategori: 'Paket Wisata Keluarga',
      Deskripsi:
        'Dirancang khusus untuk perjalanan keluarga lintas usia dengan jadwal yang tidak terburu-buru, kendaraan nyaman, serta persinggahan kuliner lokal yang ramah anak.',
      Destinasi: 'Spot Panorama Bromo, Bukit Savana, Sentra Kuliner Pegunungan',
      Harga: 1650000,
      Durasi: '1 Hari (Private Family Trip)',
      Kapasitas: '4 – 5 Orang (1 Armada Privat)',
      Fasilitas: 'Armada privat, Driver ramah keluarga, Fleksibilitas berhenti istirahat',
      Include: '1 Unit Jeep 4x4 Privat | Driver berpengalaman | BBM & parkir | Koordinasi titik jemput',
      Exclude: 'Tiket masuk tambahan luar rute | Belanja oleh-oleh pribadi',
      Bonus: 'Paket cendera mata keluarga sesuai paket pilihan',
      Image_URL: GENERATED_IMAGES.JEEP_BROMO,
      Featured: true,
      Status: 'Aktif',
      Created_At: now,
    },
    {
      ID_Paket: 'PKT-004',
      Nama_Paket: 'Paket Wisata Rombongan & Komunitas',
      Kategori: 'Paket Wisata Rombongan',
      Deskripsi:
        'Koordinasi perjalanan terpadu untuk rombongan kantor, komunitas traveling, atau gathering dengan konvoi armada Jeep dan pengaturan jadwal terstruktur.',
      Destinasi: 'Sunrise Viewpoint, Lautan Pasir, Padang Savana, Area Gathering',
      Harga: 390000,
      Durasi: '1 – 2 Hari (Fleksibel)',
      Kapasitas: 'Minimal 10 Orang',
      Fasilitas: 'Koordinator lapangan, Multi-unit Jeep 4x4, Pengaturan itinerary grup',
      Include: 'Armada Jeep sesuai jumlah peserta | Koordinator perjalanan | BBM & driver',
      Exclude: 'Akomodasi tambahan di luar penawaran | Konsumsi khusus permintaan tambahan',
      Bonus: 'Cendera mata rombongan sesuai jumlah peserta dan paket',
      Image_URL: GENERATED_IMAGES.CYCLING_NATURE,
      Featured: false,
      Status: 'Aktif',
      Created_At: now,
    },
    {
      ID_Paket: 'PKT-005',
      Nama_Paket: 'Paket Wisata Custom (Rute Sesuai Permintaan)',
      Kategori: 'Paket Wisata Custom',
      Deskripsi:
        'Susun sendiri kombinasi destinasi Bromo, hiking, sewa sepeda trail, hingga wisata kuliner sesuai durasi dan anggaran perjalanan Anda. Harga dikonfirmasi resmi oleh admin.',
      Destinasi: 'Menyesuaikan permintaan pelanggan (Bromo, Pegunungan, Kuliner, Adventure)',
      Harga: 0,
      Durasi: 'Menyesuaikan Rencana Perjalanan',
      Kapasitas: 'Fleksibel (Individu / Keluarga / Grup)',
      Fasilitas: 'Konsultasi itinerary penuh bersama tim Traveling Trip – Lancar Jaya',
      Include: 'Penyusunan rute personal | Estimasi biaya transparan dari admin',
      Exclude: 'Menyesuaikan kesepakatan paket custom',
      Bonus: 'Cendera mata sesuai kesepakatan paket custom',
      Image_URL: GENERATED_IMAGES.TRAIL_BIKE,
      Featured: false,
      Status: 'Aktif',
      Created_At: now,
    },
  ];
}

function createStarterRentals(): RentalItem[] {
  return [
    {
      ID_Rental: 'RNT-001',
      Nama_Produk: 'Jeep Hardtop 4x4 Bromo (Plus Driver)',
      Kategori: 'Jeep Bromo',
      Deskripsi:
        'Armada Toyota Land Cruiser Hardtop 4x4 terawat khusus medan pasir dan tanjakan kawasan Gunung Bromo, dikemudikan driver lokal berpengalaman.',
      Spesifikasi: 'Penggerak 4x4, Suspensi medan pegunungan, Kapasitas nyaman 5 penumpang',
      Fasilitas: 'Driver lokal profesional | BBM rute standar | P3K dasar | Penjemputan meeting point',
      Harga: 650000,
      Durasi: 'Per Trip (Sunrise – 4 Spot Utama)',
      Kapasitas: 'Maksimal 5 Penumpang',
      Jumlah_Unit: 6,
      Image_URL: GENERATED_IMAGES.JEEP_BROMO,
      Status: 'Aktif',
    },
    {
      ID_Rental: 'RNT-002',
      Nama_Produk: 'Sepeda Gunung Touring (MTB Highland)',
      Kategori: 'Sepeda',
      Deskripsi:
        'Sepeda gunung ringan dengan rem cakram hidrolik dan transmisi multi-speed untuk menyusuri jalur perdesaan, perbukitan, dan udara sejuk pegunungan.',
      Spesifikasi: 'Frame Alloy, Rem Cakram, Ban segala medan, Helm keselamatan termasuk',
      Fasilitas: 'Unit sepeda siap pakai | Helm pengaman | Pompa & perlengkapan darurat standar',
      Harga: 150000,
      Durasi: 'Per Hari (Maks. 8 Jam)',
      Kapasitas: '1 Orang / Unit',
      Jumlah_Unit: 10,
      Image_URL: GENERATED_IMAGES.CYCLING_NATURE,
      Status: 'Aktif',
    },
    {
      ID_Rental: 'RNT-003',
      Nama_Produk: 'Sepeda Trail Off-Road 150cc',
      Kategori: 'Sepeda Trail',
      Deskripsi:
        'Motor trail tangguh untuk menjelajah jalur tanah, padang savana, dan trek petualangan pegunungan bersama komunitas maupun perjalanan mandiri.',
      Spesifikasi: 'Mesin 150cc 4-Tak, Ban pacul off-road, Suspensi panjang, Perawatan berkala',
      Fasilitas: 'Unit motor trail terawat | Helm trail | Sarung tangan standar (sesuai stok)',
      Harga: 300000,
      Durasi: 'Per Hari (07.00 – 17.00 WIB)',
      Kapasitas: '1 Pengendara / Unit',
      Jumlah_Unit: 8,
      Image_URL: GENERATED_IMAGES.TRAIL_BIKE,
      Status: 'Aktif',
    },
  ];
}

function createStarterAdventures(): AdventureItem[] {
  return [
    {
      ID_Adventure: 'ADV-001',
      Nama_Aktivitas: 'Hiking Jalur Hutan Pinus & Punggung Bukit',
      Lokasi: 'Kawasan Pegunungan Jawa Timur (Titik temu dikonfirmasi admin)',
      Deskripsi:
        'Pendakian santai menyusuri jalur hutan pinus berudara sejuk menuju punggung bukit dengan panorama lembah dan kabut pagi.',
      Durasi: '4 – 5 Jam (Pulang Pergi)',
      Harga: 250000,
      Tingkat_Kesulitan: 'Pemula',
      Fasilitas: 'Pemandu jalur lokal | Briefing keselamatan | Air mineral | P3K dasar',
      Persyaratan: 'Kondisi fisik sehat | Menggunakan sepatu trekking/outdoor | Membawa jaket hangat',
      Image_URL: GENERATED_IMAGES.HIKING_TRAIL,
      Status: 'Aktif',
    },
    {
      ID_Adventure: 'ADV-002',
      Nama_Aktivitas: 'Trail Adventure Eksplorasi Savana & Kaldera',
      Lokasi: 'Jalur Off-Road Savana & Perbukitan Tengger',
      Deskripsi:
        'Petualangan lintas alam menggunakan sepeda trail melewati jalur berpasir, jalan setapak savana, dan tanjakan panorama pegunungan.',
      Durasi: '5 – 6 Jam',
      Harga: 475000,
      Tingkat_Kesulitan: 'Menengah',
      Fasilitas: 'Unit sepeda trail 150cc | Pemandu rute (leader) | Perlengkapan keselamatan dasar',
      Persyaratan: 'Mampu mengendarai motor kopling/trail | Usia minimal 17 tahun | Mematuhi arahan leader',
      Image_URL: GENERATED_IMAGES.TRAIL_BIKE,
      Status: 'Aktif',
    },
    {
      ID_Adventure: 'ADV-003',
      Nama_Aktivitas: 'Highland Cycling Scenic Route',
      Lokasi: 'Jalur Perbukitan & Terasering Pegunungan',
      Deskripsi:
        'Bersepeda pagi melintasi jalan berliku berpanorama terasering hijau dan pemandangan gunung dengan ritme perjalanan yang dapat disesuaikan.',
      Durasi: '3 – 4 Jam',
      Harga: 225000,
      Tingkat_Kesulitan: 'Pemula',
      Fasilitas: 'Sepeda MTB siap pakai | Helm | Pemandu rute | Istirahat titik panorama',
      Persyaratan: 'Bisa bersepeda dengan baik | Pakaian olahraga nyaman | Kondisi fisik bugar',
      Image_URL: GENERATED_IMAGES.CYCLING_NATURE,
      Status: 'Aktif',
    },
  ];
}

function createStarterCulinaries(): CulinaryItem[] {
  return [
    {
      ID_Culinary: 'CUL-001',
      Nama_Destinasi: 'Wisata Kuliner Hangat Khas Pegunungan',
      Lokasi: 'Kawasan Wisata Dataran Tinggi Jawa Timur',
      Deskripsi:
        'Menikmati hidangan tradisional berkuah hangat, sajian bakar khas daerah, dan minuman rempah setelah menjelajah udara dingin pegunungan.',
      Rekomendasi_Menu: 'Rawon hangat, Soto khas Jawa Timur, Sate lokal, Wedang jahe & kopi pegunungan',
      Estimasi_Harga: 120000,
      Image_URL: GENERATED_IMAGES.CULINARY_JAVA,
      Status: 'Aktif',
    },
    {
      ID_Culinary: 'CUL-002',
      Nama_Destinasi: 'Rute Kuliner Tradisional & Oleh-Oleh Lokal',
      Lokasi: 'Sentra Kuliner & Pasar Tradisional Pilihan',
      Deskripsi:
        'Perjalanan santai mencicipi jajanan pasar autentik, hidangan rumahan lokal, sekaligus singgah di pusat oleh-oleh khas daerah bersama pemandu.',
      Rekomendasi_Menu: 'Hidangan tradisional rumahan, Jajanan khas daerah, Kopi lokal seduh hangat',
      Estimasi_Harga: 0,
      Image_URL: GENERATED_IMAGES.CULINARY_JAVA,
      Status: 'Aktif',
    },
  ];
}

function createStarterGallery(): GalleryItem[] {
  return [
    {
      ID_Gallery: 'GAL-001',
      Judul: 'Golden Sunrise Kaldera Bromo',
      Kategori: 'Panorama Bromo',
      Deskripsi: 'Hamparan lautan awan pagi menyelimuti kaldera dengan cahaya matahari terbit keemasan.',
      Image_URL: GENERATED_IMAGES.HERO_BROMO,
      Urutan: 1,
      Status: 'Aktif',
    },
    {
      ID_Gallery: 'GAL-002',
      Judul: 'Armada Jeep 4x4 di Lautan Pasir',
      Kategori: 'Jeep Adventure',
      Deskripsi: 'Eksplorasi medan pasir vulkanik bersama armada Jeep 4x4 terawat dan driver berpengalaman.',
      Image_URL: GENERATED_IMAGES.JEEP_BROMO,
      Urutan: 2,
      Status: 'Aktif',
    },
    {
      ID_Gallery: 'GAL-003',
      Judul: 'Jalur Hiking Hutan Pinus Pagi',
      Kategori: 'Hiking',
      Deskripsi: 'Langkah pagi menembus kabut tipis dan sinar matahari di sela pepohonan pinus pegunungan.',
      Image_URL: GENERATED_IMAGES.HIKING_TRAIL,
      Urutan: 3,
      Status: 'Aktif',
    },
    {
      ID_Gallery: 'GAL-004',
      Judul: 'Lintasan Sepeda Trail Savana',
      Kategori: 'Aktivitas Wisata',
      Deskripsi: 'Petualangan motor trail melintasi punggung bukit hijau dengan latar pegunungan berkabut.',
      Image_URL: GENERATED_IMAGES.TRAIL_BIKE,
      Urutan: 4,
      Status: 'Aktif',
    },
    {
      ID_Gallery: 'GAL-005',
      Judul: 'Bersepeda Menyusuri Lembah Hijau',
      Kategori: 'Cycling',
      Deskripsi: 'Rute bersepeda pegunungan dengan pemandangan terasering yang tenang dan udara segar.',
      Image_URL: GENERATED_IMAGES.CYCLING_NATURE,
      Urutan: 5,
      Status: 'Aktif',
    },
    {
      ID_Gallery: 'GAL-006',
      Judul: 'Sajian Kuliner Tradisional Pegunungan',
      Kategori: 'Kuliner',
      Deskripsi: 'Hidangan hangat autentik Jawa Timur yang melengkapi setiap perjalanan wisata alam.',
      Image_URL: GENERATED_IMAGES.CULINARY_JAVA,
      Urutan: 6,
      Status: 'Aktif',
    },
  ];
}

function settingsObjectToRows(settings: WebsiteSettings): SettingRow[] {
  const updatedAt = settings.updated_at || new Date().toISOString();
  return (Object.keys(settings) as Array<keyof WebsiteSettings>)
    .filter((key) => key !== 'updated_at')
    .map((key, idx) => ({
      ID: `SET-${String(idx + 1).padStart(3, '0')}`,
      Setting_Key: key,
      Setting_Value: String(settings[key] ?? ''),
      Updated_At: updatedAt,
    }));
}

export function rowsToSettingsObject(rows: SettingRow[]): WebsiteSettings {
  const merged: WebsiteSettings = { ...DEFAULT_SETTINGS };
  let latestUpdated = DEFAULT_SETTINGS.updated_at;
  for (const row of rows) {
    const key = row.Setting_Key as keyof WebsiteSettings;
    if (key in merged && key !== 'updated_at') {
      (merged as unknown as Record<string, string>)[key] = row.Setting_Value ?? '';
    }
    if (row.Updated_At && row.Updated_At > latestUpdated) {
      latestUpdated = row.Updated_At;
    }
  }
  merged.updated_at = latestUpdated;
  return merged;
}

export class SafeDatabase {
  private readonly filePath: string;
  private lockQueue: Promise<void> = Promise.resolve();
  private recentIdempotencyKeys = new Map<string, { booking: BookingItem; createdAt: number }>();

  constructor(filePath?: string) {
    this.filePath = filePath ?? path.resolve(process.cwd(), 'data', 'lancar_jaya_db.json');
    this.runSafeMigrationSync();
  }

  async withLock<T>(task: () => Promise<T> | T): Promise<T> {
    const prev = this.lockQueue;
    let release!: () => void;
    this.lockQueue = new Promise<void>((resolve) => {
      release = resolve;
    });
    await prev;
    try {
      return await task();
    } finally {
      release();
    }
  }

  private ensureDirectory(): void {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  private writeAtomic(data: DatabaseSchema): void {
    this.ensureDirectory();
    const tmpPath = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.filePath);
  }

  /**
   * SAFE MIGRATION (PRD §7.3):
   * - Never wipes or calls clear() on existing sheets/tables.
   * - Checks each table first; creates only missing tables.
   * - Ensures missing setting keys/columns are added without deleting existing records.
   * - Preserves 100% of existing BOOKINGS and CUSTOMERS.
   */
  public runSafeMigrationSync(): { createdTables: string[]; preservedBookings: number; preservedCustomers: number } {
    this.ensureDirectory();
    let existing: Partial<DatabaseSchema> = {};
    let fileExisted = false;

    if (fs.existsSync(this.filePath)) {
      fileExisted = true;
      try {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        existing = JSON.parse(raw) as Partial<DatabaseSchema>;
      } catch {
        // Backup corrupted file rather than destroying it silently
        const backupPath = `${this.filePath}.corrupt.${Date.now()}.bak`;
        fs.copyFileSync(this.filePath, backupPath);
        existing = {};
      }
    }

    const createdTables: string[] = [];

    const ensureArray = <T>(key: keyof DatabaseSchema, seedFn: () => T[]): T[] => {
      const current = existing[key];
      if (Array.isArray(current)) {
        return current as T[];
      }
      createdTables.push(key);
      return seedFn();
    };

    const ADMIN = ensureArray<AdminRecord>('ADMIN', () => [
      { ...INITIAL_ADMIN_SEED, Created_At: new Date().toISOString() },
    ]);
    // Ensure existing admin records have MFA/PIN hash fields populated without wiping existing admins
    let adminPatched = false;
    if (ADMIN.length === 0) {
      ADMIN.push({ ...INITIAL_ADMIN_SEED, Created_At: new Date().toISOString() });
      adminPatched = true;
    } else {
      for (const adm of ADMIN) {
        if (!adm.Mfa_Hash) {
          adm.Mfa_Hash = INITIAL_ADMIN_SEED.Mfa_Hash;
          adminPatched = true;
        }
        if (!adm.Pin_Hash) {
          adm.Pin_Hash = INITIAL_ADMIN_SEED.Pin_Hash;
          adminPatched = true;
        }
        if (adm.Nama_Admin && adm.Nama_Admin.includes('(panoramatrip)')) {
          adm.Nama_Admin = adm.Nama_Admin.replace('(panoramatrip)', '(Panorama Trip)');
          adminPatched = true;
        }
      }
    }
    const PACKAGES = ensureArray<PackageItem>('PACKAGES', createStarterPackages);
    const RENTAL = ensureArray<RentalItem>('RENTAL', createStarterRentals);
    const ADVENTURE = ensureArray<AdventureItem>('ADVENTURE', createStarterAdventures);
    const CULINARY = ensureArray<CulinaryItem>('CULINARY', createStarterCulinaries);
    const BOOKINGS = ensureArray<BookingItem>('BOOKINGS', () => []);
    const CUSTOMERS = ensureArray<CustomerItem>('CUSTOMERS', () => []);
    const GALLERY = ensureArray<GalleryItem>('GALLERY', createStarterGallery);
    const TESTIMONIALS = ensureArray<TestimonialItem>('TESTIMONIALS', () => []);

    // Safe merge for SETTINGS: add missing setting keys without overwriting admin-customized values
    let SETTINGS: SettingRow[];
    let settingsPatched = false;
    if (Array.isArray(existing.SETTINGS)) {
      SETTINGS = [...existing.SETTINGS];
      const existingKeys = new Set(SETTINGS.map((s) => s.Setting_Key));
      const defaults = settingsObjectToRows(DEFAULT_SETTINGS);
      for (const defRow of defaults) {
        if (!existingKeys.has(defRow.Setting_Key)) {
          SETTINGS.push(defRow);
          settingsPatched = true;
        }
      }
      // If logo_url was previously empty, attach the new default panoramatrip logo cleanly
      const logoRow = SETTINGS.find((s) => s.Setting_Key === 'logo_url');
      if (logoRow && !logoRow.Setting_Value) {
        logoRow.Setting_Value = DEFAULT_SETTINGS.logo_url;
        settingsPatched = true;
      }
      const nameRow = SETTINGS.find((s) => s.Setting_Key === 'business_name');
      if (
        nameRow &&
        (nameRow.Setting_Value === 'Traveling Trip – Lancar Jaya' ||
          nameRow.Setting_Value.toLowerCase() === 'panoramatrip')
      ) {
        nameRow.Setting_Value = DEFAULT_SETTINGS.business_name;
        settingsPatched = true;
      }
      const aboutRow = SETTINGS.find((s) => s.Setting_Key === 'about_profile');
      if (aboutRow && aboutRow.Setting_Value.startsWith('panoramatrip ')) {
        aboutRow.Setting_Value = aboutRow.Setting_Value.replace(/^panoramatrip\b/, 'Panorama Trip');
        settingsPatched = true;
      }
    } else {
      createdTables.push('SETTINGS');
      SETTINGS = settingsObjectToRows(DEFAULT_SETTINGS);
    }

    const migrated: DatabaseSchema = {
      ADMIN,
      SETTINGS,
      PACKAGES,
      RENTAL,
      ADVENTURE,
      CULINARY,
      BOOKINGS,
      CUSTOMERS,
      GALLERY,
      TESTIMONIALS,
    };

    if (!fileExisted || createdTables.length > 0 || adminPatched || settingsPatched) {
      this.writeAtomic(migrated);
    }

    return {
      createdTables,
      preservedBookings: BOOKINGS.length,
      preservedCustomers: CUSTOMERS.length,
    };
  }

  public readAll(): DatabaseSchema {
    const raw = fs.readFileSync(this.filePath, 'utf8');
    return JSON.parse(raw) as DatabaseSchema;
  }

  public getSettings(): WebsiteSettings {
    const db = this.readAll();
    return rowsToSettingsObject(db.SETTINGS);
  }

  public async updateSettings(partial: Partial<WebsiteSettings>): Promise<WebsiteSettings> {
    return this.withLock(() => {
      const db = this.readAll();
      const current = rowsToSettingsObject(db.SETTINGS);
      const now = new Date().toISOString();

      const next: WebsiteSettings = {
        ...current,
        ...partial,
        brand_primary_color: sanitizeHexColor(
          partial.brand_primary_color ?? current.brand_primary_color,
          DEFAULT_SETTINGS.brand_primary_color,
        ),
        brand_accent_color: sanitizeHexColor(
          partial.brand_accent_color ?? current.brand_accent_color,
          DEFAULT_SETTINGS.brand_accent_color,
        ),
        updated_at: now,
      };

      // Validate URL fields safely
      const urlFields: Array<keyof WebsiteSettings> = [
        'logo_url',
        'hero_image_url',
        'instagram_url',
        'facebook_url',
        'google_maps_url',
      ];
      for (const field of urlFields) {
        if (partial[field] !== undefined) {
          const safe = sanitizeSafeUrl(String(partial[field]));
          if (safe === null) {
            throw new Error(`URL tidak valid pada field ${field}. Gunakan https:// atau unggah file gambar.`);
          }
          next[field] = safe;
        }
      }

      if (partial.gas_webapp_url !== undefined) {
        const safeGas = isAllowedGasWebAppUrl(String(partial.gas_webapp_url));
        if (safeGas === null) {
          throw new Error(
            'URL Google Apps Script tidak valid. Gunakan URL resmi https://script.google.com/macros/s/.../exec.',
          );
        }
        next.gas_webapp_url = safeGas;
      }

      if (partial.whatsapp_number !== undefined) {
        next.whatsapp_number = normalizeWhatsAppNumber(partial.whatsapp_number) || current.whatsapp_number;
      }

      db.SETTINGS = settingsObjectToRows(next);
      this.writeAtomic(db);
      return next;
    });
  }

  public getActiveAdmins(): AdminRecord[] {
    const db = this.readAll();
    return db.ADMIN.filter((a) => a.Status === 'Aktif');
  }

  public async bootstrapFirstAdmin(
    username: string,
    passwordHash: string,
    namaAdmin: string,
    mfaHash?: string,
    pinHash?: string,
  ): Promise<AdminRecord> {
    return this.withLock(() => {
      const db = this.readAll();
      if (db.ADMIN.some((a) => a.Status === 'Aktif')) {
        throw new Error('Akun administrator sudah diinisialisasi.');
      }
      const record: AdminRecord = {
        ID_Admin: 'ADM-001',
        Username: username.trim().toLowerCase(),
        Password_Hash: passwordHash,
        Mfa_Hash: mfaHash || INITIAL_ADMIN_SEED.Mfa_Hash,
        Pin_Hash: pinHash || INITIAL_ADMIN_SEED.Pin_Hash,
        Nama_Admin: namaAdmin.trim() || 'Administrator',
        Role: 'Super Admin',
        Status: 'Aktif',
        Created_At: new Date().toISOString(),
      };
      db.ADMIN.push(record);
      this.writeAtomic(db);
      return record;
    });
  }

  public async updateAdminCredentials(
    adminId: string,
    patch: {
      passwordHash?: string;
      mfaHash?: string;
      pinHash?: string;
      namaAdmin?: string;
    },
  ): Promise<AdminRecord> {
    return this.withLock(() => {
      const db = this.readAll();
      const idx = db.ADMIN.findIndex((a) => a.ID_Admin === adminId);
      if (idx === -1) {
        throw new Error('Akun admin tidak ditemukan di database.');
      }
      const updated: AdminRecord = {
        ...db.ADMIN[idx],
        Password_Hash: patch.passwordHash ?? db.ADMIN[idx].Password_Hash,
        Mfa_Hash: patch.mfaHash ?? db.ADMIN[idx].Mfa_Hash,
        Pin_Hash: patch.pinHash ?? db.ADMIN[idx].Pin_Hash,
        Nama_Admin: patch.namaAdmin?.trim() || db.ADMIN[idx].Nama_Admin,
      };
      db.ADMIN[idx] = updated;
      this.writeAtomic(db);
      return updated;
    });
  }

  public async createBooking(input: CreateBookingInput): Promise<BookingItem> {
    return this.withLock(() => {
      // Idempotency guard against accidental double-clicks
      const nowMs = Date.now();
      for (const [k, v] of this.recentIdempotencyKeys.entries()) {
        if (nowMs - v.createdAt > 5 * 60 * 1000) {
          this.recentIdempotencyKeys.delete(k);
        }
      }
      if (input.idempotency_key && this.recentIdempotencyKeys.has(input.idempotency_key)) {
        return this.recentIdempotencyKeys.get(input.idempotency_key)!.booking;
      }

      const validation = validateBookingInput(input);
      if (!validation.valid) {
        const firstErr = Object.values(validation.errors)[0] || 'Data pemesanan tidak valid.';
        const err = new Error(firstErr) as Error & { fieldErrors?: Record<string, string> };
        err.fieldErrors = validation.errors;
        throw err;
      }

      const db = this.readAll();
      let productName = '';
      let subCategory = '';
      let unitPrice = 0;

      if (input.kategori === 'Paket Wisata') {
        const pkg = db.PACKAGES.find((p) => p.ID_Paket === input.id_produk && p.Status === 'Aktif');
        if (!pkg) {
          throw new Error('Paket wisata tidak ditemukan atau sedang nonaktif.');
        }
        productName = pkg.Nama_Paket;
        subCategory = pkg.Kategori;
        unitPrice = pkg.Harga;
      } else if (input.kategori === 'Rental') {
        const rnt = db.RENTAL.find((r) => r.ID_Rental === input.id_produk && r.Status === 'Aktif');
        if (!rnt) {
          throw new Error('Unit rental tidak ditemukan atau sedang tidak tersedia.');
        }
        // Check unit availability on that date
        const bookedUnitsOnDate = db.BOOKINGS.filter(
          (b) =>
            b.ID_Produk === rnt.ID_Rental &&
            b.Tanggal_Perjalanan === input.tanggal_perjalanan &&
            b.Status_Booking !== 'Cancelled',
        ).reduce((sum, b) => sum + b.Kuantitas, 0);

        const remainingUnits = rnt.Jumlah_Unit - bookedUnitsOnDate;
        if (input.kuantitas > remainingUnits) {
          throw new Error(
            remainingUnits <= 0
              ? `Mohon maaf, seluruh unit ${rnt.Nama_Produk} pada tanggal ${input.tanggal_perjalanan} sudah terpesan. Silakan pilih tanggal lain.`
              : `Ketersediaan unit ${rnt.Nama_Produk} pada tanggal ${input.tanggal_perjalanan} tersisa ${remainingUnits} unit.`,
          );
        }
        productName = rnt.Nama_Produk;
        subCategory = rnt.Kategori;
        unitPrice = rnt.Harga;
      } else if (input.kategori === 'Adventure') {
        const adv = db.ADVENTURE.find((a) => a.ID_Adventure === input.id_produk && a.Status === 'Aktif');
        if (!adv) {
          throw new Error('Aktivitas adventure tidak ditemukan atau sedang nonaktif.');
        }
        productName = adv.Nama_Aktivitas;
        subCategory = adv.Tingkat_Kesulitan;
        unitPrice = adv.Harga;
      } else if (input.kategori === 'Culinary') {
        const cul = db.CULINARY.find((c) => c.ID_Culinary === input.id_produk && c.Status === 'Aktif');
        if (!cul) {
          throw new Error('Destinasi kuliner tidak ditemukan atau sedang nonaktif.');
        }
        productName = cul.Nama_Destinasi;
        subCategory = 'Wisata Kuliner';
        unitPrice = cul.Estimasi_Harga;
      }

      const now = new Date();
      const nowIso = now.toISOString();
      const existingCodes = db.BOOKINGS.map((b) => b.Kode_Booking);
      const bookingCode = generateBookingCode(now, existingCodes);
      const total = calculateBookingTotal(unitPrice, input.kuantitas);
      const normalizedWa = normalizeWhatsAppNumber(input.whatsapp);

      const newBooking: BookingItem = {
        ID_Booking: `BKG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        Kode_Booking: bookingCode,
        Tanggal_Booking: nowIso,
        Nama_Pelanggan: input.nama_pelanggan.trim(),
        WhatsApp: normalizedWa,
        Email: (input.email ?? '').trim(),
        ID_Produk: input.id_produk,
        Nama_Produk: productName,
        Kategori: input.kategori,
        Sub_Kategori: subCategory,
        Tanggal_Perjalanan: input.tanggal_perjalanan,
        Jumlah_Peserta: Number(input.jumlah_peserta),
        Kuantitas: Number(input.kuantitas),
        Harga: unitPrice,
        Total: total,
        Permintaan_Khusus: (input.permintaan_khusus ?? '').trim(),
        Catatan: (input.catatan ?? '').trim(),
        Status_Booking: 'Pending',
        Status_Pembayaran: 'Unpaid',
        Updated_At: nowIso,
      };

      db.BOOKINGS.unshift(newBooking);
      this.syncCustomersTable(db);
      this.writeAtomic(db);

      if (input.idempotency_key) {
        this.recentIdempotencyKeys.set(input.idempotency_key, {
          booking: newBooking,
          createdAt: nowMs,
        });
      }

      return newBooking;
    });
  }

  private syncCustomersTable(db: DatabaseSchema): void {
    const byWa = new Map<string, CustomerItem>();
    for (const existing of db.CUSTOMERS) {
      byWa.set(existing.WhatsApp, {
        ...existing,
        Total_Booking: 0,
        Total_Transaksi: 0,
      });
    }

    let counter = db.CUSTOMERS.length;
    for (const b of db.BOOKINGS) {
      const wa = b.WhatsApp;
      let customer = byWa.get(wa);
      if (!customer) {
        counter += 1;
        customer = {
          ID_Customer: `CST-${String(counter).padStart(4, '0')}`,
          Nama: b.Nama_Pelanggan,
          WhatsApp: wa,
          Email: b.Email,
          Total_Booking: 0,
          Total_Transaksi: 0,
          Last_Booking: b.Tanggal_Booking,
        };
        byWa.set(wa, customer);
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

    db.CUSTOMERS = Array.from(byWa.values()).sort((a, b) =>
      (b.Last_Booking || '').localeCompare(a.Last_Booking || ''),
    );
  }

  public async updateBooking(
    idBooking: string,
    patch: Partial<{
      Status_Booking: BookingStatus;
      Status_Pembayaran: PaymentStatus;
      Tanggal_Perjalanan: string;
      Jumlah_Peserta: number;
      Kuantitas: number;
      Permintaan_Khusus: string;
      Catatan: string;
    }>,
  ): Promise<BookingItem> {
    return this.withLock(() => {
      const db = this.readAll();
      const idx = db.BOOKINGS.findIndex((b) => b.ID_Booking === idBooking);
      if (idx === -1) {
        throw new Error('Data booking tidak ditemukan.');
      }

      const current = db.BOOKINGS[idx];
      const nextQty = patch.Kuantitas !== undefined ? Math.max(1, Math.floor(Number(patch.Kuantitas))) : current.Kuantitas;
      const nextParticipants =
        patch.Jumlah_Peserta !== undefined ? Math.max(1, Math.floor(Number(patch.Jumlah_Peserta))) : current.Jumlah_Peserta;

      const updated: BookingItem = {
        ...current,
        Status_Booking: patch.Status_Booking ?? current.Status_Booking,
        Status_Pembayaran:
          patch.Status_Pembayaran ??
          (patch.Status_Booking === 'Paid' ? 'Verified' : current.Status_Pembayaran),
        Tanggal_Perjalanan: patch.Tanggal_Perjalanan ?? current.Tanggal_Perjalanan,
        Jumlah_Peserta: nextParticipants,
        Kuantitas: nextQty,
        Total: calculateBookingTotal(current.Harga, nextQty),
        Permintaan_Khusus: patch.Permintaan_Khusus ?? current.Permintaan_Khusus,
        Catatan: patch.Catatan ?? current.Catatan,
        Updated_At: new Date().toISOString(),
      };

      db.BOOKINGS[idx] = updated;
      this.syncCustomersTable(db);
      this.writeAtomic(db);
      return updated;
    });
  }

  public async deleteBooking(idBooking: string): Promise<void> {
    return this.withLock(() => {
      const db = this.readAll();
      const before = db.BOOKINGS.length;
      db.BOOKINGS = db.BOOKINGS.filter((b) => b.ID_Booking !== idBooking);
      if (db.BOOKINGS.length === before) {
        throw new Error('Data booking tidak ditemukan.');
      }
      this.syncCustomersTable(db);
      this.writeAtomic(db);
    });
  }

  // Generic CRUD helpers for catalog tables
  public async savePackage(item: Omit<PackageItem, 'ID_Paket' | 'Created_At'> & { ID_Paket?: string }): Promise<PackageItem> {
    return this.withLock(() => {
      const db = this.readAll();
      const safeImg = sanitizeSafeUrl(item.Image_URL);
      if (safeImg === null) throw new Error('URL gambar paket tidak valid.');

      if (item.ID_Paket) {
        const idx = db.PACKAGES.findIndex((p) => p.ID_Paket === item.ID_Paket);
        if (idx === -1) throw new Error('Paket tidak ditemukan.');
        const updated: PackageItem = {
          ...db.PACKAGES[idx],
          ...item,
          Harga: Math.max(0, Number(item.Harga) || 0),
          Image_URL: safeImg || db.PACKAGES[idx].Image_URL,
        };
        db.PACKAGES[idx] = updated;
        this.writeAtomic(db);
        return updated;
      }

      const created: PackageItem = {
        ...item,
        ID_Paket: `PKT-${String(db.PACKAGES.length + 1).padStart(3, '0')}-${Date.now().toString().slice(-3)}`,
        Harga: Math.max(0, Number(item.Harga) || 0),
        Image_URL: safeImg || GENERATED_IMAGES.HERO_BROMO,
        Created_At: new Date().toISOString(),
      };
      db.PACKAGES.unshift(created);
      this.writeAtomic(db);
      return created;
    });
  }

  public async deletePackage(id: string): Promise<void> {
    return this.withLock(() => {
      const db = this.readAll();
      db.PACKAGES = db.PACKAGES.filter((p) => p.ID_Paket !== id);
      this.writeAtomic(db);
    });
  }

  public async saveRental(item: Omit<RentalItem, 'ID_Rental'> & { ID_Rental?: string }): Promise<RentalItem> {
    return this.withLock(() => {
      const db = this.readAll();
      const safeImg = sanitizeSafeUrl(item.Image_URL);
      if (safeImg === null) throw new Error('URL gambar rental tidak valid.');

      if (item.ID_Rental) {
        const idx = db.RENTAL.findIndex((r) => r.ID_Rental === item.ID_Rental);
        if (idx === -1) throw new Error('Produk rental tidak ditemukan.');
        const updated: RentalItem = {
          ...db.RENTAL[idx],
          ...item,
          Harga: Math.max(0, Number(item.Harga) || 0),
          Jumlah_Unit: Math.max(0, Math.floor(Number(item.Jumlah_Unit) || 0)),
          Image_URL: safeImg || db.RENTAL[idx].Image_URL,
        };
        db.RENTAL[idx] = updated;
        this.writeAtomic(db);
        return updated;
      }

      const created: RentalItem = {
        ...item,
        ID_Rental: `RNT-${String(db.RENTAL.length + 1).padStart(3, '0')}-${Date.now().toString().slice(-3)}`,
        Harga: Math.max(0, Number(item.Harga) || 0),
        Jumlah_Unit: Math.max(0, Math.floor(Number(item.Jumlah_Unit) || 0)),
        Image_URL: safeImg || GENERATED_IMAGES.JEEP_BROMO,
      };
      db.RENTAL.unshift(created);
      this.writeAtomic(db);
      return created;
    });
  }

  public async deleteRental(id: string): Promise<void> {
    return this.withLock(() => {
      const db = this.readAll();
      db.RENTAL = db.RENTAL.filter((r) => r.ID_Rental !== id);
      this.writeAtomic(db);
    });
  }

  public async saveAdventure(item: Omit<AdventureItem, 'ID_Adventure'> & { ID_Adventure?: string }): Promise<AdventureItem> {
    return this.withLock(() => {
      const db = this.readAll();
      const safeImg = sanitizeSafeUrl(item.Image_URL);
      if (safeImg === null) throw new Error('URL gambar adventure tidak valid.');

      if (item.ID_Adventure) {
        const idx = db.ADVENTURE.findIndex((a) => a.ID_Adventure === item.ID_Adventure);
        if (idx === -1) throw new Error('Aktivitas adventure tidak ditemukan.');
        const updated: AdventureItem = {
          ...db.ADVENTURE[idx],
          ...item,
          Harga: Math.max(0, Number(item.Harga) || 0),
          Image_URL: safeImg || db.ADVENTURE[idx].Image_URL,
        };
        db.ADVENTURE[idx] = updated;
        this.writeAtomic(db);
        return updated;
      }

      const created: AdventureItem = {
        ...item,
        ID_Adventure: `ADV-${String(db.ADVENTURE.length + 1).padStart(3, '0')}-${Date.now().toString().slice(-3)}`,
        Harga: Math.max(0, Number(item.Harga) || 0),
        Image_URL: safeImg || GENERATED_IMAGES.HIKING_TRAIL,
      };
      db.ADVENTURE.unshift(created);
      this.writeAtomic(db);
      return created;
    });
  }

  public async deleteAdventure(id: string): Promise<void> {
    return this.withLock(() => {
      const db = this.readAll();
      db.ADVENTURE = db.ADVENTURE.filter((a) => a.ID_Adventure !== id);
      this.writeAtomic(db);
    });
  }

  public async saveCulinary(item: Omit<CulinaryItem, 'ID_Culinary'> & { ID_Culinary?: string }): Promise<CulinaryItem> {
    return this.withLock(() => {
      const db = this.readAll();
      const safeImg = sanitizeSafeUrl(item.Image_URL);
      if (safeImg === null) throw new Error('URL gambar kuliner tidak valid.');

      if (item.ID_Culinary) {
        const idx = db.CULINARY.findIndex((c) => c.ID_Culinary === item.ID_Culinary);
        if (idx === -1) throw new Error('Destinasi kuliner tidak ditemukan.');
        const updated: CulinaryItem = {
          ...db.CULINARY[idx],
          ...item,
          Estimasi_Harga: Math.max(0, Number(item.Estimasi_Harga) || 0),
          Image_URL: safeImg || db.CULINARY[idx].Image_URL,
        };
        db.CULINARY[idx] = updated;
        this.writeAtomic(db);
        return updated;
      }

      const created: CulinaryItem = {
        ...item,
        ID_Culinary: `CUL-${String(db.CULINARY.length + 1).padStart(3, '0')}-${Date.now().toString().slice(-3)}`,
        Estimasi_Harga: Math.max(0, Number(item.Estimasi_Harga) || 0),
        Image_URL: safeImg || GENERATED_IMAGES.CULINARY_JAVA,
      };
      db.CULINARY.unshift(created);
      this.writeAtomic(db);
      return created;
    });
  }

  public async deleteCulinary(id: string): Promise<void> {
    return this.withLock(() => {
      const db = this.readAll();
      db.CULINARY = db.CULINARY.filter((c) => c.ID_Culinary !== id);
      this.writeAtomic(db);
    });
  }

  public async saveGallery(item: Omit<GalleryItem, 'ID_Gallery'> & { ID_Gallery?: string }): Promise<GalleryItem> {
    return this.withLock(() => {
      const db = this.readAll();
      const safeImg = sanitizeSafeUrl(item.Image_URL);
      if (!safeImg) throw new Error('URL atau unggahan gambar galeri wajib valid.');

      if (item.ID_Gallery) {
        const idx = db.GALLERY.findIndex((g) => g.ID_Gallery === item.ID_Gallery);
        if (idx === -1) throw new Error('Foto galeri tidak ditemukan.');
        const updated: GalleryItem = {
          ...db.GALLERY[idx],
          ...item,
          Urutan: Math.max(1, Math.floor(Number(item.Urutan) || 1)),
          Image_URL: safeImg,
        };
        db.GALLERY[idx] = updated;
        this.writeAtomic(db);
        return updated;
      }

      const created: GalleryItem = {
        ...item,
        ID_Gallery: `GAL-${String(db.GALLERY.length + 1).padStart(3, '0')}-${Date.now().toString().slice(-3)}`,
        Urutan: Math.max(1, Math.floor(Number(item.Urutan) || db.GALLERY.length + 1)),
        Image_URL: safeImg,
      };
      db.GALLERY.push(created);
      this.writeAtomic(db);
      return created;
    });
  }

  public async deleteGallery(id: string): Promise<void> {
    return this.withLock(() => {
      const db = this.readAll();
      db.GALLERY = db.GALLERY.filter((g) => g.ID_Gallery !== id);
      this.writeAtomic(db);
    });
  }

  public async saveTestimonial(
    item: Omit<TestimonialItem, 'ID_Testimoni'> & { ID_Testimoni?: string },
  ): Promise<TestimonialItem> {
    return this.withLock(() => {
      const db = this.readAll();
      if (item.ID_Testimoni) {
        const idx = db.TESTIMONIALS.findIndex((t) => t.ID_Testimoni === item.ID_Testimoni);
        if (idx === -1) throw new Error('Testimoni tidak ditemukan.');
        const updated: TestimonialItem = { ...db.TESTIMONIALS[idx], ...item };
        db.TESTIMONIALS[idx] = updated;
        this.writeAtomic(db);
        return updated;
      }
      const created: TestimonialItem = {
        ...item,
        ID_Testimoni: `TST-${Date.now().toString().slice(-5)}`,
        Tanggal: item.Tanggal || new Date().toISOString().slice(0, 10),
      };
      db.TESTIMONIALS.unshift(created);
      this.writeAtomic(db);
      return created;
    });
  }

  public async deleteTestimonial(id: string): Promise<void> {
    return this.withLock(() => {
      const db = this.readAll();
      db.TESTIMONIALS = db.TESTIMONIALS.filter((t) => t.ID_Testimoni !== id);
      this.writeAtomic(db);
    });
  }
}

export const db = new SafeDatabase();
