import React, { useState, useEffect, useCallback, useRef } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import api, { isOffline, WHATSAPP_ADMIN_URL } from '../api';
import WhatsAppStatusBadge from './WhatsAppStatusBadge';

function Sidebar({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const [staffName, setStaffName] = useState('Staff Member');
  const [staffId, setStaffId] = useState('');
  const [queryCount, setQueryCount] = useState(0);
  const [waStatus, setWaStatus] = useState({ isConnected: false, status: 'DISCONNECTED', loading: true });
  const isMountedRef = useRef(true);
  const waFetchInFlightRef = useRef(false);
  const navigate = useNavigate();
  const location = useLocation();

  const fetchWaStatus = useCallback(async () => {
    if (waFetchInFlightRef.current) return;
    if (isOffline()) {
      if (isMountedRef.current) {
        setWaStatus({ isConnected: false, status: 'DISCONNECTED', loading: false });
      }
      return;
    }

    waFetchInFlightRef.current = true;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const res = await fetch(`${WHATSAPP_ADMIN_URL}/api/whatsapp/status`, {
        signal: controller.signal,
        cache: 'no-store',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (isMountedRef.current) {
        const isConnected = Boolean(data?.isConnected);
        setWaStatus({
          isConnected,
          status: data?.status || (isConnected ? 'CONNECTED' : 'DISCONNECTED'),
          loading: false,
        });
      }
    } catch {
      if (isMountedRef.current) {
        setWaStatus({ isConnected: false, status: 'DISCONNECTED', loading: false });
      }
    } finally {
      clearTimeout(timeoutId);
      waFetchInFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    const staffInfo = localStorage.getItem('staffInfo');
    if (staffInfo) {
      try {
        const staff = JSON.parse(staffInfo);
        if (staff.name) setStaffName(staff.name);
        const sid = (staff.staff_id || staff.staffId)?.toString()?.toUpperCase();
        if (sid) {
          setStaffId(sid);
          fetchQueryCount(sid);
        }
      } catch (e) {
        console.error("Error parsing staffInfo", e);
      }
    }

    // Listen for updates from other components
    const handleUpdate = () => {
      const info = localStorage.getItem('staffInfo');
      if (info) {
        const staff = JSON.parse(info);
        const sid = (staff.staff_id || staff.staffId)?.toString()?.toUpperCase();
        if (sid) {
          fetchQueryCount(sid);
        }
      }
    };

    window.addEventListener('centersUpdated', handleUpdate);

    // Poll WhatsApp connection status just like Collection Control
    fetchWaStatus();
    const waInterval = setInterval(fetchWaStatus, 20000);

    // Keep backend awake while staff session is active and when resuming app from background
    const pingHealth = () => {
      if (!isOffline()) {
        api.get('/health', { timeout: 15000 }).catch(() => {});
      }
    };

    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        pingHealth();
        fetchWaStatus();
      }
    };

    const handleOnline = () => {
      fetchWaStatus();
    };

    const keepAliveTimer = setInterval(pingHealth, 4 * 60 * 1000);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnline);

    return () => {
      isMountedRef.current = false;
      clearInterval(waInterval);
      window.removeEventListener('centersUpdated', handleUpdate);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearInterval(keepAliveTimer);
    };
  }, [fetchWaStatus]);

  const fetchQueryCount = async (sid) => {
    try {
      const res = await api.get(`/api/loans/query/${sid}`);
      setQueryCount(res.data.length);
    } catch (err) {
      console.error("Failed to fetch query count in sidebar", err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('staffInfo');
    navigate('/login');
  };

  const navLinks = [
    { name: 'Centers', path: '/centers', icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4' },
    { name: 'Members', path: '/members', icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z' },
    { name: 'My Applications', path: '/tracking', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
    { name: 'Query', path: '/query', icon: 'M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z' }
  ];


  if (location.pathname === '/login') {
    return <>{children}</>;
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden font-sans">
      {/* Mobile Header & Hamburger */}
      <div className="md:hidden fixed top-0 w-[100vw] bg-indigo-900 border-b border-indigo-800 z-50 px-4 py-3 flex justify-between items-center shadow-lg">
        <h2 className="text-xl font-black text-white px-2 tracking-tight">Sindhuja Fin</h2>
        <div className="flex items-center gap-2">
          <WhatsAppStatusBadge waStatus={waStatus} onRefresh={fetchWaStatus} />
          <button 
            onClick={() => setIsOpen(!isOpen)} 
            className="text-indigo-200 hover:text-white focus:outline-none p-2 rounded-lg bg-indigo-800/50 hover:bg-indigo-700 transition"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {isOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Sidebar Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-indigo-950/60 backdrop-blur-sm z-40 md:hidden transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Content */}
      <aside className={`
        fixed md:static inset-y-0 left-0 z-50
        w-72 md:w-64 bg-indigo-900 text-white flex flex-col
        transition-transform duration-300 ease-in-out shadow-2xl md:shadow-none
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="px-5 py-6 border-b border-indigo-800 hidden md:block">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-black tracking-tight text-white flex items-center gap-1.5 whitespace-nowrap">
              <svg className="w-5 h-5 text-indigo-400 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
              </svg>
              Sindhuja Fin
            </h2>
            <WhatsAppStatusBadge waStatus={waStatus} onRefresh={fetchWaStatus} />
          </div>
          <p className="text-indigo-300 text-[10px] font-bold tracking-widest uppercase mt-2 ml-6.5">Staff Dashboard</p>
        </div>
        
        {/* Mobile-only spacer */}
        <div className="h-[60px] md:hidden border-b border-indigo-800 bg-indigo-950 flex items-center px-6 shadow-inner">
           <p className="text-indigo-300 text-[11px] font-bold tracking-widest uppercase flex items-center gap-2">
             <svg className="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h7" />
             </svg>
             Navigation Menu
           </p>
        </div>

        <div className="flex-1 overflow-y-auto py-6 styled-scrollbar">
          <nav className="space-y-2 px-4">
            {navLinks.map((link) => (
              <NavLink
                key={link.name}
                to={link.path}
                onClick={() => setIsOpen(false)}
                className={({ isActive }) =>
                  `flex items-center px-4 py-3.5 rounded-xl font-bold transition-all duration-200 group ${
                    isActive
                       ? 'bg-indigo-600 shadow-lg shadow-indigo-900/20 ring-1 ring-indigo-500/50 text-white'
                       : 'text-indigo-200 hover:bg-indigo-800/60 hover:text-white hover:pl-6'
                  }`
                }
              >
                {({ isActive }) => (
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center">
                      <svg className={`w-5 h-5 mr-3 transition-colors duration-200 ${isActive ? 'text-white' : 'text-indigo-400 group-hover:text-indigo-300'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={link.icon} />
                      </svg>
                      {link.name}
                    </div>
                    {link.name === 'Query' && queryCount > 0 && (
                      <span className="bg-rose-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-md animate-pulse">
                        {queryCount}
                      </span>
                    )}
                  </div>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-indigo-800 bg-indigo-950/30">
          <div className="bg-indigo-900/80 rounded-xl p-4 mb-4 border border-indigo-700/50 shadow-inner">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-lg shadow-md border border-indigo-500">
                {staffName.charAt(0).toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <p className="text-[10px] text-indigo-300 font-bold uppercase tracking-wider mb-0.5">Logged in as</p>
                <p className="text-white font-bold truncate text-sm">{staffName}</p>
                <p className="text-indigo-400 font-bold text-[9px] uppercase tracking-widest mt-0.5">{staffId}</p>
              </div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center px-4 py-3.5 bg-rose-500/10 text-rose-300 rounded-xl hover:bg-rose-500 hover:text-white transition-all duration-300 font-bold text-sm border border-rose-500/20 hover:border-rose-500 hover:shadow-lg hover:shadow-rose-500/25 group overflow-hidden relative"
          >
            <span className="absolute inset-0 w-full h-full bg-rose-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
            <span className="relative flex items-center justify-center w-full">
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Sign Out
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden bg-gray-50/80 relative pt-[60px] md:pt-0 pb-16 md:pb-0">
        <div className="flex-1 overflow-y-auto w-full h-full scroll-smooth">
          {children}
        </div>
      </main>
    </div>
  );
}

export default Sidebar;
