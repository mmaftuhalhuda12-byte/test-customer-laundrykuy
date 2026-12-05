import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  DoorClosed,
  DoorOpen,
  Play,
  QrCode,
  Timer,
  Wrench,
  XCircle,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { DEFAULT_CYCLE_TARIFF } from '../data/seedData';
import type { Machine } from '../types/laundry';
import { formatCountdown, formatRupiah } from '../utils/format';
import { QrScannerModal } from './QrScannerModal';

interface SelfServiceViewProps {
  onOpenTopUp: () => void;
}

export const SelfServiceView: React.FC<SelfServiceViewProps> = ({ onOpenTopUp }) => {
  const {
    machines,
    activeCustomer,
    toggleMachineDoor,
    startMachineCycle,
  } = usePortal();

  const outlets = useMemo(() => {
    const unique = Array.from(new Set(machines.map((m) => m.outletName)));
    return ['Semua Outlet', ...unique];
  }, [machines]);

  const [selectedOutlet, setSelectedOutlet] = useState<string>('Semua Outlet');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'WASHER' | 'DRYER'>('ALL');
  const [qrInput, setQrInput] = useState<string>('QR-WSH-01');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const filteredMachines = useMemo(() => {
    return machines.filter((m) => {
      const matchOutlet = selectedOutlet === 'Semua Outlet' || m.outletName === selectedOutlet;
      const matchType = typeFilter === 'ALL' || m.type === typeFilter;
      return matchOutlet && matchType;
    });
  }, [machines, selectedOutlet, typeFilter]);

  const matchedMachine: Machine | undefined = useMemo(() => {
    const clean = qrInput.trim().toUpperCase();
    if (!clean) return undefined;
    return machines.find((m) => m.qrCode.toUpperCase() === clean);
  }, [machines, qrInput]);

  const tariff = matchedMachine?.tariff || DEFAULT_CYCLE_TARIFF;
  const isQrValid = Boolean(matchedMachine);
  const isAvailable = matchedMachine?.status === 'AVAILABLE';
  const isDoorClosed = Boolean(matchedMachine?.doorClosed);
  const hasEnoughBalance = Boolean(activeCustomer && activeCustomer.balance >= tariff);
  const canStartCycle = Boolean(
    activeCustomer && isQrValid && isAvailable && isDoorClosed && hasEnoughBalance
  );

  const handleStartCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await startMachineCycle(qrInput);
    setSubmitting(false);
  };

  const renderMachineStatusLabel = (machine: Machine) => {
    switch (machine.status) {
      case 'AVAILABLE':
        return {
          text: 'Tersedia',
          tone: 'text-emerald-700',
          lcdTone: 'text-emerald-400',
        };
      case 'RUNNING':
        return {
          text: 'Sedang Berjalan',
          tone: 'text-sky-700',
          lcdTone: 'text-sky-400',
        };
      case 'DOOR_OPEN':
        return {
          text: 'Pintu Terbuka',
          tone: 'text-amber-700',
          lcdTone: 'text-amber-400',
        };
      case 'MAINTENANCE':
        return {
          text: 'Perawatan',
          tone: 'text-red-700',
          lcdTone: 'text-red-400',
        };
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header & Outlet/Type Filter */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 balance-wrap">
            Layanan Self-Service Mesin Cuci &amp; Pengering
          </h1>
          <p className="text-sm text-neutral-600 mt-1 max-w-2xl">
            Pilih unit atau pindai kode QR pada layar mesin, pastikan sensor pintu tertutup rapat, lalu mulai siklus pencucian langsung dari saldo Anda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter outlet"
            value={selectedOutlet}
            onChange={(e) => setSelectedOutlet(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-neutral-300 rounded-lg text-neutral-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            {outlets.map((outlet) => (
              <option key={outlet} value={outlet}>
                {outlet}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-neutral-200/70 rounded-lg">
            {(
              [
                { id: 'ALL', label: 'Semua' },
                { id: 'WASHER', label: 'Mesin Cuci' },
                { id: 'DRYER', label: 'Pengering' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  typeFilter === tab.id
                    ? 'bg-white text-neutral-900 shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Split: Left Machine Units Grid, Right QR Control & Pre-Flight Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Machine Units */}
        <div className="lg:col-span-7 xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredMachines.length === 0 ? (
            <div className="sm:col-span-2 bg-white border border-neutral-200 rounded-xl p-8 text-center">
              <p className="text-sm text-neutral-600">
                Belum ada unit mesin terdaftar untuk filter outlet ini.
              </p>
            </div>
          ) : (
            filteredMachines.map((machine) => {
              const statusMeta = renderMachineStatusLabel(machine);
              const isSelected = qrInput.trim().toUpperCase() === machine.qrCode.toUpperCase();
              const isRunning = machine.status === 'RUNNING';
              const isMine = activeCustomer && machine.currentCustomerId === activeCustomer.id;
              const unitTariff = machine.tariff || DEFAULT_CYCLE_TARIFF;
              const totalDur = machine.cycleDurationSeconds || (machine.type === 'DRYER' ? 40 : 45);
              const progressPct = isRunning
                ? Math.min(100, Math.max(0, ((totalDur - machine.cycleSecondsLeft) / totalDur) * 100))
                : 0;

              return (
                <div
                  key={machine.id}
                  className={`bg-white rounded-xl border p-5 transition-colors flex flex-col justify-between gap-4 ${
                    isSelected
                      ? 'border-emerald-600 ring-1 ring-emerald-600/20'
                      : 'border-neutral-200 hover:border-neutral-300'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Header Metadata (Unboxed) */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-neutral-500">
                          <span>{machine.outletName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{machine.type === 'WASHER' ? 'Mesin Cuci' : 'Pengering'}</span>
                        </div>
                        <h3 className="text-base font-semibold text-neutral-900 mt-0.5">
                          {machine.name || machine.qrCode}
                        </h3>
                      </div>
                      <span className={`text-xs font-semibold ${statusMeta.tone} whitespace-nowrap`}>
                        {statusMeta.text}
                      </span>
                    </div>

                    {/* Small Machine LCD Display */}
                    <div className="rounded-lg bg-neutral-900 px-3.5 py-2.5 text-neutral-100 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span className="block text-[10px] text-neutral-400 tracking-wide">
                          LAYAR QR UNIT
                        </span>
                        <span className={`font-mono text-sm font-semibold tracking-wider ${statusMeta.lcdTone}`}>
                          {machine.qrCode}
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="block text-[10px] text-neutral-400">
                          {isRunning ? 'SISA WAKTU' : 'TARIF SIKLUS'}
                        </span>
                        <span className="font-mono text-sm font-semibold tabular-nums text-white">
                          {isRunning
                            ? formatCountdown(machine.cycleSecondsLeft)
                            : formatRupiah(unitTariff)}
                        </span>
                      </div>
                    </div>

                    {/* Progress bar when RUNNING */}
                    {isRunning && (
                      <div className="space-y-1">
                        <div className="h-1.5 w-full bg-neutral-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-sky-600 transition-[width] duration-500"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-xs text-neutral-500">
                          <span className="inline-flex items-center gap-1">
                            <Timer className="w-3.5 h-3.5 text-sky-600" />
                            {isMine ? 'Siklus Anda sedang berjalan' : 'Dipakai pelanggan lain'}
                          </span>
                          <span className="font-mono tabular-nums">{machine.cycleSecondsLeft} dtk</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Door Sensor Simulation & Quick Select Actions */}
                  <div className="pt-3 border-t border-neutral-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={isRunning}
                      onClick={() => void toggleMachineDoor(machine.id, !machine.doorClosed)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${
                        machine.doorClosed
                          ? 'bg-neutral-50 border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                          : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                      }`}
                    >
                      {machine.doorClosed ? (
                        <>
                          <DoorClosed className="w-3.5 h-3.5 text-emerald-600" />
                          Pintu Tertutup
                        </>
                      ) : (
                        <>
                          <DoorOpen className="w-3.5 h-3.5 text-amber-600" />
                          Pintu Terbuka
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setQrInput(machine.qrCode)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                        isSelected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
                      }`}
                    >
                      {isSelected ? 'Unit Dipilih' : 'Pilih Unit'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: QR Activation & Validation Panel */}
        <aside className="lg:col-span-5 xl:col-span-4 bg-white border border-neutral-200 rounded-xl p-6 space-y-5 lg:sticky lg:top-24">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">
              Aktivasi Siklus Mesin
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Masukkan atau pindai kode QR pada mesin sebelum menekan mulai
            </p>
          </div>

          <form onSubmit={handleStartCycle} className="space-y-4">
            <div>
              <label htmlFor="qr-code-input" className="block text-xs font-medium text-neutral-700 mb-1.5">
                Kode QR Mesin
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <QrCode
                    className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="qr-code-input"
                    type="text"
                    value={qrInput}
                    onChange={(e) => setQrInput(e.target.value.toUpperCase())}
                    placeholder="Contoh: QR-WSH-01"
                    className="w-full pl-9 pr-3 py-2.5 text-sm font-mono uppercase border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setScannerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-neutral-800 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Camera className="w-4 h-4" />
                  Pindai QR
                </button>
              </div>
            </div>

            {/* Selected Machine Summary */}
            <div className="p-3.5 rounded-lg bg-neutral-50 border border-neutral-200 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-neutral-500 text-xs">Unit Terdeteksi</span>
                <span className="font-medium text-neutral-900">
                  {matchedMachine
                    ? `${matchedMachine.name || matchedMachine.qrCode}`
                    : 'Tidak ditemukan'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-500 text-xs">Outlet</span>
                <span className="text-neutral-800 text-xs">
                  {matchedMachine ? matchedMachine.outletName : '-'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-500 text-xs">Tarif Siklus</span>
                <span className="font-mono font-semibold text-neutral-900 tabular-nums">
                  {formatRupiah(tariff)}
                </span>
              </div>
            </div>

            {/* Door Sensor Quick Control for Matched Machine */}
            {matchedMachine && matchedMachine.status !== 'RUNNING' && (
              <div className="flex items-center justify-between p-3 rounded-lg border border-neutral-200 bg-white">
                <div className="text-xs">
                  <span className="font-medium text-neutral-900 block">
                    Simulasi Sensor Pintu
                  </span>
                  <span className="text-neutral-500">
                    {matchedMachine.doorClosed ? 'Pintu tertutup rapat' : 'Pintu dalam kondisi terbuka'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void toggleMachineDoor(matchedMachine.id, !matchedMachine.doorClosed)
                  }
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-neutral-300 text-neutral-800 hover:bg-neutral-100 transition-colors"
                >
                  {matchedMachine.doorClosed ? 'Buka Pintu' : 'Tutup Pintu'}
                </button>
              </div>
            )}

            {/* 4-Step Validation Checklist */}
            <div className="space-y-2 pt-1">
              <span className="block text-xs font-medium text-neutral-700">
                Pemeriksaan Pra-Siklus
              </span>
              <ul className="space-y-1.5 text-xs">
                <li className="flex items-center gap-2">
                  {isQrValid ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                  )}
                  <span className={isQrValid ? 'text-neutral-700' : 'text-red-700'}>
                    Kode QR valid dan terdaftar
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  {isAvailable ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : matchedMachine?.status === 'MAINTENANCE' ? (
                    <Wrench className="w-4 h-4 text-red-500 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                  )}
                  <span className={isAvailable ? 'text-neutral-700' : 'text-neutral-600'}>
                    {matchedMachine
                      ? matchedMachine.status === 'AVAILABLE'
                        ? 'Status mesin tersedia (AVAILABLE)'
                        : `Status mesin saat ini: ${matchedMachine.status}`
                      : 'Menunggu kode QR yang valid'}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  {isDoorClosed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  )}
                  <span className={isDoorClosed ? 'text-neutral-700' : 'text-amber-800'}>
                    Sensor pintu tertutup (doorClosed: true)
                  </span>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {hasEnoughBalance ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                    )}
                    <span className={hasEnoughBalance ? 'text-neutral-700' : 'text-red-700'}>
                      Saldo mencukupi ({formatRupiah(activeCustomer?.balance || 0)})
                    </span>
                  </div>
                  {!hasEnoughBalance && activeCustomer && (
                    <button
                      type="button"
                      onClick={onOpenTopUp}
                      className="text-emerald-700 hover:text-emerald-800 font-medium underline underline-offset-2 shrink-0"
                    >
                      Top-Up
                    </button>
                  )}
                </li>
              </ul>
            </div>

            <button
              type="submit"
              disabled={!canStartCycle || submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors disabled:bg-neutral-300 disabled:text-neutral-600 disabled:cursor-not-allowed"
            >
              <Play className="w-4 h-4" />
              {submitting
                ? 'Memulai Siklus...'
                : `Mulai Siklus (${formatRupiah(tariff)})`}
            </button>
          </form>
        </aside>
      </div>

      <QrScannerModal
        open={scannerOpen}
        machines={machines}
        onDetected={(detectedQr) => setQrInput(detectedQr)}
        onClose={() => setScannerOpen(false)}
      />
    </div>
  );
};
