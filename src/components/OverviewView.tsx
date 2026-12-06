import React from 'react';
import {
  ArrowRight,
  LogIn,
  Plus,
  QrCode,
  Timer,
  Truck,
  Wallet,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { formatCountdown, formatDateTimeID, formatRupiah } from '../utils/format';

interface OverviewViewProps {
  onOpenTopUp: () => void;
  onOpenAccount: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  onOpenTopUp,
  onOpenAccount,
}) => {
  const {
    activeCustomer,
    machines,
    customerTransactions,
    customerCourierOrders,
    setActiveTab,
  } = usePortal();

  const availableMachinesCount = machines.filter((m) => m.status === 'AVAILABLE').length;
  const myRunningMachines = machines.filter(
    (m) => m.status === 'RUNNING' && activeCustomer && m.currentCustomerId === activeCustomer.id
  );
  const activeCourierCount = customerCourierOrders.filter((o) => o.status !== 'SELESAI').length;

  return (
    <div className="space-y-8">
      {/* Hero & Balance Spotlight */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
              <span>Portal Pelanggan Laundrykuy</span>
              <span aria-hidden="true">·</span>
              <span>Self-Service QR &amp; Kurir Antar-Jemput</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-neutral-900 balance-wrap">
              Cuci mandiri dengan QR atau pesan kurir antar-jemput dalam satu portal.
            </h1>
            <p className="text-sm sm:text-base text-neutral-600 max-w-xl leading-relaxed">
              Pantau ketersediaan mesin cuci dan pengering di outlet terdekat, isi saldo dompet digital, dan lacak pesanan kurir Anda secara real-time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setActiveTab('mesin')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
            >
              <QrCode className="w-4 h-4" />
              Mulai Self-Service QR
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('kurir')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-neutral-800 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors"
            >
              <Truck className="w-4 h-4" />
              Pesan Kurir
            </button>
          </div>
        </div>

        {/* Right: Active Wallet & Quick Top-Up Card */}
        <div className="lg:col-span-5 bg-neutral-900 text-white rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-xs text-neutral-400 block">Dompet Pelanggan Aktif</span>
              <h2 className="text-lg font-semibold mt-0.5">
                {activeCustomer ? activeCustomer.name : 'Belum Masuk Akun'}
              </h2>
              <p className="text-xs text-neutral-400">
                {activeCustomer ? activeCustomer.email : 'Silakan masuk untuk menggunakan saldo'}
              </p>
            </div>
            <Wallet className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
          </div>

          <div>
            <span className="text-xs text-neutral-400 block">Saldo Tersedia</span>
            <p className="text-3xl sm:text-4xl font-mono font-bold tracking-tight tabular-nums mt-1">
              {formatRupiah(activeCustomer?.balance || 0)}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-neutral-800">
            {activeCustomer ? (
              <>
                <button
                  type="button"
                  onClick={onOpenTopUp}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-neutral-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Top-Up Saldo
                </button>
                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="text-xs text-neutral-300 hover:text-white underline underline-offset-4"
                >
                  Kelola Akun
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onOpenAccount}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-neutral-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                Masuk / Akun Demo
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 4-Column Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <span className="text-xs text-neutral-500 block">Mesin Siap Pakai</span>
          <span className="font-mono text-2xl font-bold text-neutral-900 tabular-nums mt-1 block">
            {availableMachinesCount}
            <span className="text-sm font-normal text-neutral-400">/{machines.length}</span>
          </span>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <span className="text-xs text-neutral-500 block">Siklus Berjalan Anda</span>
          <span className="font-mono text-2xl font-bold text-neutral-900 tabular-nums mt-1 block">
            {myRunningMachines.length}
          </span>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <span className="text-xs text-neutral-500 block">Kurir Aktif</span>
          <span className="font-mono text-2xl font-bold text-neutral-900 tabular-nums mt-1 block">
            {activeCourierCount}
          </span>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <span className="text-xs text-neutral-500 block">Total Transaksi</span>
          <span className="font-mono text-2xl font-bold text-neutral-900 tabular-nums mt-1 block">
            {customerTransactions.length}
          </span>
        </div>
      </section>

      {/* Running Machines Live Monitor (if any) */}
      {myRunningMachines.length > 0 && (
        <section className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-neutral-900">
              Mesin Anda yang Sedang Berjalan
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('mesin')}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800"
            >
              Kelola Mesin
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myRunningMachines.map((machine) => (
              <div
                key={machine.id}
                className="flex items-center justify-between p-4 rounded-lg border border-neutral-200 bg-neutral-50"
              >
                <div>
                  <span className="font-mono text-xs font-semibold text-sky-700">
                    {machine.qrCode}
                  </span>
                  <p className="text-sm font-medium text-neutral-900">
                    {machine.name || machine.qrCode} · {machine.outletName}
                  </p>
                </div>
                <div className="flex items-center gap-2 font-mono text-base font-bold text-neutral-900 tabular-nums">
                  <Timer className="w-4 h-4 text-sky-600" />
                  {formatCountdown(machine.cycleSecondsLeft)}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recent Transactions Preview */}
      <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-neutral-900">
            Aktivitas Transaksi Terakhir
          </h2>
          <button
            type="button"
            onClick={() => setActiveTab('riwayat')}
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800"
          >
            Lihat Semua
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {!activeCustomer ? (
          <div className="p-8 text-center text-sm text-neutral-500">
            Masuk ke akun pelanggan untuk melihat riwayat transaksi Anda.
          </div>
        ) : customerTransactions.length === 0 ? (
          <div className="p-8 text-center text-sm text-neutral-500">
            Belum ada riwayat transaksi untuk akun ini. Lakukan Top-Up saldo atau mulai siklus mesin.
          </div>
        ) : (
          <div className="divide-y divide-neutral-200">
            {customerTransactions.slice(0, 5).map((trx) => {
              const isCredit = trx.type === 'TOPUP';
              return (
                <div
                  key={trx.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-neutral-900 truncate">{trx.description}</p>
                    <p className="text-xs text-neutral-500 tabular-nums">
                      {trx.type} · {formatDateTimeID(trx.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${
                      isCredit ? 'text-emerald-700' : 'text-neutral-900'
                    }`}
                  >
                    {isCredit ? '+' : '-'}
                    {formatRupiah(trx.amount)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
