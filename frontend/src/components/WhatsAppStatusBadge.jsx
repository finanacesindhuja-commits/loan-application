import React from 'react';

function WhatsAppStatusBadge({ waStatus, onRefresh }) {
  const isLoading = Boolean(waStatus?.loading);
  const isConnected = Boolean(waStatus?.isConnected);

  const title = isLoading
    ? 'WhatsApp: Checking...'
    : isConnected
    ? 'WhatsApp: Active'
    : 'WhatsApp: Inactive';

  const toneClass = isLoading
    ? 'bg-slate-800/70 border-slate-600/60 text-slate-300 hover:bg-slate-700/70'
    : isConnected
    ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-400 hover:bg-emerald-500/25'
    : 'bg-rose-500/15 border-rose-400/50 text-rose-400 hover:bg-rose-500/25';

  const dotClass = isLoading
    ? 'bg-slate-400'
    : isConnected
    ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
    : 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.9)]';

  return (
    <button
      type="button"
      onClick={onRefresh}
      title={title}
      aria-label={title}
      className={`relative inline-flex items-center justify-center w-8 h-8 rounded-full border shadow-sm select-none shrink-0 transition-colors cursor-pointer ${toneClass}`}
    >
      <svg
        className="w-4 h-4"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.01c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.14-.2-1.18-1.57-1.18-3s.75-2.12 1.01-2.41c.27-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.14.07.15.12.32.02.51-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.76 1.25 1.63 2.02 1.12 1 2.07 1.31 2.36 1.46.29.15.46.12.63-.07.17-.2.73-.85.92-1.14.19-.29.39-.24.65-.15.27.1 1.69.8 1.98.94.29.15.48.22.56.34.07.12.07.7-.17 1.38z" />
      </svg>
      <span className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-indigo-900 ${dotClass}`} />
    </button>
  );
}

export default WhatsAppStatusBadge;
