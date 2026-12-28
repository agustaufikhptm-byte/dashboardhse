import { useCallback, useEffect, useMemo, useState } from 'react';
import { Menu, CheckCircle2, AlertCircle, X } from 'lucide-react';
import { HSEAccount, HSEReport, MenuKey } from './types/hse';
import {
  loadAccounts,
  loadPersonnel,
  loadReports,
  loadSession,
  saveAccounts,
  savePersonnel,
  saveReports,
  saveSession,
  subscribeSync,
} from './utils/storage';
import { downloadReportsExcel } from './utils/excelExport';
import { LoginView } from './components/LoginView';
import { Sidebar } from './components/Sidebar';
import { K3Logo } from './components/K3Logo';
import { HomeView } from './components/HomeView';
import { InputLaporanView } from './components/InputLaporanView';
import { GlossaryView } from './components/GlossaryView';
import { ReportDetailModal } from './components/ReportDetailModal';

interface ToastState {
  id: number;
  kind: 'success' | 'error';
  message: string;
}

const MENU_TITLES: Record<MenuKey, string> = {
  home: 'Home',
  input: 'Input Laporan',
  istilah: 'Istilah - Istilah HSE',
};

export default function App() {
  const [accounts, setAccounts] = useState<HSEAccount[]>(() => loadAccounts());
  const [currentUser, setCurrentUser] = useState<HSEAccount | null>(() => loadSession());
  const [reports, setReports] = useState<HSEReport[]>(() => loadReports());
  const [personnel, setPersonnel] = useState<string[]>(() => loadPersonnel());

  const [activeMenu, setActiveMenu] = useState<MenuKey>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>(() =>
    new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
  );

  const [selectedReportInfo, setSelectedReportInfo] = useState<{
    report: HSEReport;
    orderNo: number;
  } | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((kind: 'success' | 'error', message: string) => {
    const id = Date.now();
    setToast({ id, kind, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  }, []);

  // Real-time synchronization across browser tabs
  useEffect(() => {
    const unsubscribe = subscribeSync(() => {
      setReports(loadReports());
      setPersonnel(loadPersonnel());
      setLastUpdated(
        new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      );
    });
    return unsubscribe;
  }, []);

  const openCount = useMemo(
    () => reports.filter((r) => r.status === 'Open').length,
    [reports]
  );

  const handleLogin = (account: HSEAccount) => {
    setCurrentUser(account);
    saveSession(account);
    setActiveMenu('home');
    // Ensure logged-in name is available in personnel dropdown
    if (!personnel.includes(account.fullName)) {
      const next = [account.fullName, ...personnel];
      setPersonnel(next);
      savePersonnel(next);
    }
  };

  const handleRegisterAccount = (newAccount: HSEAccount) => {
    const nextAccounts = [...accounts, newAccount];
    setAccounts(nextAccounts);
    saveAccounts(nextAccounts);
    if (!personnel.includes(newAccount.fullName)) {
      const nextPersonnel = [newAccount.fullName, ...personnel];
      setPersonnel(nextPersonnel);
      savePersonnel(nextPersonnel);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    saveSession(null);
    setMobileMenuOpen(false);
    setSelectedReportInfo(null);
  };

  const handleAddPersonnel = (name: string) => {
    if (personnel.some((p) => p.toLowerCase() === name.toLowerCase())) return;
    const next = [...personnel, name];
    setPersonnel(next);
    savePersonnel(next);
    showToast('success', `Nama "${name}" ditambahkan ke drop-down user.`);
  };

  const handleAddReport = (report: HSEReport): boolean => {
    const next = [...reports, report];
    const res = saveReports(next);
    if (!res.ok) {
      showToast('error', res.error || 'Gagal menyimpan laporan.');
      return false;
    }
    setReports(next);
    setLastUpdated(
      new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    );
    showToast('success', 'Laporan temuan berhasil disimpan dan langsung tampil di Home.');
    return true;
  };

  const handleUpdateReport = (updated: HSEReport) => {
    const next = reports.map((r) => (r.id === updated.id ? updated : r));
    const res = saveReports(next);
    if (!res.ok) {
      showToast('error', res.error || 'Gagal memperbarui laporan.');
      return;
    }
    setReports(next);
    setLastUpdated(
      new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    );
    showToast('success', 'Perubahan laporan HSE berhasil disimpan.');
  };

  const handleDeleteReport = (id: string) => {
    const next = reports.filter((r) => r.id !== id);
    const res = saveReports(next);
    if (!res.ok) {
      showToast('error', res.error || 'Gagal menghapus laporan.');
      return;
    }
    setReports(next);
    setLastUpdated(
      new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    );
    showToast('success', 'Laporan temuan telah dihapus.');
  };

  const handleExportExcel = async () => {
    if (reports.length === 0) {
      showToast('error', 'Belum ada data laporan untuk diunduh.');
      return;
    }
    setExporting(true);
    try {
      await downloadReportsExcel(reports);
      showToast('success', 'File Excel (.xlsx) berhasil diunduh.');
    } catch {
      showToast('error', 'Terjadi kendala saat membuat file Excel.');
    } finally {
      setExporting(false);
    }
  };

  // First Screen: Login Page
  if (!currentUser) {
    return (
      <LoginView
        accounts={accounts}
        onLogin={handleLogin}
        onRegisterAccount={handleRegisterAccount}
      />
    );
  }

  return (
    <div className="min-h-screen w-full flex bg-[#F6F8F7] text-[#14231D]">
      {/* Left Sidebar Navigation */}
      <Sidebar
        activeMenu={activeMenu}
        onSelectMenu={setActiveMenu}
        onLogout={handleLogout}
        currentUser={currentUser}
        openCount={openCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Right Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Top Header Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-[#DFE5E1] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#2A3B33] hover:bg-[#F2F5F3] cursor-pointer"
            >
              <Menu size={20} />
            </button>

            <div className="flex items-center gap-2.5 lg:hidden min-w-0">
              <K3Logo size={30} className="shrink-0" />
              <span className="text-sm font-semibold tracking-tight truncate">
                Dashboard HSE Real Time
              </span>
            </div>

            <div className="hidden lg:flex items-center gap-2.5 text-sm min-w-0">
              <K3Logo size={28} className="shrink-0" />
              <span className="font-semibold text-[#14231D] whitespace-nowrap">
                Dashboard HSE Real Time
              </span>
              <span className="text-[#B8C4BE]" aria-hidden="true">
                /
              </span>
              <span className="text-[#55665E] font-medium truncate">
                {MENU_TITLES[activeMenu]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-[#55665E] shrink-0">
            <span className="hidden sm:inline font-mono tabular-nums whitespace-nowrap">
              Sinkron {lastUpdated}
            </span>
            <span className="hidden md:inline text-[#DFE5E1]" aria-hidden="true">
              |
            </span>
            <span className="hidden md:inline font-medium text-[#14231D] whitespace-nowrap">
              {currentUser.fullName}
            </span>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {activeMenu === 'home' && (
            <HomeView
              reports={reports}
              onGoToInput={() => setActiveMenu('input')}
              onExportExcel={handleExportExcel}
              exporting={exporting}
              onSelectReport={(report, orderNo) =>
                setSelectedReportInfo({ report, orderNo })
              }
            />
          )}

          {activeMenu === 'input' && (
            <InputLaporanView
              reports={reports}
              currentUser={currentUser}
              personnel={personnel}
              onAddPersonnel={handleAddPersonnel}
              onAddReport={handleAddReport}
              onSelectReport={(report, orderNo) =>
                setSelectedReportInfo({ report, orderNo })
              }
              onDeleteReport={handleDeleteReport}
              onExportExcel={handleExportExcel}
              exporting={exporting}
            />
          )}

          {activeMenu === 'istilah' && <GlossaryView />}
        </main>
      </div>

      {/* Report Detail / Update / Close Modal */}
      <ReportDetailModal
        report={selectedReportInfo?.report ?? null}
        orderNumber={selectedReportInfo?.orderNo ?? 0}
        personnel={personnel}
        onClose={() => setSelectedReportInfo(null)}
        onUpdate={handleUpdateReport}
        onDelete={handleDeleteReport}
      />

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 max-w-sm flex items-start gap-2.5 px-4 py-3 rounded-lg border shadow-lg text-xs leading-relaxed ${
            toast.kind === 'success'
              ? 'bg-white border-[#0E7A4B]/35 text-[#14231D]'
              : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
          }`}
        >
          {toast.kind === 'success' ? (
            <CheckCircle2 size={16} className="text-[#0E7A4B] shrink-0 mt-0.5" />
          ) : (
            <AlertCircle size={16} className="text-[#B91C1C] shrink-0 mt-0.5" />
          )}
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
            className="text-[#7A8B83] hover:text-[#14231D] cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
