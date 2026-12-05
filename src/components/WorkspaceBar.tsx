import React from 'react';
import { Cloud, CloudOff, Database, Plus, RefreshCw, Settings2 } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { formatRupiah } from '../utils/format';

interface WorkspaceBarProps {
  onOpenTopUp: () => void;
  onOpenConfig: () => void;
  onOpenAccount: () => void;
}

export const WorkspaceBar: React.FC<WorkspaceBarProps> = ({
  onOpenTopUp,
  onOpenConfig,
  onOpenAccount,
}) => {
  const { activeCustomer, connectionStatus, reconnectCurrent } = usePortal();

  const renderConnectionBadge = () => {
    if (connectionStatus.mode === 'connected') {
      return (
        <div className="flex items-center gap-2 text-sm text-emerald-800">
          <Cloud className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
          <span className="font-medium">Firestore Terhubung</span>
          <span className="text-neutral-300" aria-hidden="true">·</span>
          <span className="font-mono text-xs text-neutral-600">{connectionStatus.projectId}</span>
        </div>
      );
    }

    if (connectionStatus.mode === 'connecting') {
      return (
        <div className="flex items-center gap-2 text-sm text-neutral-700">
          <RefreshCw className="w-4 h-4 text-emerald-600 animate-spin shrink-0" aria-hidden="true" />
          <span className="font-medium">Menghubungkan ke Firestore...</span>
        </div>
      );
    }

    if (connectionStatus.mode === 'error') {
      return (
        <div className="flex items-center gap-2 text-sm text-red-700">
          <CloudOff className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
          <span className="font-medium">Koneksi Firestore Bermasalah</span>
          <button
            type="button"
            onClick={() => void reconnectCurrent()}
            className="text-xs font-medium underline underline-offset-2 text-red-700 hover:text-red-900 ml-1"
          >
            Coba lagi
          </button>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2 text-sm text-neutral-700">
        <Database className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
        <span className="font-medium">Mode Simulasi Lokal</span>
        <span className="text-neutral-300 hidden sm:inline" aria-hidden="true">·</span>
        <span className="text-xs text-neutral-500 hidden sm:inline">
          Config Firebase belum diisi
        </span>
      </div>
    );
  };

  return (
    <section
      aria-label="Status koneksi dan saldo aktif"
      className="bg-white border-b border-neutral-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        {/* Left: Firestore Connection Telemetry + Config Modal Trigger */}
        <div className="flex flex-wrap items-center gap-3">
          {renderConnectionBadge()}
          <button
            type="button"
            onClick={onOpenConfig}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
            Pengaturan Firebase
          </button>
        </div>

        {/* Right: Active Customer & Live Balance + Top-Up CTA */}
        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4 pt-2 lg:pt-0 border-t lg:border-t-0 border-neutral-100">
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
            <button
              type="button"
              onClick={onOpenAccount}
              className="text-sm font-medium text-emerald-700 hover:text-emerald-800"
            >
              Pilih atau buat akun pelanggan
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
