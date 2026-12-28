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
} from 'lucide-react';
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
      {/* Page Title & Primary Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#14231D]">
            Home — Data Temuan HSE
          </h1>
          <p className="text-sm text-[#55665E] mt-1">
            Ringkasan real-time seluruh laporan yang sudah diunggah di area WTP dan Intake.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={exporting || reports.length === 0}
            onClick={onExportExcel}
            className="h-10 inline-flex items-center gap-2 px-4 rounded-lg border border-[#CED7D2] bg-white hover:bg-[#F2F5F3] text-[#14231D] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <FileSpreadsheet size={16} className="text-[#0E7A4B]" />
            <span>{exporting ? 'Menyiapkan...' : 'Download Excel'}</span>
          </button>

          <button
            type="button"
            onClick={onGoToInput}
            className="h-10 inline-flex items-center gap-2 px-4 rounded-lg bg-[#0E7A4B] hover:bg-[#0A5E39] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus size={16} />
            <span>Input Laporan</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DFE5E1] rounded-xl p-5">
          <p className="text-xs font-medium text-[#55665E]">Total Temuan</p>
          <p className="mt-2 text-3xl font-semibold text-[#14231D] font-mono tabular-nums">
            {metrics.total}
          </p>
          <p className="mt-1.5 text-xs text-[#6B7C74] tabular-nums">
            Urut tanggal upload
          </p>
        </div>

        <div className="bg-white border border-[#DFE5E1] rounded-xl p-5">
          <p className="text-xs font-medium text-[#55665E]">Status Open</p>
          <p className="mt-2 text-3xl font-semibold text-[#B45309] font-mono tabular-nums">
            {metrics.open}
          </p>
          <p className="mt-1.5 text-xs text-[#6B7C74]">
            Perlu tindak lanjut &amp; foto After
          </p>
        </div>

        <div className="bg-white border border-[#DFE5E1] rounded-xl p-5">
          <p className="text-xs font-medium text-[#55665E]">Status Close</p>
          <p className="mt-2 text-3xl font-semibold text-[#15803D] font-mono tabular-nums">
            {metrics.close}
          </p>
          <p className="mt-1.5 text-xs text-[#6B7C74] tabular-nums">
            Penyelesaian {metrics.closeRate}%
          </p>
        </div>

        <div className="bg-white border border-[#DFE5E1] rounded-xl p-5">
          <p className="text-xs font-medium text-[#55665E]">Area Lokasi</p>
          <div className="mt-2 flex items-baseline gap-3 font-mono tabular-nums">
            <span className="text-3xl font-semibold text-[#14231D]">{metrics.wtp}</span>
            <span className="text-xs text-[#6B7C74]">WTP</span>
            <span className="text-[#CED7D2]">/</span>
            <span className="text-3xl font-semibold text-[#14231D]">{metrics.intake}</span>
            <span className="text-xs text-[#6B7C74]">Intake</span>
          </div>
          <p className="mt-1.5 text-xs text-[#6B7C74]">
            Sebaran dua area kerja
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="bg-white border border-[#DFE5E1] rounded-xl p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-[#14231D]">
              Temuan per Kategori
            </h2>
            <p className="text-xs text-[#6B7C74] mt-0.5">
              Perbandingan status Open dan Close di setiap kategori K3.
            </p>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryData}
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
                <Bar dataKey="Open" stackId="a" fill="#FDE047" radius={[0, 0, 0, 0]} maxBarSize={36} />
                <Bar dataKey="Close" stackId="a" fill="#86EFAC" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#DFE5E1] rounded-xl p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-[#14231D]">
              Distribusi Temuan per PIC
            </h2>
            <p className="text-xs text-[#6B7C74] mt-0.5">
              Jumlah temuan yang ditangani oleh masing-masing unit kerja.
            </p>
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
      <div className="bg-white border border-[#DFE5E1] rounded-xl overflow-hidden">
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
            <table className="w-full min-w-[1060px] text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAF9] border-b border-[#E6ECE9] text-[11px] font-semibold text-[#55665E]">
                  <th className="py-3 px-4 w-12 text-center">No</th>
                  <th className="py-3 px-4 w-40">User &amp; Tanggal</th>
                  <th className="py-3 px-4">Deskripsi Temuan</th>
                  <th className="py-3 px-4 w-48">Kategori &amp; Lokasi</th>
                  <th className="py-3 px-4 w-36 text-center">Foto (Before / After)</th>
                  <th className="py-3 px-4 w-24">Status</th>
                  <th className="py-3 px-4 w-24">PIC</th>
                  <th className="py-3 px-4 w-28">Tgl Rencana</th>
                  <th className="py-3 px-4 w-28">Due Date</th>
                  <th className="py-3 px-4 w-24 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F0] text-[13px]">
                {filtered.map(({ report, orderNo }) => (
                  <tr
                    key={report.id}
                    className="hover:bg-[#F7FAF8] transition-colors align-top"
                  >
                    <td className="py-3.5 px-4 text-center font-mono text-xs text-[#6B7C74] tabular-nums">
                      {orderNo}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#14231D] leading-snug">
                        {report.namaUser}
                      </p>
                      <p className="text-xs text-[#6B7C74] font-mono tabular-nums mt-0.5">
                        {formatTanggalIndo(report.tanggal)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-[#14231D] leading-relaxed line-clamp-2 max-w-md">
                        {report.deskripsi}
                      </p>
                      {report.keterangan && (
                        <p className="text-xs text-[#6B7C74] mt-1 line-clamp-1">
                          Ket: {report.keterangan}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-xs font-medium text-[#14231D]">
                        {report.kategori}
                      </p>
                      <p className="text-xs text-[#6B7C74] mt-0.5">
                        Lokasi: {report.lokasi}
                      </p>
                      {report.lokasiDeskripsi && (
                        <p className="text-[11px] text-[#6B7C74] mt-0.5 line-clamp-1">
                          {report.lokasiDeskripsi}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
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
                    <td className="py-3.5 px-4">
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
                    <td className="py-3.5 px-4 text-xs font-medium text-[#14231D]">
                      {report.pic}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-[#55665E]">
                      {report.tanggalRencana ? formatTanggalIndo(report.tanggalRencana) : '-'}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-[#55665E]">
                      {report.dueDate ? formatTanggalIndo(report.dueDate) : '-'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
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
    </div>
  );
}
