import { createContext, useContext } from 'react';
import type { Locale } from './types';

export const TRANSLATIONS: Record<Locale, Record<string, string>> = {
  id: {
    // Nav
    'nav.home': 'Home',
    'nav.about': 'Tentang Kami',
    'nav.packages': 'Paket Wisata',
    'nav.rental': 'Rental',
    'nav.adventure': 'Adventure',
    'nav.culinary': 'Kuliner',
    'nav.gallery': 'Galeri',
    'nav.contact': 'Kontak',
    'nav.bookNow': 'Booking Sekarang',
    'nav.admin': 'Admin',
    'nav.openMenu': 'Buka menu navigasi',
    'nav.closeMenu': 'Tutup menu navigasi',
    'nav.toggleTheme': 'Ganti mode gelap atau terang',
    'nav.toggleLang': 'Ganti bahasa Indonesia atau Inggris',

    // Splash
    'splash.loading': 'Menyiapkan pengalaman wisata alam...',
    'splash.skip': 'Lewati Intro',

    // Hero
    'hero.viewPackages': 'Lihat Paket Wisata',
    'hero.bookNow': 'Booking Sekarang',
    'hero.statPackages': 'Katalog Paket',
    'hero.statPackagesVal': 'Pilihan Paket Aktif',
    'hero.statFleet': 'Armada Rental',
    'hero.statFleetVal': 'Unit Siap Jalan',
    'hero.statRoutes': 'Aktivitas & Kuliner',
    'hero.statRoutesVal': 'Rute Terkurasi',
    'hero.statBooking': 'Sistem Reservasi',
    'hero.statBookingVal': 'Kode Booking & Voucher',

    // Home sections
    'home.servicesKicker': 'Layanan Utama',
    'home.servicesTitle': 'Seluruh Kebutuhan Perjalanan Alam dalam Satu Platform',
    'home.servicesDesc':
      'Pilih pengalaman perjalanan yang sesuai dengan gaya liburan Anda, mulai dari eksplorasi Bromo hingga sewa armada dan wisata kuliner.',
    'home.exploreService': 'Jelajahi layanan',
    'home.featuredKicker': 'Paket Unggulan',
    'home.featuredTitle': 'Paket Wisata Pilihan Pelanggan',
    'home.viewAllPackages': 'Lihat semua paket',
    'home.startingFrom': 'Mulai dari',
    'home.viewDetail': 'Lihat Detail',
    'home.book': 'Booking',
    'home.whyKicker': 'Mengapa Memilih Kami',
    'home.whyTitle': 'Perjalanan Terencana dengan Standar Layanan Profesional',
    'home.whyDesc':
      'Kami menjaga kejelasan setiap detail mulai dari kondisi armada, kejelasan fasilitas, hingga kemudahan konfirmasi reservasi.',
    'home.galleryKicker': 'Dokumentasi Perjalanan',
    'home.galleryTitle': 'Galeri Panorama & Aktivitas',
    'home.openGallery': 'Buka galeri lengkap',
    'home.testiKicker': 'Ulasan Pelanggan',
    'home.testiTitle': 'Cerita Perjalanan Bersama',
    'home.testiEmptyTitle': 'Ulasan Terverifikasi Pelanggan Akan Ditampilkan Di Sini',
    'home.testiEmptyDesc':
      'Kami hanya menampilkan testimoni asli dari wisatawan yang telah menyelesaikan perjalanan. Admin dapat mempublikasikan ulasan resmi pelanggan melalui Dashboard Admin.',
    'home.contactUs': 'Hubungi Kami',
    'home.ctaTitle': 'Siap Merencanakan Perjalanan Alam Anda Berikutnya?',
    'home.ctaDesc':
      'Pilih paket wisata, armada Jeep, sepeda trail, atau aktivitas petualangan, kirim reservasi online, dan unduh bukti booking resmi Anda.',
    'home.consultSchedule': 'Konsultasi Jadwal',

    // Services cards
    'svc.1.title': 'Paket Wisata',
    'svc.1.desc': 'Pilihan paket Bromo, wisata alam, keluarga, rombongan, hingga rute custom sesuai rencana perjalanan.',
    'svc.2.title': 'Sewa Jeep',
    'svc.2.desc': 'Armada Toyota Hardtop 4x4 terawat dengan driver lokal berpengalaman untuk medan kaldera Bromo.',
    'svc.3.title': 'Sewa Sepeda',
    'svc.3.desc': 'Sepeda gunung touring untuk menjelajah udara sejuk perbukitan dan jalur pedesaan pegunungan.',
    'svc.4.title': 'Sewa Sepeda Trail',
    'svc.4.desc': 'Unit motor trail off-road tangguh untuk rute padang savana, pasir vulkanik, dan jalur petualangan.',
    'svc.5.title': 'Hiking & Adventure',
    'svc.5.desc': 'Pendakian jalur hutan pinus, punggung bukit, dan lintasan alam dengan pemandu rute berpengalaman.',
    'svc.6.title': 'Wisata Kuliner',
    'svc.6.desc': 'Menikmati hidangan tradisional hangat khas dataran tinggi dan sentra kuliner pilihan Jawa Timur.',

    // Why choose us
    'why.1.title': 'Pelayanan Profesional',
    'why.1.desc': 'Tim operasional, driver, dan pemandu berpengalaman mengutamakan keselamatan serta ketepatan jadwal.',
    'why.2.title': 'Pilihan Perjalanan Beragam',
    'why.2.desc': 'Satu pintu untuk paket wisata Bromo, sewa Jeep, sepeda, trail, hiking, hingga eksplorasi kuliner.',
    'why.3.title': 'Proses Booking Mudah',
    'why.3.desc': 'Reservasi online terhubung langsung ke sistem dengan kode booking unik, voucher PDF/PNG/JPG, dan konfirmasi WhatsApp.',
    'why.4.title': 'Pengalaman Wisata Berkesan',
    'why.4.desc': 'Rute dirancang untuk menikmati momen terbaik alam tanpa terburu-buru, cocok untuk keluarga maupun komunitas.',
    'why.5.title': 'Bonus Cendera Mata',
    'why.5.desc': 'Dapatkan bonus cendera mata khas perjalanan sesuai ketentuan paket wisata yang Anda pilih.',

    // Booking
    'booking.title': 'Sistem Reservasi Online',
    'booking.subtitle':
      'Pilih layanan, tinjau ringkasan biaya otomatis, dapatkan kode booking unik, dan unduh bukti booking (PDF / PNG / JPG).',
    'booking.tabForm': 'Buat Reservasi',
    'booking.tabCheck': 'Cek Status Booking',
    'booking.formTitle': 'Data Pelanggan & Pilihan Layanan',
    'booking.requiredHint': 'Field bertanda (*) wajib diisi dengan benar.',
    'booking.fullName': 'Nama Lengkap *',
    'booking.whatsapp': 'Nomor WhatsApp *',
    'booking.email': 'Email (Opsional)',
    'booking.serviceType': 'Pilihan Layanan *',
    'booking.productName': 'Nama Paket / Unit Rental *',
    'booking.travelDate': 'Tanggal Perjalanan *',
    'booking.participants': 'Jumlah Peserta *',
    'booking.quantity': 'Kuantitas *',
    'booking.unitCount': 'Jumlah Unit *',
    'booking.specialReq': 'Permintaan Khusus',
    'booking.notes': 'Catatan Pelanggan',
    'booking.summaryKicker': 'Ringkasan Pesanan',
    'booking.summaryTitle': 'Booking Summary',
    'booking.totalEstimate': 'Total Estimasi Biaya',
    'booking.submit': 'Kirim Permintaan Booking',
    'booking.submitting': 'Menyimpan Reservasi...',
    'booking.confirmedKicker': 'Reservasi Tercatat',
    'booking.confirmedTitle': 'Permintaan Booking Berhasil Dikirim',
    'booking.confirmedDesc':
      'Simpan kode booking Anda, lihat pratinjau atau unduh bukti reservasi dalam format PDF / PNG / JPG, lalu lanjutkan konfirmasi via WhatsApp.',
    'booking.previewDownload': 'Preview & Unduh (PDF / PNG / JPG)',
    'booking.downloadPdf': 'Unduh PDF',
    'booking.downloadPng': 'Unduh PNG',
    'booking.downloadJpg': 'Unduh JPG',
    'booking.confirmWa': 'Konfirmasi Booking via WhatsApp',
    'booking.newBooking': 'Buat Reservasi Baru',
    'booking.voucherModalTitle': 'Pratinjau & Unduh Bukti Booking Resmi',
    'booking.voucherModalSubtitle': 'Pilih format PDF, PNG, atau JPG untuk menyimpan e-Voucher reservasi Anda.',

    // Footer
    'footer.explore': 'Jelajahi Layanan',
    'footer.contactOps': 'Kontak & Operasional',
    'footer.info': 'Informasi',
    'footer.rights': 'Seluruh hak cipta dilindungi.',
    'footer.adminPortal': 'Login Admin',

    // Admin Auth
    'admin.backPublic': 'Kembali ke Website Publik',
    'admin.restricted': 'Akses Terbatas Administrator',
    'admin.loginTitle': 'Login Dashboard Admin',
    'admin.loginDesc': 'Masuk dengan ID Admin dan Password untuk melanjutkan verifikasi keamanan MFA & PIN.',
    'admin.idLabel': 'ID Admin (Username)',
    'admin.passLabel': 'Password',
    'admin.continueMfa': 'Lanjut ke Verifikasi MFA & PIN',
    'admin.mfaStepTitle': 'Verifikasi Keamanan MFA & Kode PIN',
    'admin.mfaStepDesc': 'Masukkan MFA Security Password dan Kode PIN 6-digit untuk membuka Dashboard Admin.',
    'admin.mfaLabel': 'MFA Security Password',
    'admin.pinLabel': 'Kode PIN Keamanan',
    'admin.verifyEnter': 'Verifikasi & Masuk Dashboard',
    'admin.changeAccount': 'Ganti Akun',
  },
  en: {
    // Nav
    'nav.home': 'Home',
    'nav.about': 'About Us',
    'nav.packages': 'Tour Packages',
    'nav.rental': 'Rentals',
    'nav.adventure': 'Adventure',
    'nav.culinary': 'Culinary',
    'nav.gallery': 'Gallery',
    'nav.contact': 'Contact',
    'nav.bookNow': 'Book Now',
    'nav.admin': 'Admin',
    'nav.openMenu': 'Open navigation menu',
    'nav.closeMenu': 'Close navigation menu',
    'nav.toggleTheme': 'Toggle dark or light mode',
    'nav.toggleLang': 'Switch Indonesian or English language',

    // Splash
    'splash.loading': 'Preparing your highland adventure experience...',
    'splash.skip': 'Skip Intro',

    // Hero
    'hero.viewPackages': 'Explore Tour Packages',
    'hero.bookNow': 'Book Now',
    'hero.statPackages': 'Tour Catalog',
    'hero.statPackagesVal': 'Active Tour Packages',
    'hero.statFleet': 'Rental Fleet',
    'hero.statFleetVal': 'Units Ready to Go',
    'hero.statRoutes': 'Adventure & Dining',
    'hero.statRoutesVal': 'Curated Routes',
    'hero.statBooking': 'Booking System',
    'hero.statBookingVal': 'Booking Code & Voucher',

    // Home sections
    'home.servicesKicker': 'Core Services',
    'home.servicesTitle': 'Every Nature Travel Experience in One Platform',
    'home.servicesDesc':
      'Choose the travel experience that matches your journey—from Mount Bromo sunrise expeditions to 4x4 Jeep rentals, trail bikes, hiking, and local culinary routes.',
    'home.exploreService': 'Explore service',
    'home.featuredKicker': 'Featured Packages',
    'home.featuredTitle': 'Traveler Favorite Tour Packages',
    'home.viewAllPackages': 'View all packages',
    'home.startingFrom': 'Starting from',
    'home.viewDetail': 'View Details',
    'home.book': 'Book',
    'home.whyKicker': 'Why Choose Us',
    'home.whyTitle': 'Well-Planned Journeys with Professional Service Standards',
    'home.whyDesc':
      'We maintain full transparency across fleet condition, trip inclusions, schedule reliability, and responsive reservation confirmation.',
    'home.galleryKicker': 'Trip Documentation',
    'home.galleryTitle': 'Panorama & Activity Gallery',
    'home.openGallery': 'Open full gallery',
    'home.testiKicker': 'Guest Reviews',
    'home.testiTitle': 'Travel Stories with',
    'home.testiEmptyTitle': 'Verified Guest Reviews Will Appear Here',
    'home.testiEmptyDesc':
      'We only publish genuine testimonials from travelers who have completed their trip. Administrators can publish verified guest reviews from the Admin Dashboard.',
    'home.contactUs': 'Contact Us',
    'home.ctaTitle': 'Ready to Plan Your Next Mountain Adventure?',
    'home.ctaDesc':
      'Pick a tour package, 4x4 Jeep, trail bike, or guided hike, submit your online booking, and download your official booking voucher instantly.',
    'home.consultSchedule': 'Consult Schedule',

    // Services cards
    'svc.1.title': 'Tour Packages',
    'svc.1.desc': 'Mount Bromo sunrise, nature exploration, family private trips, group tours, and tailor-made custom itineraries.',
    'svc.2.title': 'Jeep Rental',
    'svc.2.desc': 'Well-maintained 4x4 Toyota Hardtop fleet with experienced local drivers for the Bromo caldera terrain.',
    'svc.3.title': 'Bicycle Rental',
    'svc.3.desc': 'Touring mountain bikes to enjoy cool highland breezes, scenic hills, and peaceful countryside trails.',
    'svc.4.title': 'Trail Bike Rental',
    'svc.4.desc': 'Rugged off-road trail motorcycles built for savanna paths, volcanic sand seas, and adventure tracks.',
    'svc.5.title': 'Hiking & Adventure',
    'svc.5.desc': 'Pine forest trekking, ridge hikes, and scenic outdoor trails accompanied by certified local route guides.',
    'svc.6.title': 'Culinary Trip',
    'svc.6.desc': 'Savor authentic warm highland dishes, local delicacies, and curated East Java culinary stops.',

    // Why choose us
    'why.1.title': 'Professional Service',
    'why.1.desc': 'Experienced operations crew, local drivers, and route guides prioritizing safety and punctual departures.',
    'why.2.title': 'Diverse Travel Options',
    'why.2.desc': 'One destination for Bromo tours, 4x4 Jeeps, bicycles, trail bikes, hiking, and regional culinary trips.',
    'why.3.title': 'Effortless Online Booking',
    'why.3.desc': 'Direct reservation system with unique booking codes, downloadable PDF/PNG/JPG vouchers, and fast WhatsApp confirmation.',
    'why.4.title': 'Memorable Nature Journeys',
    'why.4.desc': 'Thoughtfully paced itineraries designed for families, friends, and adventure communities.',
    'why.5.title': 'Complimentary Souvenir',
    'why.5.desc': 'Receive a signature travel souvenir included with eligible tour packages.',

    // Booking
    'booking.title': 'Online Reservation System',
    'booking.subtitle':
      'Select your service, review automatic cost estimates, receive a unique booking code, and download your booking voucher (PDF / PNG / JPG).',
    'booking.tabForm': 'New Reservation',
    'booking.tabCheck': 'Track Booking Status',
    'booking.formTitle': 'Guest Information & Service Selection',
    'booking.requiredHint': 'Fields marked with (*) are required.',
    'booking.fullName': 'Full Name *',
    'booking.whatsapp': 'WhatsApp Number *',
    'booking.email': 'Email (Optional)',
    'booking.serviceType': 'Service Category *',
    'booking.productName': 'Package / Rental Unit *',
    'booking.travelDate': 'Travel Date *',
    'booking.participants': 'Participants *',
    'booking.quantity': 'Quantity *',
    'booking.unitCount': 'Number of Units *',
    'booking.specialReq': 'Special Requests',
    'booking.notes': 'Guest Notes',
    'booking.summaryKicker': 'Order Overview',
    'booking.summaryTitle': 'Booking Summary',
    'booking.totalEstimate': 'Estimated Total',
    'booking.submit': 'Submit Booking Request',
    'booking.submitting': 'Saving Reservation...',
    'booking.confirmedKicker': 'Reservation Recorded',
    'booking.confirmedTitle': 'Booking Request Submitted Successfully',
    'booking.confirmedDesc':
      'Save your booking code, preview or download your official booking receipt as PDF / PNG / JPG, and confirm your schedule via WhatsApp.',
    'booking.previewDownload': 'Preview & Download (PDF / PNG / JPG)',
    'booking.downloadPdf': 'Download PDF',
    'booking.downloadPng': 'Download PNG',
    'booking.downloadJpg': 'Download JPG',
    'booking.confirmWa': 'Confirm Booking via WhatsApp',
    'booking.newBooking': 'Create Another Booking',
    'booking.voucherModalTitle': 'Official Booking Voucher Preview & Download',
    'booking.voucherModalSubtitle': 'Choose PDF, PNG, or JPG format to save your booking voucher.',

    // Footer
    'footer.explore': 'Explore Services',
    'footer.contactOps': 'Contact & Hours',
    'footer.info': 'Information',
    'footer.rights': 'All rights reserved.',
    'footer.adminPortal': 'Admin Login',

    // Admin Auth
    'admin.backPublic': 'Back to Public Website',
    'admin.restricted': 'Restricted Administrator Access',
    'admin.loginTitle': 'Admin Dashboard Login',
    'admin.loginDesc': 'Sign in with your Admin ID and Password to proceed to MFA & PIN verification.',
    'admin.idLabel': 'Admin ID (Username)',
    'admin.passLabel': 'Password',
    'admin.continueMfa': 'Continue to MFA & PIN Verification',
    'admin.mfaStepTitle': 'MFA Security & PIN Verification',
    'admin.mfaStepDesc': 'Enter your MFA Security Password and 6-digit Security PIN to unlock the Admin Dashboard.',
    'admin.mfaLabel': 'MFA Security Password',
    'admin.pinLabel': 'Security PIN Code',
    'admin.verifyEnter': 'Verify & Open Dashboard',
    'admin.changeAccount': 'Switch Account',
  },
};

export interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: (key: string) => string;
}

export const I18nContext = createContext<I18nContextValue>({
  locale: 'id',
  setLocale: () => {},
  t: (key) => TRANSLATIONS.id[key] ?? key,
});

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
