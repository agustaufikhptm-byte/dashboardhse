import {
  AlertTriangle,
  UserX,
  Sparkles,
  Layers,
  ShieldCheck,
  Wrench,
  Factory,
  FlaskConical,
  Truck,
  Users,
  BookOpen,
  Droplets,
  CalendarClock,
  MapPin,
} from 'lucide-react';
import { HSE_GLOSSARY, PIC_DESCRIPTIONS, PIC_OPTIONS } from '../types/hse';
import { K3Logo } from './K3Logo';

const GLOSSARY_VISUAL: Record<
  string,
  { icon: typeof AlertTriangle; gradient: string; textColor: string }
> = {
  UC: {
    icon: AlertTriangle,
    gradient: 'from-[#DC2626] to-[#F97316]',
    textColor: 'text-[#DC2626]',
  },
  UA: {
    icon: UserX,
    gradient: 'from-[#D97706] to-[#EAB308]',
    textColor: 'text-[#B45309]',
  },
  HK: {
    icon: Sparkles,
    gradient: 'from-[#059669] to-[#10B981]',
    textColor: 'text-[#047857]',
  },
  OTH: {
    icon: Layers,
    gradient: 'from-[#2563EB] to-[#06B6D4]',
    textColor: 'text-[#1D4ED8]',
  },
};

const PIC_VISUAL: Record<string, { icon: typeof ShieldCheck; gradient: string }> = {
  HSE: { icon: ShieldCheck, gradient: 'from-[#059669] to-[#10B981]' },
  MTC: { icon: Wrench, gradient: 'from-[#2563EB] to-[#3B82F6]' },
  Produksi: { icon: Factory, gradient: 'from-[#D97706] to-[#F59E0B]' },
  Laboratorium: { icon: FlaskConical, gradient: 'from-[#7C3AED] to-[#A855F7]' },
  Logistik: { icon: Truck, gradient: 'from-[#0891B2] to-[#06B6D4]' },
  HOSS: { icon: Users, gradient: 'from-[#E11D48] to-[#F43F5E]' },
};

export function GlossaryView() {
  return (
    <div className="space-y-6">
      {/* Full-Color Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#312E81] via-[#0F766E] to-[#059669] p-5 sm:p-6 text-white shadow-lg shadow-slate-900/10">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white shadow-md flex items-center justify-center shrink-0">
            <K3Logo size={42} />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight leading-tight">
              Istilah - Istilah HSE
            </h1>
            <p className="text-xs sm:text-sm text-white/85 mt-1">
              Panduan visual kode temuan K3, unit penanggung jawab (PIC), dan cakupan area WTP &amp; Intake.
            </p>
          </div>
          <div className="hidden sm:flex w-12 h-12 rounded-2xl bg-white/15 border border-white/25 items-center justify-center shrink-0">
            <BookOpen size={24} className="text-white" />
          </div>
        </div>
      </div>

      {/* Glossary Code Cards */}
      <section className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0">
            <ShieldCheck size={19} className="text-indigo-600" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Daftar Kode &amp; Pengertian Temuan HSE
            </h2>
            <p className="text-xs text-slate-500">
              Referensi cepat klasifikasi kondisi, tindakan, kebersihan, dan temuan lainnya.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {HSE_GLOSSARY.map((item) => {
            const visual = GLOSSARY_VISUAL[item.kode] || GLOSSARY_VISUAL.OTH;
            const Icon = visual.icon;
            return (
              <div
                key={item.kode}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow flex items-start gap-4"
              >
                <div
                  className={`w-12 h-12 rounded-xl bg-gradient-to-br ${visual.gradient} flex items-center justify-center shrink-0 shadow-sm`}
                >
                  <Icon size={22} className="text-white" />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <p className={`font-mono text-xs font-bold tracking-wider ${visual.textColor}`}>
                    KODE {item.kode}
                  </p>
                  <h3 className="text-base font-bold text-slate-900">
                    {item.kepanjangan}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                    {item.pengertian}
                  </p>
                  <p className="text-xs text-slate-500 pt-1">
                    Contoh: {item.contohTemuan}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Kategori laporan: {item.cakupanKategori.join(' · ')}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* PIC Unit Color Cards */}
      <section className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
            <Users size={19} className="text-emerald-600" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Daftar Unit PIC (Penanggung Jawab)
            </h2>
            <p className="text-xs text-slate-500">
              Pembagian tugas tindak lanjut sesuai fungsi kerja masing-masing unit.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PIC_OPTIONS.map((pic) => {
            const visual = PIC_VISUAL[pic] || PIC_VISUAL.HSE;
            const Icon = visual.icon;
            return (
              <div
                key={pic}
                className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs hover:shadow-md transition-shadow"
              >
                <div className="flex items-center gap-3 mb-2.5">
                  <div
                    className={`w-9 h-9 rounded-xl bg-gradient-to-br ${visual.gradient} flex items-center justify-center shrink-0`}
                  >
                    <Icon size={18} className="text-white" />
                  </div>
                  <h3 className="font-mono text-sm font-bold text-slate-900">
                    {pic}
                  </h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {PIC_DESCRIPTIONS[pic]}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Coverage & % Pemenuhan */}
      <section className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
            <MapPin size={19} className="text-amber-600" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Cakupan Lokasi &amp; Aturan Penutupan Laporan
            </h2>
            <p className="text-xs text-slate-500">
              Wilayah kerja operasional dan rumus perhitungan % Pemenuhan K3.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-[#0E7490] to-[#2563EB] shadow-md">
            <div className="flex items-center gap-2.5 mb-2">
              <Droplets size={20} className="text-sky-200 shrink-0" />
              <h3 className="text-base font-bold">WTP (Water Treatment Plant)</h3>
            </div>
            <p className="text-xs sm:text-[13px] text-white/90 leading-relaxed">
              Area pengolahan air bersih mencakup bak sedimentasi/clarifier, filtrasi, dosing bahan kimia, ruang pompa distribusi, laboratorium, serta jalur inspeksi proyek.
            </p>
          </div>

          <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-[#065F46] to-[#0D9488] shadow-md">
            <div className="flex items-center gap-2.5 mb-2">
              <CalendarClock size={20} className="text-emerald-200 shrink-0" />
              <h3 className="text-base font-bold">Intake &amp; % Pemenuhan</h3>
            </div>
            <p className="text-xs sm:text-[13px] text-white/90 leading-relaxed">
              Area pengambilan air baku, rumah pompa intake, screening, serta panel kelistrikan. Kolom <strong>Tanggal Rencana</strong> dan <strong>Due Date</strong> bebas diisi kapan saja, dan pada Excel nilai <strong>% Pemenuhan</strong> dihitung otomatis dari status <strong>Close ÷ Total Temuan</strong>.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
