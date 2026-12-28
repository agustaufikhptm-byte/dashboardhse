import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Upload,
  X,
  RefreshCw,
  AlertCircle,
  Smartphone,
} from 'lucide-react';
import { PhotoSlotOption } from '../types/hse';
import { compressImageFile } from '../utils/storage';

interface CameraCaptureModalProps {
  open: boolean;
  slot: PhotoSlotOption;
  onClose: () => void;
  onPhotoReady: (dataUrl: string, slot: PhotoSlotOption) => void;
}

export function CameraCaptureModal({
  open,
  slot,
  onClose,
  onPhotoReady,
}: CameraCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mobileCameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [processing, setProcessing] = useState(false);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const startCamera = async (mode: 'environment' | 'user') => {
    stopStream();
    setCameraError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Browser ini tidak mendukung akses kamera langsung. Gunakan tombol Kamera HP atau Pilih dari Galeri di bawah.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: mode },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch {
      setCameraError(
        'Izin kamera tidak aktif atau kamera tidak terdeteksi. Gunakan tombol Kamera HP atau Pilih dari Galeri di bawah.'
      );
    }
  };

  useEffect(() => {
    if (open) {
      startCamera(facingMode);
    } else {
      stopStream();
    }
    return () => {
      stopStream();
    };
  }, [open, facingMode]);

  if (!open) return null;

  const handleCaptureSnapshot = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;

    setProcessing(true);
    try {
      const maxWidth = 960;
      let width = video.videoWidth;
      let height = video.videoHeight;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        stopStream();
        onPhotoReady(dataUrl, slot);
        onClose();
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessing(true);
    setCameraError('');
    try {
      const compressed = await compressImageFile(file, 960, 0.75);
      stopStream();
      onPhotoReady(compressed, slot);
      onClose();
    } catch {
      setCameraError('File gambar tidak dapat diproses. Silakan coba foto lain.');
    } finally {
      setProcessing(false);
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Ambil Foto ${slot}`}
    >
      <div className="w-full max-w-xl bg-white rounded-xl border border-[#DFE5E1] overflow-hidden shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E6ECE9]">
          <div>
            <h3 className="text-base font-semibold text-[#14231D]">
              Upload / Kamera — Foto {slot}
            </h3>
            <p className="text-xs text-[#55665E] mt-0.5">
              {slot === 'Before'
                ? 'Dokumentasikan kondisi awal temuan di lokasi kerja.'
                : 'Dokumentasikan kondisi setelah perbaikan / tindak lanjut selesai.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            aria-label="Tutup kamera"
            className="p-2 rounded-lg text-[#55665E] hover:text-[#14231D] hover:bg-[#F2F5F3] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Camera Viewport */}
        <div className="p-5 space-y-4">
          <div className="relative aspect-[4/3] w-full bg-[#0E1C17] rounded-lg overflow-hidden flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
            />
            {!cameraActive && (
              <div className="px-6 text-center space-y-2 text-white/80">
                <Camera size={34} className="mx-auto text-white/50" />
                <p className="text-xs leading-relaxed max-w-xs mx-auto">
                  {cameraError || 'Mengaktifkan kamera perangkat...'}
                </p>
              </div>
            )}
          </div>

          {cameraError && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs leading-relaxed">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{cameraError}</span>
            </div>
          )}

          {/* Hidden File Inputs */}
          <input
            ref={mobileCameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {cameraActive && (
              <>
                <button
                  type="button"
                  disabled={processing}
                  onClick={handleCaptureSnapshot}
                  className="h-11 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-[#0E7A4B] hover:bg-[#0A5E39] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  <Camera size={16} />
                  <span>Ambil Foto {slot}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))
                  }
                  className="h-11 inline-flex items-center justify-center gap-2 px-4 rounded-lg border border-[#CED7D2] bg-white hover:bg-[#F6F8F7] text-[#14231D] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw size={15} />
                  <span>Ganti Kamera</span>
                </button>
              </>
            )}

            <button
              type="button"
              disabled={processing}
              onClick={() => mobileCameraInputRef.current?.click()}
              className="h-11 inline-flex items-center justify-center gap-2 px-4 rounded-lg border border-[#0E7A4B]/35 bg-[#E7F4EE] hover:bg-[#D5ECE1] text-[#0E5A38] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <Smartphone size={16} />
              <span>Buka Kamera HP</span>
            </button>

            <button
              type="button"
              disabled={processing}
              onClick={() => galleryInputRef.current?.click()}
              className="h-11 inline-flex items-center justify-center gap-2 px-4 rounded-lg border border-[#CED7D2] bg-white hover:bg-[#F6F8F7] text-[#14231D] text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <Upload size={16} />
              <span>Pilih dari Galeri / File</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
