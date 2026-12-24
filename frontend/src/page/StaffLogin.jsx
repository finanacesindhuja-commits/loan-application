import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { isOffline, waitForServerReady } from '../api';
import { useAuth } from '../context/AuthContext';

function StaffLogin() {
  const [staffId, setStaffId] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [serverReady, setServerReady] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  // Wake up Render server immediately when login page opens and keep retrying until ready
  useEffect(() => {
    let active = true;
    let controller = new AbortController();

    const wakeUp = async () => {
      if (!active || isOffline()) return;
      try {
        await waitForServerReady({
          maxWaitMs: 120000,
          signal: controller.signal,
        });
        if (active) setServerReady(true);
      } catch {
        // Will retry automatically when network comes online or on login submit
      }
    };

    wakeUp();

    const handleOnline = () => {
      controller.abort();
      controller = new AbortController();
      wakeUp();
    };

    const handleResume = () => {
      if (!active || isOffline()) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      api.get('/health', { timeout: 15000 })
        .then(() => { if (active) setServerReady(true); })
        .catch(() => {
          if (active) {
            setServerReady(false);
            wakeUp();
          }
        });
    };

    const keepAliveTimer = setInterval(() => {
      if (active && !isOffline()) {
        api.get('/health', { timeout: 15000 })
          .then(() => { if (active) setServerReady(true); })
          .catch(() => {});
      }
    }, 4 * 60 * 1000);

    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleResume);
    return () => {
      active = false;
      controller.abort();
      clearInterval(keepAliveTimer);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleResume);
    };
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (isOffline()) {
      setError('No internet connection. Please turn on Mobile Data or Wi-Fi and try again.');
      return;
    }

    setIsLoading(true);
    setError('');
    setStatusMessage('');

    try {
      const normalizedStaffId = staffId.trim(); // Removed toUpperCase() to match exact server data
      const normalizedPassword = password.trim();

      if (!serverReady) {
        setStatusMessage('Waking up server... logging in automatically.');
        await waitForServerReady({ maxWaitMs: 95000 });
        setServerReady(true);
        setStatusMessage('Server ready! Signing in...');
      }

      console.log('Attempting login for:', normalizedStaffId);

      const response = await api.post('/staff/login', {
        staff_id: normalizedStaffId,
        password: normalizedPassword
      }, {
        timeout: 65000,
        _retryOnWake: true,
        _onWaking: (waking) => {
          setStatusMessage(waking ? 'Server is waking up... retrying automatically.' : '');
        }
      });

      console.log('Login response:', response.data);

      const { staff } = response.data;
      if (staff.role !== 'Relationship Officer') {
        setError(`Access denied. Your role is ${staff.role || 'unknown'}. Only Relationship Officers are allowed.`);
        setIsLoading(false);
        return;
      }

      // Explicitly matching App.jsx and AuthContext.jsx expectation
      localStorage.setItem('staffInfo', JSON.stringify(staff));

      // Call context login
      login(staff);

      // Direct navigation to centers to avoid extra redirects
      navigate('/centers');
    } catch (err) {
      if (err.code === 'ERR_OFFLINE' || isOffline()) {
        setError('No internet connection. Please turn on Mobile Data or Wi-Fi and try again.');
      } else if (!err.response || err.code === 'ECONNABORTED') {
        setServerReady(false);
        setError('Unable to reach the server right now. Please check your internet connection and try again.');
      } else {
        const errorMessage = err.response?.data?.error || err.response?.data?.message || 'Invalid Staff ID or password';
        setError(errorMessage);
      }
    } finally {
      setIsLoading(false);
      setStatusMessage('');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-indigo-50/40 to-slate-100 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Subtle Ambient Background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 -right-32 w-[420px] h-[420px] rounded-full bg-indigo-200/35 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 w-[420px] h-[420px] rounded-full bg-slate-300/35 blur-3xl" />
      </div>

      {/* Main Split Card */}
      <div className="relative z-10 w-full max-w-[420px] lg:max-w-[920px] bg-white rounded-3xl shadow-[0_24px_70px_-24px_rgba(15,23,42,0.22)] border border-slate-200/80 overflow-hidden flex flex-col lg:flex-row animate-fade-up">

        {/* Left Brand Panel (Desktop) */}
        <div className="hidden lg:flex lg:w-[44%] bg-indigo-950 text-white p-10 flex-col justify-between relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(99,102,241,0.32),transparent_55%),radial-gradient(circle_at_85%_85%,rgba(16,185,129,0.16),transparent_50%)]" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.06] bg-[linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] bg-[size:32px_32px]" />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center backdrop-blur-sm">
                <svg className="w-5 h-5 text-indigo-300" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                </svg>
              </div>
              <div>
                <p className="font-display text-lg font-bold tracking-tight leading-none">Sindhuja Finance</p>
                <p className="text-[11px] font-medium text-indigo-300/90 mt-1">Loan Origination Portal</p>
              </div>
            </div>

            <div className="mt-12">
              <h2 className="font-display text-[30px] font-bold leading-[1.18] tracking-tight text-white">
                Field lending,
                <br />
                built for clarity.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-indigo-200/80">
                Dedicated workspace for Relationship Officers to manage centers, member KYC, and loan submissions.
              </p>
            </div>

            <ul className="mt-8 space-y-3.5 text-sm text-indigo-100/90">
              <li className="flex items-center gap-3">
                <span className="w-5 h-5 rounded-full bg-emerald-400/15 border border-emerald-400/30 flex items-center justify-center shrink-0">
                  <svg className="w-3 h-3 text-emerald-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                Digital KYC &amp; document capture
              </li>
              <li className="flex items-center gap-3">
                <span className="w-5 h-5 rounded-full bg-emerald-400/15 border border-emerald-400/30 flex items-center justify-center shrink-0">
                  <svg className="w-3 h-3 text-emerald-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                Live application tracking &amp; queries
              </li>
              <li className="flex items-center gap-3">
                <span className="w-5 h-5 rounded-full bg-emerald-400/15 border border-emerald-400/30 flex items-center justify-center shrink-0">
                  <svg className="w-3 h-3 text-emerald-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                Role-verified officer access
              </li>
            </ul>
          </div>

          <div className="relative z-10 pt-8 border-t border-white/10 flex items-center justify-between text-[11px] text-indigo-300/80">
            <span>&copy; {new Date().getFullYear()} Sindhuja Finance</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-indigo-200/90">
              <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              SSL Secured
            </span>
          </div>
        </div>

        {/* Mobile Brand Header */}
        <div className="lg:hidden bg-indigo-950 text-white px-6 py-6 relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_15%,rgba(99,102,241,0.35),transparent_55%)]" />
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 text-indigo-300" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
              </svg>
            </div>
            <div>
              <p className="font-display text-lg font-bold tracking-tight leading-none">Sindhuja Finance</p>
              <p className="text-[11px] font-medium text-indigo-300 mt-1">Loan Origination Portal</p>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="flex-1 p-6 sm:p-9 lg:p-12 flex flex-col justify-center bg-white">
          <div className="mb-7">
            <h1 className="font-display text-2xl sm:text-[26px] font-bold text-slate-900 tracking-tight leading-tight">
              Sign in to your account
            </h1>
            <p className="text-sm text-slate-500 mt-1.5">
              Enter your Relationship Officer credentials to continue.
            </p>
          </div>

          {isLoading && statusMessage && !error && (
            <div className="mb-5 px-4 py-3 bg-indigo-50 border border-indigo-100 rounded-xl flex items-center gap-3">
              <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin shrink-0" />
              <p className="text-indigo-700 text-xs font-medium leading-snug">{statusMessage}</p>
            </div>
          )}

          {error && (
            <div className="mb-5 px-4 py-3 bg-rose-50 border border-rose-200/80 rounded-xl flex items-start gap-2.5 animate-shake">
              <svg className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              </svg>
              <p className="text-rose-700 text-xs font-medium leading-snug">{error}</p>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label htmlFor="staff-id" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Staff ID
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <svg className="w-[18px] h-[18px] text-slate-400 group-focus-within:text-indigo-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <input
                  id="staff-id"
                  type="text"
                  autoComplete="username"
                  placeholder="Enter your Staff ID (e.g. SF-101)"
                  className="w-full pl-11 pr-4 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 outline-none transition-all"
                  value={staffId}
                  onChange={(e) => setStaffId(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="staff-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <svg className="w-[18px] h-[18px] text-slate-400 group-focus-within:text-indigo-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <input
                  id="staff-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="w-full pl-11 pr-11 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 outline-none transition-all"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
                >
                  <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {showPassword ? (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                    ) : (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    )}
                    {!showPassword && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />}
                  </svg>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 shadow-sm shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed mt-2 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </>
              )}
            </button>
          </form>

          {/* Footer Status Bar */}
          <div className="mt-7 pt-5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-2 font-medium">
              <span className={`w-2 h-2 rounded-full ${serverReady ? 'bg-emerald-500' : 'bg-amber-400 animate-pulse'}`} />
              {serverReady ? 'System online' : 'Connecting to server...'}
            </span>
            <span className="text-[11px] font-medium text-slate-400">
              Authorized officers only
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default StaffLogin;
