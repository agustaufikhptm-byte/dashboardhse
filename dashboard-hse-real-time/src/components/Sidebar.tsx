import {
  Home,
  FileText,
  BookOpen,
  LogOut,
  X,
} from 'lucide-react';
import { HSEAccount, MenuKey } from '../types/hse';
import { K3Logo } from './K3Logo';

interface SidebarProps {
  activeMenu: MenuKey;
  onSelectMenu: (menu: MenuKey) => void;
  onLogout: () => void;
  currentUser: HSEAccount;
  openCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const MENU_ITEMS: { key: MenuKey; label: string; icon: typeof Home }[] = [
  { key: 'home', label: 'Home', icon: Home },
  { key: 'input', label: 'Input Laporan', icon: FileText },
  { key: 'istilah', label: 'Istilah - Istilah HSE', icon: BookOpen },
];

export function Sidebar({
  activeMenu,
  onSelectMenu,
  onLogout,
  currentUser,
  openCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (key: MenuKey) => {
    onSelectMenu(key);
    onCloseMobile();
  };

  const initials =
    currentUser.fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('') || 'U';

  const content = (
    <aside className="flex flex-col h-full w-[268px] bg-gradient-to-b from-[#071A15] via-[#0D2B22] to-[#113830] text-white select-none border-r border-white/10">
      {/* Brand Header with K3 Logo on left */}
      <div className="flex items-center justify-between gap-3 px-5 h-[78px] border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-1 bg-white rounded-xl shadow-md shrink-0">
            <K3Logo size={34} />
          </div>
          <div className="min-w-0">
            <p className="text-[14px] font-bold tracking-tight leading-snug text-white truncate">
              Dashboard HSE Real Time
            </p>
            <p className="text-[11px] text-emerald-200/80 truncate">
              WTP &amp; Intake
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu"
          className="lg:hidden p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10"
        >
          <X size={18} />
        </button>
      </div>

      {/* Main Navigation Menu */}
      <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto" aria-label="Menu Utama">
        <p className="px-3 pb-2 text-[11px] font-semibold text-white/45 tracking-wider uppercase">
          Menu Utama
        </p>

        {MENU_ITEMS.map(({ key, label, icon: Icon }) => {
          const isActive = activeMenu === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleSelect(key)}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-gradient-to-r from-[#059669] to-[#0EA5A4] text-white shadow-lg shadow-emerald-950/40'
                  : 'text-white hover:bg-emerald-500/15'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon size={18} className="shrink-0 text-white" />
                <span className="truncate">{label}</span>
              </span>
              {key === 'home' && openCount > 0 && (
                <span
                  className={`font-mono text-[11px] tabular-nums shrink-0 ${
                    isActive ? 'text-emerald-50' : 'text-amber-300'
                  }`}
                >
                  {openCount} Open
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom User Summary & Black Logout Button */}
      <div className="p-3.5 border-t border-white/10 space-y-2.5 shrink-0">
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/8 border border-white/10">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#2563EB] to-[#0EA5A4] flex items-center justify-center text-xs font-bold text-white shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-bold text-white truncate">
              {currentUser.fullName}
            </p>
            <p className="text-[11px] text-white/70 truncate">
              {currentUser.role} · @{currentUser.username}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#09090B] hover:bg-[#DC2626] border border-zinc-700 hover:border-red-500 text-[13.5px] font-semibold text-white transition-all duration-150 cursor-pointer whitespace-nowrap shadow-sm"
        >
          <LogOut size={17} className="shrink-0 text-white" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block sticky top-0 h-screen shrink-0">
        {content}
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
