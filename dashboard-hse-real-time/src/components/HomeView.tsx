import { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  FileSpreadsheet,
  Plus,
  Search,
  Eye,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  RotateCcw,
  ClipboardList,
  Droplets,
  BarChart3,
  PieChart,
  ShieldCheck,
  ChevronRight,
  ChevronDown,
  Camera,
  PencilLine,
} from 'lucide-react';
import { K3Logo } from './K3Logo';
import {
  formatTanggalIndo,
  HSEReport,
  KATEGORI_OPTIONS,
  LOKASI_OPTIONS,
  PIC_OPTIONS,
  StatusOption,
} from '../types/hse';
import { sortReportsByUploadDate } from '../utils/storage';

interface HomeViewProps {
  reports: HSEReport[];
  onGoToInput: () => void;
  onExportExcel: () => Promise<void>;
  exporting: boolean;
  onSelectReport: (report: HSEReport, orderNo: number) => void;
}

export function HomeView({
  reports,
  onGoToInput,
  onExportExcel,
  exporting,
  onSelectReport,
}: HomeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | StatusOption>('Semua');
  const [lokasiFilter, setLokasiFilter] = useState<string>('Semua');
  const [picFilter, setPicFilter] = useState<string>('Semua');
  const [kategoriFilter, setKategoriFilter] = useState<string>('Semua');
  const [updatePanelOpen, setUpdatePanelOpen] = useState(false);
  const [selectedUpdateId, setSelectedUpdateId] = useState<string>('');

  const orderedReports = useMemo(
    () =>
      sortReportsByUploadDate(reports).map((item, idx) => ({
        report: item,
        orderNo: idx + 1,
      })),
    [reports]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orderedReports.filter(({ report }) => {
      if (statusFilter !== 'Semua' && report.status !== statusFilter) return false;
      if (lokasiFilter !== 'Semua' && report.lokasi !== lokasiFilter) return false;
      if (picFilter !== 'Semua' && report.pic !== picFilter) return false;
      if (kategoriFilter !== 'Semua' && report.kategori !== kategoriFilter) return false;
      if (q) {
        const hay = `${report.namaUser} ${report.deskripsi} ${report.kategori} ${report.lokasi} ${report.lokasiDeskripsi || ''} ${report.pic} ${report.keterangan}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orderedReports, searchQuery, statusFilter, lokasiFilter, picFilter, kategoriFilter]);

  const metrics = useMemo(() => {
    const total = reports.length;
    const open = reports.filter((r) => r.status === 'Open').length;
    const close = reports.filter((r) => r.status === 'Close').length;
    const wtp = reports.filter((r) => r.lokasi === 'WTP').length;
    const intake = reports.filter((r) => r.lokasi === 'Intake').length;
    const closeRate = total > 0 ? Math.round((close / total) * 100) : 0;
    return { total, open, close, wtp, intake, closeRate };
  }, [reports]);

  const categoryData = useMemo(() => {
    const shortLabels: Record<string, string> = {
      'Unsafe Condition (IPA)': 'UC (IPA)',
      'Unsafe Action (IPA)': 'UA (IPA)',
      'Unsafe Condition (Proyek)': 'UC (Proyek)',
      'Unsafe Action (Proyek)': 'UA (Proyek)',
      'Housekeeping (HK)': 'HK',
      'Others (OTH)': 'OTH',
    };
    return KATEGORI_OPTIONS.map((kat) => ({
      name: shortLabels[kat] || kat,
      fullName: kat,
      Open: reports.filter((r) => r.kategori === kat && r.status === 'Open').length,
      Close: reports.filter((r) => r.kategori === kat && r.status === 'Close').length,
    }));
  }, [reports]);

  const picData = useMemo(() => {
    return PIC_OPTIONS.map((pic) => ({
      name: pic,
      Open: reports.filter((r) => r.pic === pic && r.status === 'Open').length,
      Close: reports.filter((r) => r.pic === pic && r.status === 'Close').length,
    }));
  }, [reports]);

  const hasActiveFilters =
    searchQuery !== '' ||
    statusFilter !== 'Semua' ||
    lokasiFilter !== 'Semua' ||
    picFilter !== 'Semua' ||
    kategoriFilter !== 'Semua';

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('Semua');
    setLokasiFilter('Semua');
    setPicFilter('Semua');
    setKategoriFilter('Semua');
  };

  return (
    <div className="space-y-6">
      {/* Full-Color Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#065F46] via-[#0E7490] to-[#1D4ED8] p-5 sm:p-6 text-white shadow-lg shadow-slate-900/10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-white shadow-md flex items-center justify-center shrink-0">
              <K3Logo size={42} />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight leading-tight flex items-center gap-2">
                <span>Home — Data Temuan HSE</span>
                <ShieldCheck size={20} className="text-emerald-200 shrink-0" />
              </h1>
              <p className="text-xs sm:text-sm text-white/85 mt-1">
                Ringkasan real-time seluruh laporan yang sudah diunggah di area WTP dan Intake.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={exporting || reports.length === 0}
              onClick={onExportExcel}
              className="h-10 inline-flex items-center gap-2 px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap appearance-none"
            >
              <FileSpreadsheet size={16} className="text-emerald-200 shrink-0" />
              <span>{exporting ? 'Menyiapkan...' : 'Download Excel'}</span>
            </button>

            <button
              type="button"
              onClick={onGoToInput}
              className="h-10 inline-flex items-center gap-2 px-4 rounded-xl bg-white hover:bg-emerald-50 text-[#065F46] text-xs font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap appearance-none"
            >
              <Plus size={16} className="shrink-0" />
              <span>Input Laporan</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4-Column Color-Coded KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-600">Total Temuan</p>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#3B82F6] flex items-center justify-center shrink-0">
              <ClipboardList size={18} className="text-white" />
            </div>
          </div>
          <p className="mt-2 text-3xl font-bold text-[#1E3A8A] font-mono tabular-nums">
            {metrics.total}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            Urut tanggal upload
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-600">Status Open</p>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#D97706] to-[#F59E0B] flex items-center justify-center shrink-0">
              <Clock size={18} className="text-white" />
            </div>
          </div>
          <p className="mt-2 text-3xl font-bold text-[#B45309] font-mono tabular-nums">
            {metrics.open}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Perlu tindak lanjut &amp; foto After
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-600">Status Close</p>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#059669] to-[#10B981] flex items-center justify-center shrink-0">
              <CheckCircle2 size={18} className="text-white" />
            </div>
          </div>
          <p className="mt-2 text-3xl font-bold text-[#047857] font-mono tabular-nums">
            {metrics.close}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Penyelesaian {metrics.closeRate}%
          </p>
          <div className="mt-2 h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#10B981] to-[#059669] rounded-full transition-all"
              style={{ width: `${metrics.closeRate}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-600">Area Lokasi</p>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#4F46E5] to-[#7C3AED] flex items-center justify-center shrink-0">
              <Droplets size={18} className="text-white" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2.5 font-mono tabular-nums">
            <span className="text-3xl font-bold text-[#3730A3]">{metrics.wtp}</span>
            <span className="text-xs text-slate-500">WTP</span>
            <span className="text-slate-300">/</span>
            <span className="text-3xl font-bold text-[#3730A3]">{metrics.intake}</span>
            <span className="text-xs text-slate-500">Intake</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Sebaran dua area kerja
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
              <BarChart3 size={18} className="text-[#2563EB]" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Temuan per Kategori
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Perbandingan status Open dan Close di setiap kategori K3.
              </p>
            </div>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryData}
                margin={{ top: 4, right: 12, left: -18, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid #E2E8F0',
                    fontSize: 12,
                    boxShadow: '0 6px 16px rgba(15,23,42,0.08)',
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
                  iconType="square"
                />
                <Bar dataKey="Open" stackId="a" fill="#FDE047" radius={[0, 0, 0, 0]} maxBarSize={36} />
                <Bar dataKey="Close" stackId="a" fill="#86EFAC" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
              <PieChart size={18} className="text-[#059669]" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Distribusi Temuan per PIC
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Jumlah temuan yang ditangani oleh masing-masing unit kerja.
              </p>
            </div>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={picData}
                margin={{ top: 4, right: 12, left: -18, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6ECE9" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#55665E' }}
                  axisLine={{ stroke: '#DFE5E1' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#55665E' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #DFE5E1',
                    fontSize: 12,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
                  iconType="square"
                />
                <Bar dataKey="Open" stackId="b" fill="#FDE047" radius={[0, 0, 0, 0]} maxBarSize={42} />
                <Bar dataKey="Close" stackId="b" fill="#86EFAC" radius={[4, 4, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Uploaded Data Table Section */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        {/* Table Title Header */}
        <div className="px-4 sm:px-5 pt-4 sm:pt-5 pb-3 border-b border-slate-100 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
            <ClipboardList size={19} className="text-[#4F46E5]" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
              Daftar Data Laporan Temuan Yang Sudah diupload
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Gunakan pencarian atau filter untuk menemukan temuan dengan cepat
            </p>
          </div>
        </div>

        {/* Toolbar & Filters */}
        <div className="p-4 sm:p-5 border-b border-[#E6ECE9] space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Segmented Status Filter */}
            <div className="flex items-center gap-1 p-1 bg-[#F2F5F3] rounded-lg w-fit">
              {(['Semua', 'Open', 'Close'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    statusFilter === status
                      ? 'bg-white text-[#14231D] shadow-xs'
                      : 'text-[#55665E] hover:text-[#14231D]'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative w-full lg:w-72">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7A8B83]"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari temuan, user, keterangan..."
                className="w-full h-9 pl-9 pr-3 text-xs bg-[#F8FAF9] border border-[#DFE5E1] rounded-lg text-[#14231D] placeholder:text-[#7A8B83] focus:outline-none focus:bg-white focus:border-[#0E7A4B]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter Kategori"
              value={kategoriFilter}
              onChange={(e) => setKategoriFilter(e.target.value)}
              className="h-9 px-3 text-xs bg-white border border-[#DFE5E1] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B]"
            >
              <option value="Semua">Semua Kategori</option>
              {KATEGORI_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter Lokasi"
              value={lokasiFilter}
              onChange={(e) => setLokasiFilter(e.target.value)}
              className="h-9 px-3 text-xs bg-white border border-[#DFE5E1] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B]"
            >
              <option value="Semua">Semua Lokasi</option>
              {LOKASI_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter PIC"
              value={picFilter}
              onChange={(e) => setPicFilter(e.target.value)}
              className="h-9 px-3 text-xs bg-white border border-[#DFE5E1] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B]"
            >
              <option value="Semua">Semua PIC</option>
              {PIC_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-medium text-[#55665E] hover:text-[#14231D] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw size={13} />
                <span>Reset filter</span>
              </button>
            )}

            <span className="ml-auto text-xs text-[#6B7C74] tabular-nums">
              Menampilkan {filtered.length} dari {reports.length} data
            </span>
          </div>
        </div>

        {/* Table Content */}
        {reports.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-3">
            <p className="text-sm font-medium text-[#14231D]">
              Belum ada data laporan HSE yang diunggah
            </p>
            <p className="text-xs text-[#6B7C74] max-w-sm mx-auto">
              Mulai catat temuan lapangan lengkap dengan foto Before/After melalui menu Input Laporan.
            </p>
            <button
              type="button"
              onClick={onGoToInput}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0E7A4B] hover:bg-[#0A5E39] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus size={15} />
              <span>Input Laporan Pertama</span>
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-2">
            <p className="text-sm font-medium text-[#14231D]">
              Tidak ada temuan yang cocok dengan filter
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-[#0E7A4B] hover:underline cursor-pointer"
            >
              Tampilkan semua laporan
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-max min-w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAF9] border-b border-[#E6ECE9] text-[11px] font-semibold text-[#55665E] whitespace-nowrap">
                  <th className="py-3 px-4 w-12 text-center">No</th>
                  <th className="py-3 px-4 min-w-[180px]">User &amp; Tanggal</th>
                  <th className="py-3 px-4 min-w-[320px]">Deskripsi Temuan</th>
                  <th className="py-3 px-4 min-w-[260px]">Kategori &amp; Lokasi</th>
                  <th className="py-3 px-4 w-36 text-center">Foto (Before / After)</th>
                  <th className="py-3 px-4 min-w-[96px]">Status</th>
                  <th className="py-3 px-4 min-w-[110px]">PIC</th>
                  <th className="py-3 px-4 min-w-[125px]">Tgl Rencana</th>
                  <th className="py-3 px-4 min-w-[125px]">Due Date</th>
                  <th className="py-3 px-4 w-24 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F0] text-[13px]">
                {filtered.map(({ report, orderNo }) => (
                  <tr
                    key={report.id}
                    className="hover:bg-[#F7FAF8] transition-colors align-middle"
                  >
                    <td className="py-3.5 px-4 text-center font-mono text-xs text-[#6B7C74] tabular-nums whitespace-nowrap">
                      {orderNo}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-medium text-[#14231D] leading-snug">
                        {report.namaUser}
                      </p>
                      <p className="text-xs text-[#6B7C74] font-mono tabular-nums mt-0.5">
                        {formatTanggalIndo(report.tanggal)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 min-w-[320px] max-w-[480px]">
                      <p className="text-[#14231D] leading-relaxed">
                        {report.deskripsi}
                      </p>
                      {report.keterangan && (
                        <p className="text-xs text-[#6B7C74] mt-1 whitespace-nowrap">
                          Ket: {report.keterangan}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap min-w-[260px]">
                      <p className="text-xs font-medium text-[#14231D]">
                        {report.kategori}
                      </p>
                      <p className="text-xs text-[#6B7C74] mt-0.5">
                        Lokasi: {report.lokasi}
                        {report.lokasiDeskripsi ? ` (${report.lokasiDeskripsi})` : ''}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        {report.fotoBefore ? (
                          <button
                            type="button"
                            onClick={() => onSelectReport(report, orderNo)}
                            title="Lihat foto Before"
                            className="w-11 h-9 rounded border border-[#DFE5E1] overflow-hidden bg-[#F2F5F3] shrink-0 cursor-pointer"
                          >
                            <img
                              src={report.fotoBefore}
                              alt="Before"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ) : (
                          <span
                            title="Belum ada foto Before"
                            className="w-11 h-9 rounded border border-dashed border-[#CED7D2] flex items-center justify-center text-[#94A39B] shrink-0"
                          >
                            <ImageIcon size={13} />
                          </span>
                        )}
                        {report.fotoAfter ? (
                          <button
                            type="button"
                            onClick={() => onSelectReport(report, orderNo)}
                            title="Lihat foto After"
                            className="w-11 h-9 rounded border border-[#0E7A4B]/40 overflow-hidden bg-[#F2F5F3] shrink-0 cursor-pointer"
                          >
                            <img
                              src={report.fotoAfter}
                              alt="After"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ) : (
                          <span
                            title="Belum ada foto After"
                            className="w-11 h-9 rounded border border-dashed border-[#CED7D2] flex items-center justify-center text-[#94A39B] shrink-0"
                          >
                            <ImageIcon size={13} />
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-[#7A8B83] text-center mt-1">
                        B · A
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {report.status === 'Close' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                          <CheckCircle2 size={14} />
                          <span>Close</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309]">
                          <Clock size={14} />
                          <span>Open</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#14231D] whitespace-nowrap">
                      {report.pic}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-[#55665E] whitespace-nowrap">
                      {report.tanggalRencana ? formatTanggalIndo(report.tanggalRencana) : '-'}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-[#55665E] whitespace-nowrap">
                      {report.dueDate ? formatTanggalIndo(report.dueDate) : '-'}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectReport(report, orderNo)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#DFE5E1] bg-white hover:border-[#0E7A4B] hover:text-[#0E7A4B] text-xs font-medium text-[#2A3B33] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Eye size={13} />
                        <span>Detail</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bottom Section: Update Laporan Temuan */}
      {orderedReports.length > 0 && (() => {
        const activeList = filtered.length > 0 ? filtered : orderedReports;
        const selectedEntry =
          activeList.find(({ report }) => report.id === selectedUpdateId) || activeList[0];

        return (
          <div className="space-y-3">
            <div className="flex items-center gap-3 px-1">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                <PencilLine size={19} className="text-[#1D4ED8]" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-slate-900 leading-snug">
                  Update Laporan Temuan
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih laporan untuk melihat foto, mengubah status, memperbarui PIC, atau menghapus temuan
                </p>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden border border-sky-200 shadow-md shadow-blue-900/10 bg-white">
              <button
                type="button"
                onClick={() => setUpdatePanelOpen((prev) => !prev)}
                className="w-full px-4 sm:px-5 py-3.5 bg-gradient-to-r from-[#0E7490] via-[#0284C7] to-[#2563EB] hover:from-[#0C657D] hover:to-[#1D4ED8] text-white flex items-center justify-between gap-3 text-left transition-all cursor-pointer appearance-none"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {updatePanelOpen ? (
                    <ChevronDown size={18} className="shrink-0 text-white" />
                  ) : (
                    <ChevronRight size={18} className="shrink-0 text-white" />
                  )}
                  <Camera size={18} className="shrink-0 text-sky-100" />
                  <span className="text-sm font-bold tracking-tight truncate">
                    Lihat Foto / Ubah Status / Hapus Laporan
                  </span>
                </span>
                <span className="text-[11px] font-semibold bg-white/20 border border-white/30 px-2.5 py-1 rounded-lg whitespace-nowrap shrink-0">
                  {activeList.length} Laporan
                </span>
              </button>

              {updatePanelOpen && (
                <div className="p-4 sm:p-5 space-y-4">
                  <div>
                    <label
                      htmlFor="home-update-select"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Pilih laporan
                    </label>
                    <select
                      id="home-update-select"
                      value={selectedEntry.report.id}
                      onChange={(e) => setSelectedUpdateId(e.target.value)}
                      className="w-full h-10 px-3 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#2563EB]"
                    >
                      {activeList.map(({ report, orderNo }) => (
                        <option key={report.id} value={report.id}>
                          #{orderNo} — {report.namaUser} ({report.kategori}) [{report.status}]
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-xs font-semibold text-slate-600 mb-2">Foto Before</p>
                      {selectedEntry.report.fotoBefore ? (
                        <img
                          src={selectedEntry.report.fotoBefore}
                          alt="Foto Before"
                          referrerPolicy="no-referrer"
                          className="w-full h-44 object-cover rounded-lg border border-slate-200"
                        />
                      ) : (
                        <div className="w-full h-44 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-xs text-slate-500">
                          Belum ada foto Before.
                        </div>
                      )}
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-xs font-semibold text-slate-600 mb-2">Foto After</p>
                      {selectedEntry.report.fotoAfter ? (
                        <img
                          src={selectedEntry.report.fotoAfter}
                          alt="Foto After"
                          referrerPolicy="no-referrer"
                          className="w-full h-44 object-cover rounded-lg border border-emerald-200"
                        />
                      ) : (
                        <div className="w-full h-44 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-xs text-slate-500">
                          Belum ada foto After.
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <div className="text-xs text-slate-600">
                      Status:{' '}
                      <span className="font-bold text-slate-900">{selectedEntry.report.status}</span>
                      {' · '}PIC:{' '}
                      <span className="font-bold text-slate-900">{selectedEntry.report.pic}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectReport(selectedEntry.report, selectedEntry.orderNo)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] hover:from-[#1D4ED8] hover:to-[#1E40AF] text-white text-xs font-semibold shadow-sm cursor-pointer appearance-none"
                    >
                      <PencilLine size={15} className="shrink-0" />
                      <span>Kelola / Ubah Status / Hapus</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
