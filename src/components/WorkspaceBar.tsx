import React from 'react';
import { CloudOff, LogIn, LogOut, Plus } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { formatRupiah } from '../utils/format';

interface WorkspaceBarProps {
  onOpenTopUp: () => void;
  onOpenAccount: () => void;
}

export const WorkspaceBar: React.FC<WorkspaceBarProps> = ({
  onOpenTopUp,
  onOpenAccount,
}) => {
  const { activeCustomer, connectionStatus, reconnectCurrent, logoutCustomer } = usePortal();
  const hasConnectionError = connectionStatus.mode === 'error';

  return (
    <section
      aria-label="Informasi akun dan saldo aktif"
      className="bg-white border-b border-neutral-200"
    >
      {/* Tampilkan indikator koneksi hanya ketika koneksi Firestore gagal */}
      {hasConnectionError && (
        <div className="bg-red-50 border-b border-red-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-red-800">
            <div className="flex items-center gap-2">
              <CloudOff className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
              <span className="font-medium">
                Koneksi ke server database terganggu.
              </span>
              <span className="text-red-700 hidden sm:inline">
                {connectionStatus.message}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void reconnectCurrent()}
              className="px-3 py-1 text-xs font-medium text-red-800 bg-white border border-red-300 rounded-md hover:bg-red-100 transition-colors whitespace-nowrap"
            >
              Coba Hubungkan Ulang
            </button>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        {/* Left: Active Account Info or Login CTA */}
        <div className="flex flex-wrap items-center gap-3">
          {activeCustomer ? (
            <div className="flex items-center gap-3 text-sm">
              <button
                type="button"
                onClick={onOpenAccount}
                className="text-left hover:text-emerald-700 transition-colors"
              >
                <span className="text-neutral-500 text-xs block">Akun Aktif</span>
                <span className="font-medium text-neutral-900">{activeCustomer.name}</span>
              </button>
              <span className="h-7 w-px bg-neutral-200" aria-hidden="true" />
              <div>
                <span className="text-neutral-500 text-xs block">Saldo Aktif</span>
                <span className="font-mono font-semibold text-base text-neutral-900 tabular-nums">
                  {formatRupiah(activeCustomer.balance)}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 text-sm text-neutral-600">
              <span>Belum masuk akun pelanggan</span>
              <span className="text-neutral-300" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onOpenAccount}
                className="inline-flex items-center gap-1.5 font-medium text-emerald-700 hover:text-emerald-800"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                Masuk atau Gunakan Akun Demo
              </button>
            </div>
          )}
        </div>

        {/* Right: Top-Up & Logout actions */}
        <div className="flex items-center gap-2.5">
          {activeCustomer && (
            <button
              type="button"
              onClick={logoutCustomer}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Keluar
            </button>
          )}
          <button
            type="button"
            onClick={onOpenTopUp}
            disabled={!activeCustomer}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Top-Up Saldo
          </button>
        </div>
      </div>
    </section>
  );
};
