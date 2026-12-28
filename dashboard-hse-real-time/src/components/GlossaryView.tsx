import { HSE_GLOSSARY, PIC_DESCRIPTIONS, PIC_OPTIONS } from '../types/hse';

export function GlossaryView() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#14231D]">
          Istilah - Istilah HSE
        </h1>
        <p className="text-sm text-[#55665E] mt-1">
          Panduan kode, kepanjangan, dan pengertian kategori temuan K3 yang digunakan pada Dashboard HSE Real Time.
        </p>
      </div>

      {/* Main Glossary Table matching exact prompt content */}
      <div className="bg-white border border-[#DFE5E1] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E6ECE9] bg-[#F8FAF9]">
          <h2 className="text-sm font-semibold text-[#14231D]">
            Daftar Kode &amp; Pengertian Temuan HSE
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E6ECE9] bg-white text-xs font-semibold text-[#55665E]">
                <th className="py-3.5 px-5 w-28">Kode</th>
                <th className="py-3.5 px-5 w-60">Kepanjangan</th>
                <th className="py-3.5 px-5">Pengertian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F0] text-sm">
              {HSE_GLOSSARY.map((item) => (
                <tr key={item.kode} className="hover:bg-[#F7FAF8] transition-colors">
                  <td className="py-4 px-5 align-top font-mono font-semibold text-[#0E7A4B] text-[15px]">
                    {item.kode}
                  </td>
                  <td className="py-4 px-5 align-top font-semibold text-[#14231D]">
                    {item.kepanjangan}
                  </td>
                  <td className="py-4 px-5 align-top space-y-1.5">
                    <p className="text-[#14231D] leading-relaxed">{item.pengertian}</p>
                    <p className="text-xs text-[#6B7C74]">
                      Contoh: {item.contohTemuan}
                    </p>
                    <p className="text-xs text-[#55665E]">
                      Kategori laporan: {item.cakupanKategori.join(' · ')}
                    </p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Supporting Reference Tables: PIC & Area */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-[#DFE5E1] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E6ECE9] bg-[#F8FAF9]">
            <h2 className="text-sm font-semibold text-[#14231D]">
              Daftar Unit PIC (Penanggung Jawab)
            </h2>
          </div>
          <div className="divide-y divide-[#EEF2F0]">
            {PIC_OPTIONS.map((pic) => (
              <div key={pic} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4">
                <span className="font-mono text-xs font-semibold text-[#0E7A4B] w-28 shrink-0">
                  {pic}
                </span>
                <span className="text-xs text-[#43544C] leading-relaxed">
                  {PIC_DESCRIPTIONS[pic]}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#DFE5E1] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E6ECE9] bg-[#F8FAF9]">
            <h2 className="text-sm font-semibold text-[#14231D]">
              Cakupan Lokasi &amp; Aturan Penutupan Laporan
            </h2>
          </div>
          <div className="p-5 space-y-4 text-xs text-[#43544C] leading-relaxed">
            <div>
              <p className="font-semibold text-[#14231D] mb-1">WTP (Water Treatment Plant)</p>
              <p>
                Area pengolahan air bersih mencakup bak sedimentasi/clarifier, filtrasi, dosing bahan kimia, ruang pompa distribusi, laboratorium, serta jalur inspeksi proyek.
              </p>
            </div>
            <div className="pt-3 border-t border-[#EEF2F0]">
              <p className="font-semibold text-[#14231D] mb-1">Intake</p>
              <p>
                Area pengambilan air baku, rumah pompa intake, screening, panel kelistrikan utama, serta akses tepi sumber air.
              </p>
            </div>
            <div className="pt-3 border-t border-[#EEF2F0]">
              <p className="font-semibold text-[#14231D] mb-1">
                Tanggal Rencana, Due Date &amp; % Pemenuhan
              </p>
              <p>
                Kolom <strong>Tanggal Rencana</strong> dan <strong>Due Date</strong> dapat diisi kapan saja sesuai kebutuhan penjadwalan tindak lanjut tanpa syarat khusus. Pada file Excel, nilai <strong>% Pemenuhan</strong> dihitung otomatis dari jumlah status <strong>Close</strong> dibagi <strong>Total Temuan</strong>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
