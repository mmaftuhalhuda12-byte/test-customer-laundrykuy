import React from 'react';
import { PortalTab, usePortal } from '../context/PortalContext';

interface TopBarProps {
  onOpenAccount: () => void;
}

const NAV_ITEMS: Array<{ id: PortalTab; label: string }> = [
  { id: 'ringkasan', label: 'Ringkasan' },
  { id: 'mesin', label: 'Self-Service' },
  { id: 'kurir', label: 'Kurir' },
  { id: 'riwayat', label: 'Riwayat' },
];

export const TopBar: React.FC<TopBarProps> = ({ onOpenAccount }) => {
  const { activeTab, setActiveTab, activeCustomer } = usePortal();

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('ringkasan')}
          className="text-lg font-bold tracking-tight text-neutral-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded"
        >
          Laundrykuy
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded ${
                  isActive
                    ? 'text-emerald-700'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-emerald-600" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenAccount}
            className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0 max-w-[190px] truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            {activeCustomer ? activeCustomer.name : 'Masuk Akun'}
          </button>
        </div>
      </div>

      {/* Mobile compact tab bar (within 15% mobile sticky cap) */}
      <nav
        aria-label="Navigasi seluler"
        className="md:hidden flex items-center justify-around border-t border-neutral-100 bg-white px-2"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`py-2.5 px-2 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                isActive
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-neutral-600'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
