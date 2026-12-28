import React, { useState } from 'react';
import { Eye, EyeOff, LogIn, UserPlus, AlertCircle } from 'lucide-react';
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

    // Register mode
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
    <div className="min-h-screen w-full bg-[#F6F8F7] grid lg:grid-cols-12 items-stretch">
      {/* Left Visual Editorial Column */}
      <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 bg-[#0E1C17] overflow-hidden">
        {!imgError ? (
          <img
            src="/src/assets/images/hse_wtp_login_hero_1798439172249.jpg"
            alt="Fasilitas pengolahan air bersih WTP dengan jalur inspeksi K3"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0E5A38] via-[#123326] to-[#0E1C17]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1712]/90 via-[#0B1712]/40 to-[#0B1712]/25" />

        <div className="relative z-10 flex flex-col justify-between p-10 xl:p-14 w-full text-white">
          <div className="flex items-center gap-3.5">
            <K3Logo size={44} className="shrink-0 shadow-sm rounded-full" />
            <div>
              <p className="text-lg font-semibold tracking-tight leading-tight">
                Dashboard HSE Real Time
              </p>
              <p className="text-xs text-white/75 tracking-wide">
                Operasional WTP &amp; Intake
              </p>
            </div>
          </div>

          <div className="max-w-lg space-y-4">
            <h1 className="text-3xl xl:text-4xl font-semibold tracking-tight leading-[1.18] text-balance">
              Keselamatan kerja tercatat rapi dan terpantau langsung dari lapangan.
            </h1>
            <p className="text-sm xl:text-base text-white/80 leading-relaxed">
              Laporkan temuan Unsafe Condition, Unsafe Action, Housekeeping, dan Others lengkap dengan dokumentasi foto before &amp; after serta unduhan laporan Excel.
            </p>
            <div className="pt-4 border-t border-white/15 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-white/75">
              <span>Area WTP &amp; Intake</span>
              <span aria-hidden="true">·</span>
              <span>Foto Before &amp; After</span>
              <span aria-hidden="true">·</span>
              <span>Ekspor Laporan Excel</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Authentication Form Column */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-6 py-10 sm:px-12 xl:px-16 bg-white">
        <div className="w-full max-w-[400px] mx-auto">
          {/* Header with K3 Logo on Left */}
          <div className="flex items-center gap-3.5 mb-8">
            <div className="p-1 bg-[#F6F8F7] border border-[#DFE5E1] rounded-full shrink-0">
              <K3Logo size={44} />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#14231D] leading-tight">
                Dashboard HSE Real Time
              </h2>
              <p className="text-xs text-[#55665E] mt-0.5">
                Sistem Pelaporan &amp; Pemantauan K3
              </p>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="flex items-center gap-1 p-1 bg-[#F2F5F3] rounded-lg mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white text-[#14231D] shadow-xs'
                  : 'text-[#55665E] hover:text-[#14231D]'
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
              className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-white text-[#14231D] shadow-xs'
                  : 'text-[#55665E] hover:text-[#14231D]'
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
                    className="block text-xs font-medium text-[#2A3B33] mb-1.5"
                  >
                    Nama Lengkap
                  </label>
                  <input
                    id="reg-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Hendra Saputra"
                    className="w-full h-11 px-3.5 text-sm bg-white border border-[#CED7D2] rounded-lg text-[#14231D] placeholder:text-[#86978F] focus:outline-none focus:border-[#0E7A4B] focus:ring-2 focus:ring-[#0E7A4B]/15"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-role"
                    className="block text-xs font-medium text-[#2A3B33] mb-1.5"
                  >
                    Jabatan / Unit
                  </label>
                  <select
                    id="reg-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full h-11 px-3 text-sm bg-white border border-[#CED7D2] rounded-lg text-[#14231D] focus:outline-none focus:border-[#0E7A4B] focus:ring-2 focus:ring-[#0E7A4B]/15"
                  >
                    <option value="Inspektor K3">Inspektor K3</option>
                    <option value="Koordinator HSE / HOSS">Koordinator HSE / HOSS</option>
                    <option value="PIC MTC">PIC MTC</option>
                    <option value="PIC Produksi">PIC Produksi</option>
                    <option value="PIC Laboratorium">PIC Laboratorium</option>
                    <option value="PIC Logistik">PIC Logistik</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="login-username"
                className="block text-xs font-medium text-[#2A3B33] mb-1.5"
              >
                Username
              </label>
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan username"
                className="w-full h-11 px-3.5 text-sm bg-white border border-[#CED7D2] rounded-lg text-[#14231D] placeholder:text-[#86978F] focus:outline-none focus:border-[#0E7A4B] focus:ring-2 focus:ring-[#0E7A4B]/15"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-[#2A3B33] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full h-11 pl-3.5 pr-11 text-sm bg-white border border-[#CED7D2] rounded-lg text-[#14231D] placeholder:text-[#86978F] focus:outline-none focus:border-[#0E7A4B] focus:ring-2 focus:ring-[#0E7A4B]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center text-[#61736A] hover:text-[#14231D] focus-visible:outline-none"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs leading-relaxed"
              >
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full h-11 mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0E7A4B] hover:bg-[#0A5E39] active:scale-[0.99] text-white text-sm font-semibold transition-all cursor-pointer whitespace-nowrap"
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

          {/* Quiet Demo Accounts Reference */}
          {mode === 'login' && (
            <div className="mt-8 pt-6 border-t border-[#E6ECE9]">
              <p className="text-xs font-medium text-[#55665E] mb-3">
                Akun akses cepat (klik untuk mengisi):
              </p>
              <div className="space-y-1.5">
                {accounts.slice(0, 3).map((acc) => (
                  <button
                    key={acc.username}
                    type="button"
                    onClick={() => fillDemo(acc.username, acc.password)}
                    className="w-full flex items-center justify-between px-3 py-2 text-left rounded-lg border border-[#E6ECE9] hover:border-[#0E7A4B]/40 hover:bg-[#F4FAF7] transition-colors cursor-pointer"
                  >
                    <div>
                      <span className="text-xs font-medium text-[#14231D]">
                        {acc.fullName}
                      </span>
                      <span className="text-xs text-[#6B7C74] ml-2">
                        · {acc.role}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-[#0E7A4B] whitespace-nowrap">
                      {acc.username} / {acc.password}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="mt-6 text-[11px] text-[#6B7C74] leading-relaxed">
            Data laporan dan foto tersimpan langsung pada penyimpanan browser perangkat ini dan tersinkronisasi otomatis antar tab.
          </p>
        </div>
      </div>
    </div>
  );
}
