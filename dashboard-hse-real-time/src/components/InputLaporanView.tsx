import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  FileSpreadsheet,
  CheckCircle2,
  Trash2,
  Upload,
  Plus,
  Smartphone,
  Clock,
  Eye,
  AlertCircle,
  FileText,
} from 'lucide-react';
import { K3Logo } from './K3Logo';
import {
  DESKRIPSI_TEMPLATES,
  formatTanggalIndo,
  getTodayISO,
  HSEAccount,
  HSEReport,
  KATEGORI_OPTIONS,
  KategoriOption,
  KETERANGAN_TEMPLATES,
  LOKASI_OPTIONS,
  LokasiOption,
  PHOTO_SLOT_OPTIONS,
  PhotoSlotOption,
  PIC_OPTIONS,
  PicOption,
  STATUS_OPTIONS,
  StatusOption,
} from '../types/hse';
import { compressImageFile, sortReportsByUploadDate } from '../utils/storage';
import { CameraCaptureModal } from './CameraCaptureModal';

interface InputLaporanViewProps {
  reports: HSEReport[];
  currentUser: HSEAccount;
  personnel: string[];
  onAddPersonnel: (name: string) => void;
  onAddReport: (report: HSEReport) => boolean;
  onSelectReport: (report: HSEReport, orderNo: number) => void;
  onDeleteReport: (id: string) => void;
  onExportExcel: () => Promise<void>;
  exporting: boolean;
}

export function InputLaporanView({
  reports,
  currentUser,
  personnel,
  onAddPersonnel,
  onAddReport,
  onSelectReport,
  onDeleteReport,
  onExportExcel,
  exporting,
}: InputLaporanViewProps) {
  const mobileCameraInputRef = useRef<HTMLInputElement | null>(null);
  const fileUploadInputRef = useRef<HTMLInputElement | null>(null);

  const initialName = personnel[0] || currentUser.fullName;

  const [namaUser, setNamaUser] = useState(initialName);
  const [newPersonName, setNewPersonName] = useState('');
  const [showAddPerson, setShowAddPerson] = useState(false);

  const [tanggal, setTanggal] = useState(getTodayISO());
  const [deskripsi, setDeskripsi] = useState('');
  const [kategori, setKategori] = useState<KategoriOption>(KATEGORI_OPTIONS[0]);
  const [lokasi, setLokasi] = useState<LokasiOption>(LOKASI_OPTIONS[0]);
  const [lokasiDeskripsi, setLokasiDeskripsi] = useState('');

  const [selectedPhotoSlot, setSelectedPhotoSlot] = useState<PhotoSlotOption>('Before');
  const [fotoBefore, setFotoBefore] = useState<string | null>(null);
  const [fotoAfter, setFotoAfter] = useState<string | null>(null);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);

  const [status, setStatus] = useState<StatusOption>('Open');
  const [pic, setPic] = useState<PicOption>(PIC_OPTIONS[0]);
  const [tanggalRencana, setTanggalRencana] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [formError, setFormError] = useState('');

  const orderedReports = useMemo(
    () =>
      sortReportsByUploadDate(reports).map((item, idx) => ({
        report: item,
        orderNo: idx + 1,
      })),
    [reports]
  );

  const allPersonnelOptions = useMemo(
    () => Array.from(new Set([...personnel])),
    [personnel]
  );

  const handleStatusChange = (nextStatus: StatusOption) => {
    setStatus(nextStatus);
  };

  const applyPhoto = (dataUrl: string, slot: PhotoSlotOption) => {
    if (slot === 'Before') {
      setFotoBefore(dataUrl);
    } else {
      setFotoAfter(dataUrl);
    }
  };

  const handleDirectFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    try {
      const compressed = await compressImageFile(file, 960, 0.74);
      applyPhoto(compressed, selectedPhotoSlot);
    } catch {
      setFormError('Foto tidak dapat diproses. Silakan coba ambil ulang foto.');
    } finally {
      e.target.value = '';
    }
  };

  const handleAddPerson = () => {
    const cleaned = newPersonName.trim();
    if (!cleaned) return;
    onAddPersonnel(cleaned);
    setNamaUser(cleaned);
    setNewPersonName('');
    setShowAddPerson(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!namaUser.trim()) {
      setFormError('Mohon pilih Nama User.');
      return;
    }
    if (!tanggal) {
      setFormError('Mohon pilih Tanggal temuan.');
      return;
    }
    if (!deskripsi.trim()) {
      setFormError('Mohon isi Deskripsi Temuan terlebih dahulu.');
      return;
    }

    const newReport: HSEReport = {
      id: `hse-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      uploadedAt: new Date().toISOString(),
      namaUser: namaUser.trim(),
      tanggal,
      deskripsi: deskripsi.trim(),
      kategori,
      lokasi,
      lokasiDeskripsi: lokasiDeskripsi.trim(),
      fotoBefore,
      fotoAfter,
      status,
      pic,
      tanggalRencana,
      dueDate,
      keterangan: keterangan.trim(),
    };

    const saved = onAddReport(newReport);
    if (saved) {
      // Reset inputs for next entry while keeping sensible defaults
      setDeskripsi('');
      setLokasiDeskripsi('');
      setFotoBefore(null);
      setFotoAfter(null);
      setStatus('Open');
      setTanggalRencana('');
      setDueDate('');
      setKeterangan('');
      setSelectedPhotoSlot('Before');
    }
  };

  return (
    <div className="space-y-6">
      {/* Full-Color Hero Banner & Excel Download Action */}
      <div className="rounded-2xl bg-gradient-to-r from-[#1E3A8A] via-[#0284C7] to-[#059669] p-5 sm:p-6 text-white shadow-lg shadow-slate-900/10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-white shadow-md flex items-center justify-center shrink-0">
              <K3Logo size={42} />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight leading-tight flex items-center gap-2">
                <span>Input Laporan HSE</span>
                <FileText size={20} className="text-sky-200 hidden sm:inline shrink-0" />
              </h1>
              <p className="text-xs sm:text-sm text-white/85 mt-1">
                Isi formulir drop-down, ambil foto Before/After dari kamera HP, dan unduh rekap Excel otomatis.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={exporting || reports.length === 0}
            onClick={onExportExcel}
            className="h-10 inline-flex items-center gap-2 px-4 rounded-xl bg-white hover:bg-emerald-50 text-[#065F46] text-xs font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-50 shrink-0 whitespace-nowrap"
          >
            <FileSpreadsheet size={16} />
            <span>{exporting ? 'Mengunduh Excel...' : 'Download Laporan (Excel)'}</span>
          </button>
        </div>
      </div>

      {/* Hidden inputs for direct mobile camera & file gallery */}
      <input
        ref={mobileCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleDirectFileInput}
        className="hidden"
      />
      <input
        ref={fileUploadInputRef}
        type="file"
        accept="image/*"
        onChange={handleDirectFileInput}
        className="hidden"
      />

      {/* Structured Dropdown Table Input Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#DFE5E1] rounded-xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#E6ECE9] bg-[#F8FAF9] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#14231D]">
              Formulir Tabel Input Temuan
            </h2>
            <p className="text-xs text-[#6B7C74] mt-0.5">
              Seluruh kategori, lokasi, foto Before/After, status, dan PIC tersedia dalam drop-down.
            </p>
          </div>
          <span className="text-xs font-mono text-[#55665E] tabular-nums">
            No. urut berikutnya: #{orderedReports.length + 1}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E6ECE9] text-[11px] font-semibold text-[#55665E] bg-white">
                <th className="py-2.5 px-5 w-60">Kolom Laporan</th>
                <th className="py-2.5 px-5">Pilihan Drop-down / Input Data</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F0] text-sm">
              {/* Nama User */}
              <tr>
                <td className="py-3.5 px-5 align-top">
                  <p className="text-[13px] font-semibold text-[#14231D]">Nama User</p>
                  <p className="text-[11px] text-[#6B7C74] mt-0.5">
                    Pilih pelapor atau tambah nama baru
                  </p>
                </td>
                <td className="py-3.5 px-5">
                  <div className="flex flex-wrap items-center gap-2 max-w-xl">
                    <select
                      aria-label="Nama User"
                      value={namaUser}
                      onChange={(e) => setNamaUser(e.target.value)}
                      className="flex-1 min-w-[200px] h-10 px-3 text-sm bg-white border border-[#CED7D2] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B]"
                    >
                      {allPersonnelOptions.map((person) => (
                        <option key={person} value={person}>
                          {person}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setShowAddPerson((prev) => !prev)}
                      className="h-10 px-3 rounded-lg border border-[#CED7D2] bg-white hover:bg-[#F6F8F7] text-xs font-medium text-[#14231D] cursor-pointer whitespace-nowrap"
                    >
                      + Tambah Nama
                    </button>
                  </div>
                  {showAddPerson && (
                    <div className="flex items-center gap-2 mt-2 max-w-md">
                      <input
                        type="text"
                        value={newPersonName}
                        onChange={(e) => setNewPersonName(e.target.value)}
                        placeholder="Ketik nama personil baru..."
                        className="flex-1 h-9 px-3 text-xs bg-white border border-[#CED7D2] rounded-lg focus:outline-none focus:border-[#0E7A4B]"
                      />
                      <button
                        type="button"
                        onClick={handleAddPerson}
                        className="h-9 px-3 rounded-lg bg-[#0E7A4B] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Simpan
                      </button>
                    </div>
                  )}
                </td>
              </tr>

              {/* Tanggal */}
              <tr>
                <td className="py-3.5 px-5 align-top">
                  <p className="text-[13px] font-semibold text-[#14231D]">Tanggal</p>
                  <p className="text-[11px] text-[#6B7C74] mt-0.5">
                    Tanggal temuan di lapangan
                  </p>
                </td>
                <td className="py-3.5 px-5">
                  <input
                    type="date"
                    aria-label="Tanggal"
                    value={tanggal}
                    onChange={(e) => setTanggal(e.target.value)}
                    className="w-full max-w-[240px] h-10 px-3 text-sm font-mono tabular-nums bg-white border border-[#CED7D2] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B]"
                  />
                </td>
              </tr>

              {/* Deskripsi Temuan */}
              <tr>
                <td className="py-3.5 px-5 align-top">
                  <p className="text-[13px] font-semibold text-[#14231D]">
                    Deskripsi Temuan
                  </p>
                  <p className="text-[11px] text-[#6B7C74] mt-0.5">
                    Pilih contoh cepat atau ketik detail temuan
                  </p>
                </td>
                <td className="py-3.5 px-5 space-y-2">
                  <select
                    aria-label="Template Deskripsi Temuan"
                    value=""
                    onChange={(e) => {
                      if (e.target.value) setDeskripsi(e.target.value);
                    }}
                    className="w-full max-w-xl h-9 px-3 text-xs bg-[#F8FAF9] border border-[#DFE5E1] rounded-lg text-[#55665E] focus:outline-none focus:border-[#0E7A4B]"
                  >
                    <option value="">-- Pilih template deskripsi cepat (opsional) --</option>
                    {DESKRIPSI_TEMPLATES.map((tpl) => (
                      <option key={tpl} value={tpl}>
                        {tpl}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={3}
                    aria-label="Deskripsi Temuan"
                    value={deskripsi}
                    onChange={(e) => setDeskripsi(e.target.value)}
                    placeholder="Jelaskan kondisi/tindakan temuan secara jelas beserta titik lokasinya..."
                    className="w-full max-w-xl p-3 text-sm bg-white border border-[#CED7D2] rounded-lg text-[#14231D] placeholder:text-[#86978F] focus:outline-none focus:border-[#0E7A4B] resize-y"
                  />
                </td>
              </tr>

              {/* Kategori */}
              <tr>
                <td className="py-3.5 px-5 align-top">
                  <p className="text-[13px] font-semibold text-[#14231D]">Kategori</p>
                  <p className="text-[11px] text-[#6B7C74] mt-0.5">
                    Klasifikasi temuan K3
                  </p>
                </td>
                <td className="py-3.5 px-5">
                  <select
                    aria-label="Kategori"
                    value={kategori}
                    onChange={(e) => setKategori(e.target.value as KategoriOption)}
                    className="w-full max-w-md h-10 px-3 text-sm bg-white border border-[#CED7D2] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B]"
                  >
                    {KATEGORI_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>

              {/* Lokasi */}
              <tr>
                <td className="py-3.5 px-5 align-top">
                  <p className="text-[13px] font-semibold text-[#14231D]">Lokasi</p>
                  <p className="text-[11px] text-[#6B7C74] mt-0.5">
                    Pilih area kerja &amp; keterangan lokasi
                  </p>
                </td>
                <td className="py-3.5 px-5 space-y-2">
                  <select
                    aria-label="Lokasi"
                    value={lokasi}
                    onChange={(e) => setLokasi(e.target.value as LokasiOption)}
                    className="w-full max-w-[240px] h-10 px-3 text-sm bg-white border border-[#CED7D2] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B]"
                  >
                    {LOKASI_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    aria-label="Deskripsi Lokasi"
                    value={lokasiDeskripsi}
                    onChange={(e) => setLokasiDeskripsi(e.target.value)}
                    placeholder="Tambahkan deskripsi lokasi secara manual (mis. Ruang pompa No. 3, area clarifier)..."
                    className="w-full max-w-xl h-10 px-3 text-sm bg-white border border-[#CED7D2] rounded-lg text-[#14231D] placeholder:text-[#86978F] focus:outline-none focus:border-[#0E7A4B]"
                  />
                </td>
              </tr>

              {/* Upload Photo Temuan (Before & After + Camera Icon) */}
              <tr>
                <td className="py-3.5 px-5 align-top">
                  <p className="text-[13px] font-semibold text-[#14231D]">
                    Upload Photo Temuan
                  </p>
                  <p className="text-[11px] text-[#6B7C74] mt-0.5">
                    Pilih Before / After &amp; ambil foto via kamera HP atau file
                  </p>
                </td>
                <td className="py-3.5 px-5 space-y-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      aria-label="Jenis Foto Before atau After"
                      value={selectedPhotoSlot}
                      onChange={(e) =>
                        setSelectedPhotoSlot(e.target.value as PhotoSlotOption)
                      }
                      className="h-10 px-3 text-sm font-medium bg-white border border-[#CED7D2] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B]"
                    >
                      {PHOTO_SLOT_OPTIONS.map((slot) => (
                        <option key={slot} value={slot}>
                          Foto {slot}
                        </option>
                      ))}
                    </select>

                    {/* Camera icon button connected to live camera */}
                    <button
                      type="button"
                      onClick={() => setCameraModalOpen(true)}
                      className="h-10 inline-flex items-center gap-2 px-3.5 rounded-lg bg-[#0E7A4B] hover:bg-[#0A5E39] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Camera size={16} />
                      <span>Kamera ({selectedPhotoSlot})</span>
                    </button>

                    {/* Direct rear camera trigger for mobile smartphones */}
                    <button
                      type="button"
                      onClick={() => mobileCameraInputRef.current?.click()}
                      className="h-10 inline-flex items-center gap-2 px-3.5 rounded-lg border border-[#0E7A4B]/40 bg-[#E7F4EE] hover:bg-[#D5ECE1] text-[#0E5A38] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Smartphone size={15} />
                      <span>Kamera HP</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => fileUploadInputRef.current?.click()}
                      className="h-10 inline-flex items-center gap-2 px-3.5 rounded-lg border border-[#CED7D2] bg-white hover:bg-[#F6F8F7] text-[#14231D] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Upload size={15} />
                      <span>Upload File</span>
                    </button>
                  </div>

                  {/* Preview grid for Before & After */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
                    <div className="border border-[#DFE5E1] rounded-lg p-2.5 bg-[#F8FAF9]">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-[#14231D]">
                          Preview Before
                        </span>
                        {fotoBefore && (
                          <button
                            type="button"
                            onClick={() => setFotoBefore(null)}
                            className="text-[11px] text-[#B91C1C] hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 size={12} /> Hapus
                          </button>
                        )}
                      </div>
                      <div className="aspect-[4/3] rounded bg-white border border-dashed border-[#CED7D2] overflow-hidden flex items-center justify-center">
                        {fotoBefore ? (
                          <img
                            src={fotoBefore}
                            alt="Preview Before"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[11px] text-[#86978F]">
                            Belum ada foto Before
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="border border-[#DFE5E1] rounded-lg p-2.5 bg-[#F8FAF9]">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-[#14231D]">
                          Preview After
                        </span>
                        {fotoAfter && (
                          <button
                            type="button"
                            onClick={() => {
                              setFotoAfter(null);
                            }}
                            className="text-[11px] text-[#B91C1C] hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 size={12} /> Hapus
                          </button>
                        )}
                      </div>
                      <div className="aspect-[4/3] rounded bg-white border border-dashed border-[#CED7D2] overflow-hidden flex items-center justify-center">
                        {fotoAfter ? (
                          <img
                            src={fotoAfter}
                            alt="Preview After"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[11px] text-[#86978F]">
                            Belum ada foto After
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </td>
              </tr>

              {/* Status */}
              <tr>
                <td className="py-3.5 px-5 align-top">
                  <p className="text-[13px] font-semibold text-[#14231D]">Status</p>
                  <p className="text-[11px] text-[#6B7C74] mt-0.5">
                    Kondisi penyelesaian temuan
                  </p>
                </td>
                <td className="py-3.5 px-5">
                  <select
                    aria-label="Status"
                    value={status}
                    onChange={(e) => handleStatusChange(e.target.value as StatusOption)}
                    className="w-full max-w-[240px] h-10 px-3 text-sm bg-white border border-[#CED7D2] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B]"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>

              {/* PIC */}
              <tr>
                <td className="py-3.5 px-5 align-top">
                  <p className="text-[13px] font-semibold text-[#14231D]">PIC</p>
                  <p className="text-[11px] text-[#6B7C74] mt-0.5">
                    Penanggung jawab tindak lanjut
                  </p>
                </td>
                <td className="py-3.5 px-5">
                  <select
                    aria-label="PIC"
                    value={pic}
                    onChange={(e) => setPic(e.target.value as PicOption)}
                    className="w-full max-w-[240px] h-10 px-3 text-sm bg-white border border-[#CED7D2] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B]"
                  >
                    {PIC_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>

              {/* Tanggal Rencana (below PIC) */}
              <tr>
                <td className="py-3.5 px-5 align-top">
                  <p className="text-[13px] font-semibold text-[#14231D]">
                    Tanggal Rencana
                  </p>
                  <p className="text-[11px] text-[#6B7C74] mt-0.5">
                    Rencana jadwal tindak lanjut / perbaikan
                  </p>
                </td>
                <td className="py-3.5 px-5">
                  <input
                    type="date"
                    aria-label="Tanggal Rencana"
                    value={tanggalRencana}
                    onChange={(e) => setTanggalRencana(e.target.value)}
                    className="w-full max-w-[240px] h-10 px-3 text-sm font-mono tabular-nums bg-white border border-[#CED7D2] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B]"
                  />
                </td>
              </tr>

              {/* Due Date (freely editable anytime without conditions) */}
              <tr>
                <td className="py-3.5 px-5 align-top">
                  <p className="text-[13px] font-semibold text-[#14231D]">Due Date</p>
                  <p className="text-[11px] text-[#6B7C74] mt-0.5">
                    Dapat diisi kapan saja tanpa syarat khusus
                  </p>
                </td>
                <td className="py-3.5 px-5">
                  <input
                    type="date"
                    aria-label="Due Date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full max-w-[240px] h-10 px-3 text-sm font-mono tabular-nums bg-white border border-[#CED7D2] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B]"
                  />
                </td>
              </tr>

              {/* Keterangan */}
              <tr>
                <td className="py-3.5 px-5 align-top">
                  <p className="text-[13px] font-semibold text-[#14231D]">Keterangan</p>
                  <p className="text-[11px] text-[#6B7C74] mt-0.5">
                    Catatan tindak lanjut (opsional)
                  </p>
                </td>
                <td className="py-3.5 px-5 space-y-2">
                  <select
                    aria-label="Template Keterangan"
                    value=""
                    onChange={(e) => {
                      if (e.target.value) setKeterangan(e.target.value);
                    }}
                    className="w-full max-w-xl h-9 px-3 text-xs bg-[#F8FAF9] border border-[#DFE5E1] rounded-lg text-[#55665E] focus:outline-none focus:border-[#0E7A4B]"
                  >
                    <option value="">-- Pilih keterangan umum (opsional) --</option>
                    {KETERANGAN_TEMPLATES.map((tpl) => (
                      <option key={tpl} value={tpl}>
                        {tpl}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    aria-label="Keterangan"
                    value={keterangan}
                    onChange={(e) => setKeterangan(e.target.value)}
                    placeholder="Tambahkan catatan keterangan bila diperlukan..."
                    className="w-full max-w-xl h-10 px-3 text-sm bg-white border border-[#CED7D2] rounded-lg text-[#14231D] placeholder:text-[#86978F] focus:outline-none focus:border-[#0E7A4B]"
                  />
                </td>
              </tr>

              {/* Download Laporan Row */}
              <tr>
                <td className="py-3.5 px-5 align-top">
                  <p className="text-[13px] font-semibold text-[#14231D]">
                    Download Laporan
                  </p>
                  <p className="text-[11px] text-[#6B7C74] mt-0.5">
                    Hanya tersedia dalam format Excel (.xlsx)
                  </p>
                </td>
                <td className="py-3.5 px-5">
                  <button
                    type="button"
                    disabled={exporting || reports.length === 0}
                    onClick={onExportExcel}
                    className="h-10 inline-flex items-center gap-2 px-4 rounded-lg border border-[#0E7A4B]/35 bg-[#E7F4EE] hover:bg-[#D5ECE1] text-[#0E5A38] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    <FileSpreadsheet size={16} />
                    <span>
                      Download Excel ({reports.length} data · urut tanggal upload)
                    </span>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Form Error & Submit Bar */}
        <div className="px-5 py-4 bg-[#F8FAF9] border-t border-[#E6ECE9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {formError ? (
            <div className="flex items-center gap-2 text-xs text-[#B91C1C]">
              <AlertCircle size={15} className="shrink-0" />
              <span>{formError}</span>
            </div>
          ) : (
            <p className="text-xs text-[#6B7C74]">
              Data yang disimpan langsung tampil secara real-time di menu Home dan siap diunduh ke Excel.
            </p>
          )}

          <button
            type="submit"
            className="h-11 inline-flex items-center justify-center gap-2 px-6 rounded-lg bg-[#0E7A4B] hover:bg-[#0A5E39] text-white text-sm font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Plus size={17} />
            <span>Simpan Laporan Temuan</span>
          </button>
        </div>
      </form>

      {/* Preview Table of Saved Reports (matching Excel Export Order) */}
      <div className="bg-white border border-[#DFE5E1] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E6ECE9] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#14231D]">
              Pratinjau Tabel Laporan Excel
            </h2>
            <p className="text-xs text-[#6B7C74] mt-0.5">
              Nomor urut mengikuti tanggal upload temuan ({orderedReports.length} laporan tercatat).
            </p>
          </div>
          <button
            type="button"
            disabled={exporting || reports.length === 0}
            onClick={onExportExcel}
            className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-lg border border-[#CED7D2] bg-white hover:bg-[#F2F5F3] text-xs font-medium text-[#14231D] cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <FileSpreadsheet size={14} className="text-[#0E7A4B]" />
            <span>Unduh .xlsx</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1140px] text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAF9] border-b border-[#E6ECE9] text-[11px] font-semibold text-[#55665E]">
                <th className="py-2.5 px-3.5 w-12 text-center">No</th>
                <th className="py-2.5 px-3.5">Nama User</th>
                <th className="py-2.5 px-3.5">Tanggal</th>
                <th className="py-2.5 px-3.5">Deskripsi</th>
                <th className="py-2.5 px-3.5 text-center">Foto (Before / After)</th>
                <th className="py-2.5 px-3.5">Kategori</th>
                <th className="py-2.5 px-3.5">Lokasi</th>
                <th className="py-2.5 px-3.5">Status</th>
                <th className="py-2.5 px-3.5">PIC</th>
                <th className="py-2.5 px-3.5">Tanggal Rencana</th>
                <th className="py-2.5 px-3.5">Due Date</th>
                <th className="py-2.5 px-3.5">Keterangan</th>
                <th className="py-2.5 px-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F0] text-xs">
              {orderedReports.map(({ report, orderNo }) => (
                <tr key={report.id} className="hover:bg-[#F7FAF8] align-middle">
                  <td className="py-3 px-3.5 text-center font-mono tabular-nums text-[#55665E]">
                    {orderNo}
                  </td>
                  <td className="py-3 px-3.5 font-medium text-[#14231D] whitespace-nowrap">
                    {report.namaUser}
                  </td>
                  <td className="py-3 px-3.5 font-mono tabular-nums text-[#55665E] whitespace-nowrap">
                    {formatTanggalIndo(report.tanggal)}
                  </td>
                  <td className="py-3 px-3.5 max-w-[240px]">
                    <p className="line-clamp-2 text-[#14231D]">{report.deskripsi}</p>
                  </td>
                  <td className="py-3 px-3.5 text-center whitespace-nowrap">
                    <span className="text-[11px] text-[#55665E]">
                      {report.fotoBefore ? 'Before ✓' : 'Before —'}
                      {' · '}
                      {report.fotoAfter ? 'After ✓' : 'After —'}
                    </span>
                  </td>
                  <td className="py-3 px-3.5 whitespace-nowrap text-[#14231D]">
                    {report.kategori}
                  </td>
                  <td className="py-3 px-3.5 text-[#14231D] max-w-[180px]">
                    <p className="font-medium whitespace-nowrap">{report.lokasi}</p>
                    {report.lokasiDeskripsi && (
                      <p className="text-[11px] text-[#6B7C74] line-clamp-1">
                        {report.lokasiDeskripsi}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-3.5 whitespace-nowrap">
                    {report.status === 'Close' ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#15803D]">
                        <CheckCircle2 size={13} /> Close
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#B45309]">
                        <Clock size={13} /> Open
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3.5 whitespace-nowrap text-[#14231D]">
                    {report.pic}
                  </td>
                  <td className="py-3 px-3.5 font-mono tabular-nums whitespace-nowrap text-[#55665E]">
                    {report.tanggalRencana ? formatTanggalIndo(report.tanggalRencana) : '-'}
                  </td>
                  <td className="py-3 px-3.5 font-mono tabular-nums whitespace-nowrap text-[#55665E]">
                    {report.dueDate ? formatTanggalIndo(report.dueDate) : '-'}
                  </td>
                  <td className="py-3 px-3.5 max-w-[180px]">
                    <p className="line-clamp-1 text-[#55665E]">
                      {report.keterangan || '-'}
                    </p>
                  </td>
                  <td className="py-3 px-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectReport(report, orderNo)}
                        aria-label={`Lihat atau edit laporan nomor ${orderNo}`}
                        className="p-1.5 rounded border border-[#DFE5E1] text-[#2A3B33] hover:border-[#0E7A4B] hover:text-[#0E7A4B] cursor-pointer"
                      >
                        <Eye size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteReport(report.id)}
                        aria-label={`Hapus laporan nomor ${orderNo}`}
                        className="p-1.5 rounded border border-[#DFE5E1] text-[#B91C1C] hover:bg-red-50 hover:border-red-200 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {orderedReports.length === 0 && (
                <tr>
                  <td
                    colSpan={13}
                    className="py-10 text-center text-xs text-[#6B7C74]"
                  >
                    Belum ada laporan tersimpan. Isi formulir di atas lalu klik Simpan Laporan Temuan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CameraCaptureModal
        open={cameraModalOpen}
        slot={selectedPhotoSlot}
        onClose={() => setCameraModalOpen(false)}
        onPhotoReady={applyPhoto}
      />
    </div>
  );
}
