import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  AlertCircle,
  User,
  Camera,
  BarChart3,
  FileSpreadsheet,
  ShieldCheck,
  Briefcase,
} from 'lucide-react';
import { HSEAccount } from '../types/hse';
import { K3Logo } from './K3Logo';

interface LoginViewProps {
  accounts: HSEAccount[];
  onLogin: (account: HSEAccount) => void;
  onRegisterAccount: (account: HSEAccount) => void;
}

export function LoginView({
  accounts,
  onLogin,
  onRegisterAccount,
}: LoginViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('Inspektor K3');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [imgError, setImgError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanUsername = username.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanUsername || !cleanPassword) {
      setError('Mohon isi username dan password terlebih dahulu.');
      return;
    }

    if (mode === 'login') {
      const found = accounts.find(
        (acc) =>
          acc.username.toLowerCase() === cleanUsername &&
          acc.password === cleanPassword
      );
      if (!found) {
        setError('Username atau password tidak sesuai. Silakan periksa kembali.');
        return;
      }
      onLogin(found);
      return;
    }

    if (!fullName.trim()) {
      setError('Mohon isi nama lengkap untuk akun baru.');
      return;
    }
    if (cleanPassword.length < 4) {
      setError('Password minimal 4 karakter.');
      return;
    }
    if (accounts.some((acc) => acc.username.toLowerCase() === cleanUsername)) {
      setError('Username tersebut sudah terdaftar. Silakan pilih username lain.');
      return;
    }

    const newAcc: HSEAccount = {
      username: cleanUsername,
      password: cleanPassword,
      fullName: fullName.trim(),
      role: role.trim() || 'Inspektor K3',
    };
    onRegisterAccount(newAcc);
    onLogin(newAcc);
  };

  const fillDemo = (user: string, pass: string) => {
    setMode('login');
    setUsername(user);
    setPassword(pass);
    setError('');
  };

  return (
    <div className="min-h-screen w-full bg-[#F1F5F9] grid lg:grid-cols-12 items-stretch">
      {/* Left Full-Color Hero Column */}
      <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 bg-[#064E3B] overflow-hidden">
        {!imgError ? (
          <img
            src="/src/assets/images/hse_wtp_login_hero_1798439172249.jpg"
            alt="Fasilitas pengolahan air bersih WTP dengan jalur inspeksi K3"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#065F46] via-[#0E7490] to-[#1D4ED8]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#062820]/95 via-[#0B3B34]/55 to-[#1E3A8A]/35" />

        <div className="relative z-10 flex flex-col justify-between p-10 xl:p-14 w-full text-white">
          <div className="flex items-center gap-3.5">
            <div className="p-1.5 bg-white rounded-2xl shadow-lg shrink-0">
              <K3Logo size={42} />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight leading-tight">
                Dashboard HSE Real Time
              </p>
              <p className="text-xs text-emerald-100/90 tracking-wide">
                Operasional WTP &amp; Intake
              </p>
            </div>
          </div>

          <div className="max-w-xl space-y-6">
            <h1 className="text-3xl xl:text-4xl font-bold tracking-tight leading-[1.18] text-balance">
              Keselamatan kerja tercatat rapi dan terpantau langsung dari lapangan.
            </h1>
            <p className="text-sm xl:text-base text-white/85 leading-relaxed">
              Laporkan temuan Unsafe Condition, Unsafe Action, Housekeeping, dan Others lengkap dengan foto before &amp; after, grafik real-time, serta laporan Excel otomatis.
            </p>

            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/20">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-emerald-400/20 border border-emerald-200/30 flex items-center justify-center shrink-0">
                  <Camera size={17} className="text-emerald-200" />
                </div>
                <span className="text-xs font-semibold text-white/95">Foto Before &amp; After</span>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-sky-400/20 border border-sky-200/30 flex items-center justify-center shrink-0">
                  <BarChart3 size={17} className="text-sky-200" />
                </div>
                <span className="text-xs font-semibold text-white/95">Grafik Real Time</span>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-amber-400/20 border border-amber-200/30 flex items-center justify-center shrink-0">
                  <FileSpreadsheet size={17} className="text-amber-200" />
                </div>
                <span className="text-xs font-semibold text-white/95">Ekspor Excel</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Authentication Column */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between px-6 py-8 sm:px-12 xl:px-16 bg-white">
        <div className="flex-1 flex flex-col justify-center">
          <div className="w-full max-w-[410px] mx-auto">
            {/* Vibrant Header Card */}
            <div className="rounded-2xl p-5 mb-6 bg-gradient-to-r from-[#065F46] via-[#0E7490] to-[#1D4ED8] text-white shadow-lg shadow-emerald-950/15">
              <div className="flex items-center gap-3.5">
                <div className="p-1.5 bg-white rounded-xl shadow shrink-0">
                  <K3Logo size={42} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-xl font-bold tracking-tight text-white leading-tight">
                    Dashboard HSE Real Time
                  </h2>
                  <p className="text-xs text-white/85 mt-0.5 flex items-center gap-1.5">
                    <ShieldCheck size={13} className="text-emerald-200 shrink-0" />
                    <span>Sistem Pelaporan &amp; Pemantauan K3</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Mode Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl mb-5">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white text-[#1E3A8A] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Masuk Akun
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-white text-[#1E3A8A] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Daftar Akun Baru
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label
                      htmlFor="reg-fullname"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Nama Lengkap
                    </label>
                    <div className="relative">
                      <input
                        id="reg-fullname"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Contoh: Hendra Saputra"
                        className="w-full h-11 pl-3.5 pr-11 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                      />
                      <User size={17} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#2563EB] pointer-events-none" />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="reg-role"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Jabatan / Unit
                    </label>
                    <div className="relative">
                      <select
                        id="reg-role"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="w-full h-11 pl-3.5 pr-10 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                      >
                        <option value="Inspektor K3">Inspektor K3</option>
                        <option value="Koordinator HSE / HOSS">Koordinator HSE / HOSS</option>
                        <option value="PIC MTC">PIC MTC</option>
                        <option value="PIC Produksi">PIC Produksi</option>
                        <option value="PIC Laboratorium">PIC Laboratorium</option>
                        <option value="PIC Logistik">PIC Logistik</option>
                      </select>
                      <Briefcase size={16} className="absolute right-9 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none hidden" />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label
                  htmlFor="login-username"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  {mode === 'login' ? 'Username' : 'Username Baru'}
                </label>
                <div className="relative">
                  <input
                    id="login-username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Masukkan username"
                    className="w-full h-11 pl-3.5 pr-11 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                  />
                  <User size={17} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#2563EB] pointer-events-none" />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  {mode === 'login' ? 'Password' : 'Password Baru'}
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className="w-full h-11 pl-3.5 pr-11 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                    className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center text-slate-500 hover:text-[#2563EB] cursor-pointer focus-visible:outline-none"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs leading-relaxed"
                >
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full h-11 mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] hover:from-[#1D4ED8] hover:to-[#1E40AF] active:scale-[0.99] text-white text-sm font-semibold shadow-md shadow-blue-600/25 transition-all cursor-pointer whitespace-nowrap"
              >
                {mode === 'login' ? (
                  <>
                    <LogIn size={17} />
                    <span>Masuk</span>
                  </>
                ) : (
                  <>
                    <UserPlus size={17} />
                    <span>Daftar &amp; Masuk</span>
                  </>
                )}
              </button>
            </form>

            {mode === 'login' && (
              <div className="mt-7 pt-5 border-t border-slate-200">
                <p className="text-xs font-semibold text-slate-600 mb-2.5">
                  Akun akses cepat (klik untuk mengisi):
                </p>
                <div className="space-y-1.5">
                  {accounts.slice(0, 3).map((acc) => (
                    <button
                      key={acc.username}
                      type="button"
                      onClick={() => fillDemo(acc.username, acc.password)}
                      className="w-full flex items-center justify-between px-3 py-2 text-left rounded-xl border border-slate-200 hover:border-[#2563EB]/40 hover:bg-blue-50/60 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-slate-900">
                          {acc.fullName}
                        </span>
                        <span className="text-xs text-slate-500 ml-1.5">
                          · {acc.role}
                        </span>
                      </div>
                      <span className="text-xs font-mono text-[#2563EB] font-medium whitespace-nowrap">
                        {acc.username} / {acc.password}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <footer className="mt-8 pt-4 border-t border-slate-200 text-center text-xs text-slate-500">
          Copyright &copy; 2026 Dashboard HSE Real Time | All Rights Reserved.
        </footer>
      </div>
    </div>
  );
}
