import {
  Home,
  FilePlus2,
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
  { key: 'input', label: 'Input Laporan', icon: FilePlus2 },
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

  const content = (
    <aside className="flex flex-col h-full w-[264px] bg-[#0E1C17] text-white select-none">
      {/* Brand Header with K3 Logo on left */}
      <div className="flex items-center justify-between gap-3 px-5 h-[76px] border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <K3Logo size={38} className="shrink-0" />
          <div className="min-w-0">
            <p className="text-[14px] font-semibold tracking-tight leading-snug text-white truncate">
              Dashboard HSE Real Time
            </p>
            <p className="text-[11px] text-white/60 truncate">
              WTP &amp; Intake
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu"
          className="lg:hidden p-1.5 rounded-md text-white/70 hover:text-white hover:bg-white/10"
        >
          <X size={18} />
        </button>
      </div>

      {/* Main Navigation Menu */}
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Menu Utama">
        <p className="px-3 pb-2 text-[11px] font-medium text-white/45 tracking-wide">
          Menu Utama
        </p>

        {MENU_ITEMS.map(({ key, label, icon: Icon }) => {
          const isActive = activeMenu === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleSelect(key)}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-[13.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#0E7A4B] text-white'
                  : 'text-white/75 hover:text-white hover:bg-white/8'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon size={18} className="shrink-0" />
                <span className="truncate">{label}</span>
              </span>
              {key === 'home' && openCount > 0 && (
                <span
                  className={`font-mono text-[11px] tabular-nums shrink-0 ${
                    isActive ? 'text-white/90' : 'text-amber-300'
                  }`}
                >
                  {openCount} Open
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom User Summary & Logout Menu */}
      <div className="p-3 border-t border-white/10 space-y-2 shrink-0">
        <div className="px-3 py-2.5 rounded-lg bg-white/5">
          <p className="text-[13px] font-medium text-white truncate">
            {currentUser.fullName}
          </p>
          <p className="text-[11px] text-white/60 truncate">
            {currentUser.role} · @{currentUser.username}
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13.5px] font-medium text-white/75 hover:text-white hover:bg-[#991B1B]/80 transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut size={18} className="shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <div className="hidden lg:block sticky top-0 h-screen shrink-0">
        {content}
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
