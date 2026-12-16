export type EntityStatus = 'Aktif' | 'Nonaktif';

export type PackageCategory =
  | 'Paket Wisata Bromo'
  | 'Paket Wisata Alam'
  | 'Paket Wisata Keluarga'
  | 'Paket Wisata Rombongan'
  | 'Paket Wisata Custom';

export type RentalCategory = 'Jeep Bromo' | 'Sepeda' | 'Sepeda Trail';

export type AdventureDifficulty = 'Pemula' | 'Menengah' | 'Menantang';

export type GalleryCategory =
  | 'Panorama Bromo'
  | 'Jeep Adventure'
  | 'Hiking'
  | 'Cycling'
  | 'Aktivitas Wisata'
  | 'Kuliner'
  | 'Dokumentasi Pelanggan';

export type ServiceType = 'Paket Wisata' | 'Rental' | 'Adventure' | 'Culinary';

export type BookingStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Waiting Payment'
  | 'Paid'
  | 'Completed'
  | 'Cancelled';

export type PaymentStatus =
  | 'Unpaid'
  | 'Waiting Verification'
  | 'Verified'
  | 'Refunded';

export type Locale = 'id' | 'en';
export type ThemeMode = 'light' | 'dark';

export interface AdminRecord {
  ID_Admin: string;
  Username: string;
  Password_Hash: string;
  Mfa_Hash: string;
  Pin_Hash: string;
  Nama_Admin: string;
  Role: 'Super Admin' | 'Admin';
  Status: EntityStatus;
  Created_At: string;
}

export interface WebsiteSettings {
  business_name: string;
  tagline: string;
  logo_url: string;
  hero_image_url: string;
  hero_headline: string;
  hero_description: string;
  about_profile: string;
  about_description: string;
  about_vision: string;
  about_mission: string;
  whatsapp_number: string;
  address: string;
  email: string;
  instagram_url: string;
  facebook_url: string;
  google_maps_url: string;
  operating_hours: string;
  brand_primary_color: string;
  brand_accent_color: string;
  footer_info: string;
  gas_webapp_url: string;
  updated_at: string;
}

export interface SettingRow {
  ID: string;
  Setting_Key: keyof WebsiteSettings | string;
  Setting_Value: string;
  Updated_At: string;
}

export interface PackageItem {
  ID_Paket: string;
  Nama_Paket: string;
  Kategori: PackageCategory;
  Deskripsi: string;
  Destinasi: string;
  Harga: number;
  Durasi: string;
  Kapasitas: string;
  Fasilitas: string;
  Include: string;
  Exclude: string;
  Bonus: string;
  Image_URL: string;
  Featured: boolean;
  Status: EntityStatus;
  Created_At: string;
}

export interface RentalItem {
  ID_Rental: string;
  Nama_Produk: string;
  Kategori: RentalCategory;
  Deskripsi: string;
  Spesifikasi: string;
  Fasilitas: string;
  Harga: number;
  Durasi: string;
  Kapasitas: string;
  Jumlah_Unit: number;
  Image_URL: string;
  Status: EntityStatus;
}

export interface AdventureItem {
  ID_Adventure: string;
  Nama_Aktivitas: string;
  Lokasi: string;
  Deskripsi: string;
  Durasi: string;
  Harga: number;
  Tingkat_Kesulitan: AdventureDifficulty;
  Fasilitas: string;
  Persyaratan: string;
  Image_URL: string;
  Status: EntityStatus;
}

export interface CulinaryItem {
  ID_Culinary: string;
  Nama_Destinasi: string;
  Lokasi: string;
  Deskripsi: string;
  Rekomendasi_Menu: string;
  Estimasi_Harga: number;
  Image_URL: string;
  Status: EntityStatus;
}

export interface BookingItem {
  ID_Booking: string;
  Kode_Booking: string;
  Tanggal_Booking: string;
  Nama_Pelanggan: string;
  WhatsApp: string;
  Email: string;
  ID_Produk: string;
  Nama_Produk: string;
  Kategori: ServiceType;
  Sub_Kategori: string;
  Tanggal_Perjalanan: string;
  Jumlah_Peserta: number;
  Kuantitas: number;
  Harga: number;
  Total: number;
  Permintaan_Khusus: string;
  Catatan: string;
  Status_Booking: BookingStatus;
  Status_Pembayaran: PaymentStatus;
  Updated_At: string;
}

export interface CustomerItem {
  ID_Customer: string;
  Nama: string;
  WhatsApp: string;
  Email: string;
  Total_Booking: number;
  Total_Transaksi: number;
  Last_Booking: string;
}

export interface GalleryItem {
  ID_Gallery: string;
  Judul: string;
  Kategori: GalleryCategory;
  Deskripsi: string;
  Image_URL: string;
  Urutan: number;
  Status: EntityStatus;
}

export interface TestimonialItem {
  ID_Testimoni: string;
  Nama: string;
  Asal: string;
  Layanan: string;
  Ulasan: string;
  Tanggal: string;
  Status: EntityStatus;
}

export interface DatabaseSchema {
  ADMIN: AdminRecord[];
  SETTINGS: SettingRow[];
  PACKAGES: PackageItem[];
  RENTAL: RentalItem[];
  ADVENTURE: AdventureItem[];
  CULINARY: CulinaryItem[];
  BOOKINGS: BookingItem[];
  CUSTOMERS: CustomerItem[];
  GALLERY: GalleryItem[];
  TESTIMONIALS: TestimonialItem[];
}

export interface PublicBootstrapData {
  settings: WebsiteSettings;
  packages: PackageItem[];
  rentals: RentalItem[];
  adventures: AdventureItem[];
  culinaries: CulinaryItem[];
  gallery: GalleryItem[];
  testimonials: TestimonialItem[];
}

export interface DashboardStats {
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  paidBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  totalCustomers: number;
  activePackages: number;
  activeRentals: number;
  estimatedRevenue: number;
  verifiedRevenue: number;
  bookingsByCategory: Array<{ category: ServiceType; count: number; revenue: number }>;
  monthlyBookings: Array<{ month: string; count: number; revenue: number }>;
}

export interface CreateBookingInput {
  nama_pelanggan: string;
  whatsapp: string;
  email?: string;
  kategori: ServiceType;
  id_produk: string;
  tanggal_perjalanan: string;
  jumlah_peserta: number;
  kuantitas: number;
  permintaan_khusus?: string;
  catatan?: string;
  idempotency_key?: string;
}
