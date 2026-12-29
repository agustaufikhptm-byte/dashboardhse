export const KATEGORI_OPTIONS = [
  'Unsafe Condition (IPA)',
  'Unsafe Action (IPA)',
  'Unsafe Condition (Proyek)',
  'Unsafe Action (Proyek)',
  'Housekeeping (HK)',
  'Others (OTH)',
] as const;

export type KategoriOption = (typeof KATEGORI_OPTIONS)[number];

export const LOKASI_OPTIONS = ['WTP', 'Intake'] as const;
export type LokasiOption = (typeof LOKASI_OPTIONS)[number];

export const STATUS_OPTIONS = ['Open', 'Close'] as const;
export type StatusOption = (typeof STATUS_OPTIONS)[number];

export const PIC_OPTIONS = [
  'HSE',
  'MTC',
  'Produksi',
  'Laboratorium',
  'Logistik',
  'HOSS',
] as const;
export type PicOption = (typeof PIC_OPTIONS)[number];

export const PHOTO_SLOT_OPTIONS = ['Before', 'After'] as const;
export type PhotoSlotOption = (typeof PHOTO_SLOT_OPTIONS)[number];

export const DEFAULT_PERSONNEL: string[] = [
  'Indra Hisashi',
  'Mulyono',
  'Abdul Hofar',
  'Meita Utari',
  'Abdul Chalik',
  'Arman Yusup',
  'Muhammad Yusuf Bachtiar',
  'Agus Taufik Hidayat',
];

export const DESKRIPSI_TEMPLATES: string[] = [
  'Rembesan air pada sambungan flange pipa sehingga lantai licin.',
  'Kabel ekstensi / selang tidak tergulung rapi dan menghalangi jalur inspeksi.',
  'Pekerja tidak menggunakan APD lengkap (helm / sepatu safety) saat bekerja.',
  'Pagar pengaman / handrail tangga korosi dan perlu penguatan.',
  'Tumpahan bahan kimia ringan di area dosing tanpa tanda peringatan.',
  'Peralatan kerja diletakkan sembarangan setelah aktivitas pemeliharaan.',
  'Penerangan lampu area panel pompa redup / padam.',
  'Label identifikasi jalur pipa atau wadah bahan kimia mulai pudar.',
];

export const KETERANGAN_TEMPLATES: string[] = [
  'Menunggu jadwal perbaikan tim terkait.',
  'Area telah diberi rambu peringatan sementara.',
  'Sudah diperbaiki dan diverifikasi bersama supervisor.',
  'Dalam proses pengadaan material pengganti.',
  'Telah dilakukan briefing K3 kepada pekerja terkait.',
  'Perlu pemantauan lanjutan pada inspeksi shift berikutnya.',
];

export interface HSEReport {
  id: string;
  uploadedAt: string; // ISO string for chronological upload ordering
  namaUser: string;
  tanggal: string; // YYYY-MM-DD
  deskripsi: string;
  kategori: KategoriOption;
  lokasi: LokasiOption;
  lokasiDeskripsi?: string; // Manual detail location note below WTP/Intake dropdown
  fotoBefore: string | null; // Data URL or asset URL
  fotoAfter: string | null; // Data URL or asset URL
  status: StatusOption;
  pic: PicOption;
  tanggalRencana?: string; // YYYY-MM-DD, planned completion date
  dueDate: string; // YYYY-MM-DD, freely editable anytime
  keterangan: string;
}

export interface HSEAccount {
  username: string;
  password: string;
  fullName: string;
  role: string;
}

export type MenuKey = 'home' | 'input' | 'istilah';

export interface GlossaryItem {
  kode: 'UC' | 'UA' | 'HK' | 'OTH';
  kepanjangan: string;
  pengertian: string;
  cakupanKategori: string[];
  contohTemuan: string;
}

export const HSE_GLOSSARY: GlossaryItem[] = [
  {
    kode: 'UC',
    kepanjangan: 'Unsafe Condition',
    pengertian:
      'Kondisi tidak aman pada lingkungan, fasilitas, atau peralatan kerja.',
    cakupanKategori: ['Unsafe Condition (IPA)', 'Unsafe Condition (Proyek)'],
    contohTemuan: 'Kebocoran pipa, lantai licin, handrail rusak, atau kabel terbuka.',
  },
  {
    kode: 'UA',
    kepanjangan: 'Unsafe Action',
    pengertian: 'Tindakan atau perilaku pekerja yang tidak aman.',
    cakupanKategori: ['Unsafe Action (IPA)', 'Unsafe Action (Proyek)'],
    contohTemuan: 'Tidak memakai APD lengkap, bekerja di ketinggian tanpa harness, atau melanggar SOP.',
  },
  {
    kode: 'HK',
    kepanjangan: 'Housekeeping',
    pengertian: 'Kondisi kebersihan, kerapian, dan keteraturan area kerja.',
    cakupanKategori: ['Housekeeping (HK)'],
    contohTemuan: 'Selang tidak tergulung, sisa material proyek berserakan, atau sampah menumpuk.',
  },
  {
    kode: 'OTH',
    kepanjangan: 'Others (Other Findings)',
    pengertian: 'Temuan lainnya yang tidak termasuk kategori UC, UA, atau HK.',
    cakupanKategori: ['Others (OTH)'],
    contohTemuan: 'Pembaruan rambu jalur evakuasi, kebutuhan kotak P3K, atau observasi positif K3.',
  },
];

export const PIC_DESCRIPTIONS: Record<PicOption, string> = {
  HSE: 'Health, Safety, and Environment — pengawasan keselamatan kerja dan lingkungan.',
  MTC: 'Maintenance — pemeliharaan mekanikal, elektrikal, perpipaan, dan fasilitas.',
  Produksi: 'Operasional pengolahan air bersih, dosing, filtrasi, dan pompa distribusi.',
  Laboratorium: 'Pengujian kualitas air, pengelolaan reagen, dan alat ukur laboratorium.',
  Logistik: 'Penyimpanan material, bahan kimia, suku cadang, dan arus barang gudang.',
  HOSS: 'Human Operation Service Support — fungsi pendukung dalam departemen SDM atau HR yang memastikan operasional harian terkait karyawan berjalan lancar, efisien, dan sesuai kebijakan perusahaan.',
};

export function getShortKategoriCode(kategori: KategoriOption): 'UC' | 'UA' | 'HK' | 'OTH' {
  if (kategori.startsWith('Unsafe Condition')) return 'UC';
  if (kategori.startsWith('Unsafe Action')) return 'UA';
  if (kategori.startsWith('Housekeeping')) return 'HK';
  return 'OTH';
}

export function formatTanggalIndo(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day)) return dateStr;
  const bulan = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
  ];
  return `${String(day).padStart(2, '0')} ${bulan[month] ?? ''} ${year}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
