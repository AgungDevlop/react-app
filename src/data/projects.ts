export type ProjectDomain = 'Android & Gaming' | 'Web Platform' | 'System & Modding';

export interface ProjectCaseStudy {
  problem: string;
  architecture: string;
  deliverables: string[];
}

export interface ProjectItem {
  id: string;
  name: string;
  subtitle: string;
  domain: string;
  url: string;
  category: ProjectDomain;
  year: string;
  status: 'Aktif' | 'Terpublikasi';
  featured?: boolean;
  summary: string;
  highlights: { label: string; value: string }[];
  stack: string[];
  caseStudy: ProjectCaseStudy;
}

export const DEVELOPER_PROFILE = {
  handle: 'AgungDev',
  fullName: 'Agung Putra',
  publisherName: 'Agung Softworks',
  instagramHandle: '@agungeka_22',
  instagramUrl: 'https://www.instagram.com/agungeka_22',
  tiktokHandle: '@agungjsx',
  tiktokUrl: 'https://www.tiktok.com/@agungjsx',
  email: 'agungofficialdev@gmail.com',
  playStoreUrl: 'https://play.google.com/store/apps/details?id=com.gamereaper.id',
  gameReaperPackage: 'com.gamereaper.id',
  portalUrl: 'https://www.agungwandev.com',
  location: 'Bali, Indonesia',
  timezoneLabel: 'WITA (UTC+8)',
  birthdayLabel: '22 September',
};

export const PROJECTS: ProjectItem[] = [
  {
    id: 'gamereaper',
    name: 'Game Reaper — Game Utility',
    subtitle: 'Android Game Space, GamesHub & Gaming Toolkit',
    domain: 'play.google.com · com.gamereaper.id',
    url: 'https://play.google.com/store/apps/details?id=com.gamereaper.id',
    category: 'Android & Gaming',
    year: '2026',
    status: 'Aktif',
    featured: true,
    summary:
      'Aplikasi Game Space dan utilitas gaming Android dari Agung Softworks di Google Play Store. Mengumpulkan gim dalam GamesHub terstruktur lengkap dengan floating toolkit, pemantauan perangkat, kalibrasi sentuhan, serta dukungan Wireless ADB.',
    highlights: [
      { label: 'Package ID', value: 'com.gamereaper.id' },
      { label: 'Publisher', value: 'Agung Softworks' },
      { label: 'Platform', value: 'Google Play Store' },
    ],
    stack: ['Kotlin', 'Android SDK', 'GamesHub', 'Floating Overlay', 'Wireless ADB'],
    caseStudy: {
      problem:
        'Pemain gim Android membutuhkan satu ruang yang rapi untuk mengelola koleksi gim, memantau kondisi perangkat, dan mengakses utilitas cepat tanpa memasang banyak aplikasi terpisah atau melakukan root.',
      architecture:
        'Merancang launcher GamesHub terpusat dengan panel overlay ringan di atas gim, dilengkapi preset kalibrasi respons sentuhan serta integrasi opsional Wireless ADB.',
      deliverables: [
        'Dashboard GamesHub terpusat untuk merapikan dan meluncurkan seluruh koleksi gim Android',
        'Custom Toolkit & Floating Overlay untuk pintasan cepat dan pemantauan statistik perangkat',
        'Opsi kontrol lanjutan mencakup Wireless ADB dan preset zona sentuhan responsif',
      ],
    },
  },
  {
    id: 'sub-for-unlock',
    name: 'Sub For Unlock',
    subtitle: 'Platform Content Locking untuk Kreator',
    domain: 'subs4unlock.com',
    url: 'https://subs4unlock.com',
    category: 'Web Platform',
    year: '2025',
    status: 'Aktif',
    summary:
      'Layanan web untuk kreator digital yang mengubah tautan file menjadi alur verifikasi aksi sosial (YouTube, Instagram, Discord) secara cepat dan ramah perangkat mobile.',
    highlights: [
      { label: 'Platform', value: 'Web Application' },
      { label: 'Alur Kerja', value: 'Verifikasi Multi-Langkah' },
    ],
    stack: ['JavaScript', 'React', 'Link Routing'],
    caseStudy: {
      problem:
        'Kreator membutuhkan sarana pembagian tautan yang ringan untuk mendorong pertumbuhan kanal sosial tanpa langkah verifikasi yang membingungkan pengunjung.',
      architecture:
        'Merancang pembuat tautan terstruktur dengan validasi langkah berurutan di browser, waktu muat singkat, dan tampilan nyaman pada layar ponsel.',
      deliverables: [
        'Pembuatan tautan terkunci instan untuk berbagai platform sosial',
        'Alur buka kunci bertahap yang meminimalkan drop-off pengguna mobile',
        'Antarmuka web ringan yang siap melayani trafik padat',
      ],
    },
  },
  {
    id: 'viplay',
    name: 'Viplay — Video Hosting',
    subtitle: 'Portal Unggah & Streaming Video Ringan',
    domain: 'viplay.top',
    url: 'https://viplay.top',
    category: 'Web Platform',
    year: '2025',
    status: 'Aktif',
    summary:
      'Platform berbagi dan pemutaran video berbasis web dengan proses unggah ringkas serta pemutar HTML5 responsif untuk pengalaman menonton yang lancar.',
    highlights: [
      { label: 'Pemutar', value: 'HTML5 Video Pipeline' },
      { label: 'Antarmuka', value: 'Mobile & Desktop Ready' },
    ],
    stack: ['HTML5 Video', 'Web Streaming', 'Responsive UI'],
    caseStudy: {
      problem:
        'Sebagian situs video hosting terasa lambat dibuka pada perangkat mobile kelas menengah dan memerlukan langkah panjang sebelum tautan siap dibagikan.',
      architecture:
        'Menyederhanakan alur unggah ke satu halaman dengan pemutar HTML5 ringan agar video cepat dimuat pada beragam kecepatan koneksi.',
      deliverables: [
        'Unggah video cepat sekaligus menghasilkan tautan berbagi instan',
        'Pemutar video responsif yang nyaman di orientasi potret maupun lanskap',
        'Struktur halaman minimal untuk mempercepat pemuatan awal',
      ],
    },
  },
  {
    id: 'neon-magisk',
    name: 'Neon Magisk Modules',
    subtitle: 'Koleksi Modul Optimasi Sistem Android',
    domain: 'neonmagisk.my.id',
    url: 'https://neonmagisk.my.id',
    category: 'System & Modding',
    year: '2024',
    status: 'Aktif',
    summary:
      'Kumpulan modul Magisk terkurasi untuk penyesuaian properti sistem, penjadwalan CPU/GPU, efisiensi daya, dan stabilitas perangkat Android.',
    highlights: [
      { label: 'Lingkungan', value: 'Android / Magisk' },
      { label: 'Fokus', value: 'Scheduler & Thermal Tuning' },
    ],
    stack: ['Magisk', 'Shell Script', 'Android Props'],
    caseStudy: {
      problem:
        'Pengguna Android tingkat lanjut sering kesulitan memilih modul optimasi sistem yang terdokumentasi jelas dan aman dipasang di berbagai versi Android.',
      architecture:
        'Menyusun skrip shell modular sesuai standar struktur Magisk dengan profil terpisah antara performa bermain gim dan efisiensi daya.',
      deliverables: [
        'Paket modul Magisk dengan skrip pemasangan terstruktur',
        'Penyesuaian properti sistem dan profil termal perangkat',
        'Katalog rilis daring di neonmagisk.my.id',
      ],
    },
  },
  {
    id: 'neon-injector',
    name: 'Neon Injector',
    subtitle: 'Utilitas Kustomisasi Resource Gim Android',
    domain: 'neoninjector.my.id',
    url: 'https://neoninjector.my.id',
    category: 'Android & Gaming',
    year: '2024',
    status: 'Aktif',
    summary:
      'Aplikasi utilitas Android dengan pengelolaan aset modular untuk kustomisasi tampilan visual gim secara rapi dan terstruktur.',
    highlights: [
      { label: 'Struktur', value: 'Modular Asset Manager' },
      { label: 'Pemulihan', value: 'Backup Konfigurasi' },
    ],
    stack: ['JavaScript', 'Android Tools', 'Asset Manager'],
    caseStudy: {
      problem:
        'Pengelolaan file aset gim secara manual rawan salah direktori dan menyulitkan pengguna untuk mengembalikan berkas asli.',
      architecture:
        'Membangun indeks paket berbasis kategori dengan fitur cadangan konfigurasi agar perubahan visual mudah diterapkan maupun dikembalikan.',
      deliverables: [
        'Katalog paket resource terindeks per kategori',
        'Distribusi pembaruan aset terpusat melalui portal web',
        'Mekanisme pemulihan berkas bawaan',
      ],
    },
  },
  {
    id: 'visual-tools-skin-pro',
    name: 'Visual Tools Skin Pro',
    subtitle: 'Aplikasi Mobile Kustomisasi Tampilan Gim',
    domain: 'apkpure.com',
    url: 'https://apkpure.com/id/visual-tools-skin-pro/com.visual.toolskin/download',
    category: 'System & Modding',
    year: '2024',
    status: 'Terpublikasi',
    summary:
      'Aplikasi Android terpublikasi (com.visual.toolskin) untuk menelusuri pratinjau dan menerapkan kustomisasi tampilan visual secara praktis di ponsel.',
    highlights: [
      { label: 'ID Paket', value: 'com.visual.toolskin' },
      { label: 'Distribusi', value: 'APKPure Android APK' },
    ],
    stack: ['Android APK', 'Java / Mobile UI', 'Asset Preview'],
    caseStudy: {
      problem:
        'Pengguna ponsel membutuhkan aplikasi berukuran ringan untuk melihat pratinjau visual sebelum menerapkan paket kustomisasi.',
      architecture:
        'Mengoptimalkan pemuatan katalog gambar secara bertahap dengan ukuran paket aplikasi yang tetap ringan di perangkat Android entry-level.',
      deliverables: [
        'Rilis APK publik dengan package ID com.visual.toolskin',
        'Navigasi kategori visual yang ramah sentuhan di layar kecil',
        'Ukuran instalasi ringkas',
      ],
    },
  },
];
