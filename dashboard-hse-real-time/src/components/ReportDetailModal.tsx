import React, { useEffect, useState } from 'react';
import {
  X,
  Camera,
  Trash2,
  Save,
  AlertTriangle,
} from 'lucide-react';
import {
  formatTanggalIndo,
  HSEReport,
  KATEGORI_OPTIONS,
  KategoriOption,
  LOKASI_OPTIONS,
  LokasiOption,
  PhotoSlotOption,
  PIC_OPTIONS,
  PicOption,
  STATUS_OPTIONS,
  StatusOption,
} from '../types/hse';
import { CameraCaptureModal } from './CameraCaptureModal';

interface ReportDetailModalProps {
  report: HSEReport | null;
  orderNumber: number;
  personnel: string[];
  onClose: () => void;
  onUpdate: (updated: HSEReport) => void;
  onDelete: (id: string) => void;
}

export function ReportDetailModal({
  report,
  orderNumber,
  personnel,
  onClose,
  onUpdate,
  onDelete,
}: ReportDetailModalProps) {
  const [draft, setDraft] = useState<HSEReport | null>(report);
  const [cameraSlot, setCameraSlot] = useState<PhotoSlotOption | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setDraft(report);
    setConfirmDelete(false);
  }, [report]);

  if (!report || !draft) return null;

  const handleStatusChange = (nextStatus: StatusOption) => {
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            status: nextStatus,
          }
        : prev
    );
  };

  const handlePhotoReady = (dataUrl: string, slot: PhotoSlotOption) => {
    setDraft((prev) => {
      if (!prev) return prev;
      if (slot === 'Before') {
        return { ...prev, fotoBefore: dataUrl };
      }
      return {
        ...prev,
        fotoAfter: dataUrl,
      };
    });
  };

  const handleRemoveAfter = () => {
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            fotoAfter: null,
          }
        : prev
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.deskripsi.trim()) return;
    onUpdate({
      ...draft,
      lokasiDeskripsi: draft.lokasiDeskripsi?.trim() ?? '',
    });
    onClose();
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[1px]"
        role="dialog"
        aria-modal="true"
        aria-label="Detail & Perbarui Laporan HSE"
      >
        <div className="w-full max-w-3xl max-h-[92vh] bg-white rounded-xl border border-[#DFE5E1] shadow-xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6ECE9] shrink-0">
            <div>
              <h3 className="text-base font-semibold text-[#14231D]">
                Detail &amp; Perbarui Temuan #{String(orderNumber).padStart(2, '0')}
              </h3>
              <p className="text-xs text-[#55665E] mt-0.5 tabular-nums">
                Diupload {formatTanggalIndo(draft.tanggal)} · {draft.lokasi}
                {draft.lokasiDeskripsi ? ` (${draft.lokasiDeskripsi})` : ''} · PIC {draft.pic}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup detail"
              className="p-2 rounded-lg text-[#55665E] hover:text-[#14231D] hover:bg-[#F2F5F3] cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Body */}
          <form onSubmit={handleSave} className="overflow-y-auto flex-1 p-6 space-y-6">
            {/* Before & After Photos */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Before */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#14231D]">
                    Foto Before
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCameraSlot('Before')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#0E7A4B] hover:text-[#0A5E39] cursor-pointer"
                    >
                      <Camera size={14} />
                      <span>{draft.fotoBefore ? 'Ganti' : 'Kamera / Upload'}</span>
                    </button>
                    {draft.fotoBefore && (
                      <button
                        type="button"
                        onClick={() => setDraft({ ...draft, fotoBefore: null })}
                        aria-label="Hapus foto Before"
                        className="p-1 text-[#B91C1C] hover:bg-red-50 rounded cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
                <div className="aspect-[4/3] rounded-lg border border-[#DFE5E1] bg-[#F6F8F7] overflow-hidden flex items-center justify-center">
                  {draft.fotoBefore ? (
                    <img
                      src={draft.fotoBefore}
                      alt="Foto Before temuan HSE"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setCameraSlot('Before')}
                      className="flex flex-col items-center gap-2 text-[#6B7C74] hover:text-[#0E7A4B] transition-colors cursor-pointer px-4"
                    >
                      <Camera size={24} />
                      <span className="text-xs">Belum ada foto Before</span>
                    </button>
                  )}
                </div>
              </div>

              {/* After */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#14231D]">
                    Foto After
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCameraSlot('After')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#0E7A4B] hover:text-[#0A5E39] cursor-pointer"
                    >
                      <Camera size={14} />
                      <span>{draft.fotoAfter ? 'Ganti' : 'Kamera / Upload'}</span>
                    </button>
                    {draft.fotoAfter && (
                      <button
                        type="button"
                        onClick={handleRemoveAfter}
                        aria-label="Hapus foto After"
                        className="p-1 text-[#B91C1C] hover:bg-red-50 rounded cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
                <div className="aspect-[4/3] rounded-lg border border-[#DFE5E1] bg-[#F6F8F7] overflow-hidden flex items-center justify-center">
                  {draft.fotoAfter ? (
                    <img
                      src={draft.fotoAfter}
                      alt="Foto After perbaikan HSE"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setCameraSlot('After')}
                      className="flex flex-col items-center gap-2 text-[#6B7C74] hover:text-[#0E7A4B] transition-colors cursor-pointer px-4"
                    >
                      <Camera size={24} />
                      <span className="text-xs">Belum ada foto After</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Editable Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E6ECE9]">
              <div>
                <label className="block text-xs font-medium text-[#2A3B33] mb-1.5">
                  Nama User
                </label>
                <select
                  value={draft.namaUser}
                  onChange={(e) => setDraft({ ...draft, namaUser: e.target.value })}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#CED7D2] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B]"
                >
                  {Array.from(new Set([...personnel, draft.namaUser])).map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2A3B33] mb-1.5">
                  Tanggal
                </label>
                <input
                  type="date"
                  value={draft.tanggal}
                  onChange={(e) => setDraft({ ...draft, tanggal: e.target.value })}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-[#CED7D2] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2A3B33] mb-1.5">
                  Kategori
                </label>
                <select
                  value={draft.kategori}
                  onChange={(e) =>
                    setDraft({ ...draft, kategori: e.target.value as KategoriOption })
                  }
                  className="w-full h-10 px-3 text-sm bg-white border border-[#CED7D2] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B]"
                >
                  {KATEGORI_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2A3B33] mb-1.5">
                  Lokasi
                </label>
                <select
                  value={draft.lokasi}
                  onChange={(e) =>
                    setDraft({ ...draft, lokasi: e.target.value as LokasiOption })
                  }
                  className="w-full h-10 px-3 text-sm bg-white border border-[#CED7D2] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B]"
                >
                  {LOKASI_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={draft.lokasiDeskripsi || ''}
                  onChange={(e) =>
                    setDraft({ ...draft, lokasiDeskripsi: e.target.value })
                  }
                  placeholder="Deskripsi lokasi manual (opsional)..."
                  className="w-full h-9 mt-2 px-3 text-xs bg-white border border-[#CED7D2] rounded-lg text-[#14231D] placeholder:text-[#86978F] focus:outline-none focus:border-[#0E7A4B]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2A3B33] mb-1.5">
                  Status
                </label>
                <select
                  value={draft.status}
                  onChange={(e) => handleStatusChange(e.target.value as StatusOption)}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#CED7D2] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B]"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2A3B33] mb-1.5">
                  PIC
                </label>
                <select
                  value={draft.pic}
                  onChange={(e) =>
                    setDraft({ ...draft, pic: e.target.value as PicOption })
                  }
                  className="w-full h-10 px-3 text-sm bg-white border border-[#CED7D2] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B]"
                >
                  {PIC_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2A3B33] mb-1.5">
                  Tanggal Rencana
                </label>
                <input
                  type="date"
                  value={draft.tanggalRencana || ''}
                  onChange={(e) =>
                    setDraft({ ...draft, tanggalRencana: e.target.value })
                  }
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-[#CED7D2] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#2A3B33] mb-1.5">
                  Due Date
                </label>
                <input
                  type="date"
                  value={draft.dueDate || ''}
                  onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-[#CED7D2] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#2A3B33] mb-1.5">
                  Deskripsi Temuan
                </label>
                <textarea
                  rows={3}
                  value={draft.deskripsi}
                  onChange={(e) => setDraft({ ...draft, deskripsi: e.target.value })}
                  className="w-full p-3 text-sm bg-white border border-[#CED7D2] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B] resize-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#2A3B33] mb-1.5">
                  Keterangan
                </label>
                <input
                  type="text"
                  value={draft.keterangan}
                  onChange={(e) => setDraft({ ...draft, keterangan: e.target.value })}
                  placeholder="Catatan tambahan tindak lanjut..."
                  className="w-full h-10 px-3 text-sm bg-white border border-[#CED7D2] rounded-lg text-[#14231D] placeholder:text-[#86978F] focus:outline-none focus:border-[#0E7A4B]"
                />
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E6ECE9]">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#B91C1C] hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 size={15} />
                  <span>Hapus Laporan</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 text-xs text-[#B91C1C]">
                  <AlertTriangle size={14} />
                  <span>Yakin hapus?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(draft.id);
                      onClose();
                    }}
                    className="px-2.5 py-1 rounded bg-[#B91C1C] text-white font-medium cursor-pointer"
                  >
                    Ya, Hapus
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2 py-1 text-[#55665E] hover:text-[#14231D] cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 px-4 rounded-lg border border-[#CED7D2] text-xs font-medium text-[#14231D] hover:bg-[#F6F8F7] cursor-pointer whitespace-nowrap"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="h-10 inline-flex items-center gap-2 px-5 rounded-lg bg-[#0E7A4B] hover:bg-[#0A5E39] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Save size={15} />
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <CameraCaptureModal
        open={cameraSlot !== null}
        slot={cameraSlot || 'After'}
        onClose={() => setCameraSlot(null)}
        onPhotoReady={handlePhotoReady}
      />
    </>
  );
}
