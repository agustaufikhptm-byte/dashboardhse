import { DEFAULT_PERSONNEL, HSEAccount, HSEReport } from '../types/hse';

const STORAGE_KEYS = {
  REPORTS: 'hse_realtime_reports_v1',
  SESSION: 'hse_realtime_session_v1',
  ACCOUNTS: 'hse_realtime_accounts_v2',
  PERSONNEL: 'hse_realtime_personnel_v2',
} as const;

const SYNC_CHANNEL_NAME = 'hse_realtime_sync_channel';
const LEGACY_USERNAMES = new Set(['admin', 'inspector', 'intake']);

export const DEFAULT_ACCOUNTS: HSEAccount[] = [
  {
    username: 'indra',
    password: 'Indra#HSE26',
    fullName: 'Indra Hisashi',
    role: 'PIC HSE',
  },
  {
    username: 'mulyono',
    password: 'Mulyono#PRD26',
    fullName: 'Mulyono',
    role: 'PIC Produksi',
  },
  {
    username: 'hofar',
    password: 'Hofar#MTC26',
    fullName: 'Abdul Hofar',
    role: 'PIC MTC',
  },
  {
    username: 'meita',
    password: 'Meita#LAB26',
    fullName: 'Meita Utari',
    role: 'PIC Laboratorium',
  },
  {
    username: 'chalik',
    password: 'Chalik#LOG26',
    fullName: 'Abdul Chalik',
    role: 'PIC Logistik',
  },
];

export const INITIAL_REPORTS: HSEReport[] = [
  {
    id: 'hse-seed-001',
    uploadedAt: '2026-12-20T08:15:00.000Z',
    namaUser: 'Indra Hisashi',
    tanggal: '2026-12-20',
    deskripsi:
      'Rembesan air pada sambungan flange valve biru di jalur inspeksi WTP sehingga menimbulkan genangan dan lantai licin.',
    kategori: 'Unsafe Condition (IPA)',
    lokasi: 'WTP',
    lokasiDeskripsi: 'Jalur inspeksi valve biru dekat bak clarifier',
    fotoBefore: '/src/assets/images/finding_valve_before_1798439172975.jpg',
    fotoAfter: '/src/assets/images/finding_valve_after_1798439171069.jpg',
    status: 'Close',
    pic: 'MTC',
    tanggalRencana: '2026-12-21',
    dueDate: '2026-12-22',
    keterangan: 'Gasket flange sudah diganti, area telah dikeringkan dan diberi marka kuning.',
  },
  {
    id: 'hse-seed-002',
    uploadedAt: '2026-12-22T09:40:00.000Z',
    namaUser: 'Mulyono',
    tanggal: '2026-12-22',
    deskripsi:
      'Selang air dan peralatan kerja diletakkan tidak tergulung rapi di dekat pondasi pompa No. 3 area Intake sehingga berisiko tersandung.',
    kategori: 'Housekeeping (HK)',
    lokasi: 'Intake',
    lokasiDeskripsi: 'Rumah pompa No. 3',
    fotoBefore: '/src/assets/images/finding_intake_hk_1798439172834.jpg',
    fotoAfter: null,
    status: 'Open',
    pic: 'Produksi',
    tanggalRencana: '2026-12-28',
    dueDate: '2026-12-30',
    keterangan: 'Menunggu penataan ulang selang ke rak penyimpanan dan pembersihan lantai pompa.',
  },
  {
    id: 'hse-seed-003',
    uploadedAt: '2026-12-24T13:20:00.000Z',
    namaUser: 'Abdul Hofar',
    tanggal: '2026-12-24',
    deskripsi:
      'Kontraktor proyek melakukan pekerjaan pengecatan pagar clarifier tanpa memasang safety line pembatas area kerja.',
    kategori: 'Unsafe Action (Proyek)',
    lokasi: 'WTP',
    lokasiDeskripsi: 'Pagar atas unit clarifier',
    fotoBefore: null,
    fotoAfter: null,
    status: 'Open',
    pic: 'HSE',
    tanggalRencana: '2026-12-27',
    dueDate: '2026-12-29',
    keterangan: 'Teguran lisan telah diberikan saat inspeksi lapangan, verifikasi ulang dijadwalkan.',
  },
  {
    id: 'hse-seed-004',
    uploadedAt: '2026-12-26T10:05:00.000Z',
    namaUser: 'Meita Utari',
    tanggal: '2026-12-26',
    deskripsi:
      'Label identifikasi botol reagen dan MSDS di ruang penyimpanan bahan kimia laboratorium perlu pembaruan agar terbaca jelas.',
    kategori: 'Others (OTH)',
    lokasi: 'WTP',
    lokasiDeskripsi: 'Ruang penyimpanan reagen laboratorium',
    fotoBefore: null,
    fotoAfter: null,
    status: 'Open',
    pic: 'Laboratorium',
    tanggalRencana: '2026-12-30',
    dueDate: '2027-01-03',
    keterangan: 'Format label baru sedang dicetak oleh tim Laboratorium dan Logistik.',
  },
];

function safeParseJSON<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function sortReportsByUploadDate(reports: HSEReport[]): HSEReport[] {
  return [...reports].sort((a, b) => {
    const timeA = new Date(a.uploadedAt || a.tanggal).getTime();
    const timeB = new Date(b.uploadedAt || b.tanggal).getTime();
    return timeA - timeB;
  });
}

export function loadReports(): HSEReport[] {
  const raw = localStorage.getItem(STORAGE_KEYS.REPORTS);
  if (raw === null) {
    localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(INITIAL_REPORTS));
    return INITIAL_REPORTS;
  }
  return safeParseJSON<HSEReport[]>(raw, []);
}

export function saveReports(reports: HSEReport[]): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(reports));
    broadcastSync('reports_updated');
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        'Penyimpanan browser penuh. Coba hapus laporan lama atau gunakan foto dengan ukuran lebih kecil.',
    };
  }
}

export function loadAccounts(): HSEAccount[] {
  const raw = localStorage.getItem(STORAGE_KEYS.ACCOUNTS);
  if (raw === null) {
    localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(DEFAULT_ACCOUNTS));
    return DEFAULT_ACCOUNTS;
  }
  return safeParseJSON<HSEAccount[]>(raw, DEFAULT_ACCOUNTS);
}

export function saveAccounts(accounts: HSEAccount[]): void {
  localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(accounts));
}

export function loadSession(): HSEAccount | null {
  const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
  const parsed = safeParseJSON<HSEAccount | null>(raw, null);
  if (parsed && LEGACY_USERNAMES.has(parsed.username.toLowerCase())) {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
    return null;
  }
  return parsed;
}

export function saveSession(account: HSEAccount | null): void {
  if (account) {
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(account));
  } else {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
  }
}

export function loadPersonnel(): string[] {
  const raw = localStorage.getItem(STORAGE_KEYS.PERSONNEL);
  if (raw === null) {
    localStorage.setItem(STORAGE_KEYS.PERSONNEL, JSON.stringify(DEFAULT_PERSONNEL));
    return DEFAULT_PERSONNEL;
  }
  return safeParseJSON<string[]>(raw, DEFAULT_PERSONNEL);
}

export function savePersonnel(names: string[]): void {
  localStorage.setItem(STORAGE_KEYS.PERSONNEL, JSON.stringify(names));
  broadcastSync('personnel_updated');
}

export function broadcastSync(type: string): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.postMessage({ type, timestamp: Date.now() });
      channel.close();
    }
  } catch {
    // Ignore BroadcastChannel unavailability
  }
}

export function subscribeSync(onSync: () => void): () => void {
  let channel: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.onmessage = () => onSync();
    }
  } catch {
    channel = null;
  }

  const handleStorage = (e: StorageEvent) => {
    if (
      e.key === STORAGE_KEYS.REPORTS ||
      e.key === STORAGE_KEYS.PERSONNEL
    ) {
      onSync();
    }
  };

  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener('storage', handleStorage);
    channel?.close();
  };
}

/**
 * Compresses an uploaded/captured image into a lightweight JPEG data URL
 * so photos fit reliably in browser storage and embed cleanly into Excel.
 */
export function compressImageFile(
  file: Blob,
  maxWidth = 960,
  quality = 0.72
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Gagal membaca gambar.'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Gagal memproses file foto.'));
    reader.readAsDataURL(file);
  });
}

export function compressDataUrl(
  dataUrl: string,
  maxWidth = 480,
  quality = 0.75
): Promise<{ base64: string; extension: 'jpeg'; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      const output = canvas.toDataURL('image/jpeg', quality);
      resolve({
        base64: output,
        extension: 'jpeg',
        width,
        height,
      });
    };
    img.onerror = () => reject(new Error('Gagal memuat gambar untuk Excel.'));
    img.src = dataUrl;
  });
}
