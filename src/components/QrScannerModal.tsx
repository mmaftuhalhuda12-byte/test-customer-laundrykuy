import React, { useState } from 'react';
import { Camera, QrCode, ScanLine, X } from 'lucide-react';
import type { Machine } from '../types/laundry';

interface QrScannerModalProps {
  open: boolean;
  machines: Machine[];
  onDetected: (qrCode: string) => void;
  onClose: () => void;
}

export const QrScannerModal: React.FC<QrScannerModalProps> = ({
  open,
  machines,
  onDetected,
  onClose,
}) => {
  const [targetQr, setTargetQr] = useState<string>(machines[0]?.qrCode || 'QR-WSH-01');
  const [scanning, setScanning] = useState(false);

  if (!open) return null;

  const handleCapture = (qrCode: string) => {
    setTargetQr(qrCode);
    setScanning(true);
    window.setTimeout(() => {
      setScanning(false);
      onDetected(qrCode);
      onClose();
    }, 450);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-scanner-title"
    >
      <div className="w-full max-w-lg bg-white rounded-xl border border-neutral-200 shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
          <div className="flex items-center gap-2.5">
            <Camera className="w-5 h-5 text-emerald-600" aria-hidden="true" />
            <div>
              <h2 id="qr-scanner-title" className="text-base font-semibold text-neutral-900">
                Simulasi Pemindai Kamera QR
              </h2>
              <p className="text-xs text-neutral-500">
                Arahkan jendela bidik kamera ke layar LCD mesin untuk membaca kode QR
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemindai QR"
            className="p-2 text-neutral-500 hover:text-neutral-900 rounded-lg hover:bg-neutral-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Simulated Camera Viewfinder */}
          <div className="relative aspect-[16/10] w-full rounded-xl bg-neutral-900 overflow-hidden flex flex-col items-center justify-center p-6 text-center">
            {/* Corner brackets */}
            <div className="relative w-44 h-44 flex flex-col items-center justify-center border border-neutral-700/70 rounded-lg bg-neutral-950/60">
              <span className="absolute -top-0.5 -left-0.5 w-6 h-6 border-t-2 border-l-2 border-emerald-400 rounded-tl" />
              <span className="absolute -top-0.5 -right-0.5 w-6 h-6 border-t-2 border-r-2 border-emerald-400 rounded-tr" />
              <span className="absolute -bottom-0.5 -left-0.5 w-6 h-6 border-b-2 border-l-2 border-emerald-400 rounded-bl" />
              <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 border-b-2 border-r-2 border-emerald-400 rounded-br" />

              <QrCode className="w-16 h-16 text-emerald-400/90 mb-2" aria-hidden="true" />
              <span className="font-mono text-xs text-emerald-300 tracking-wider">
                {scanning ? 'MEMINDAI...' : targetQr}
              </span>

              <div
                className={`absolute inset-x-3 h-0.5 bg-emerald-400/80 transition-transform duration-300 ${
                  scanning ? 'translate-y-12 opacity-100' : '-translate-y-12 opacity-40'
                }`}
              />
            </div>
            <p className="text-xs text-neutral-400 mt-3">
              {scanning
                ? 'Kode QR terdeteksi, memproses unit mesin...'
                : 'Pilih unit mesin di bawah untuk mensimulasikan pemindaian kamera'}
            </p>
          </div>

          {/* Target QR buttons to simulate pointing camera at a physical machine */}
          <div>
            <span className="block text-xs font-medium text-neutral-700 mb-2">
              Arahkan Kamera ke Unit Mesin:
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
              {machines.map((machine) => (
                <button
                  key={machine.id}
                  type="button"
                  disabled={scanning}
                  onClick={() => handleCapture(machine.qrCode)}
                  className="flex flex-col items-start p-2.5 rounded-lg border border-neutral-200 hover:border-emerald-600 hover:bg-emerald-50/60 text-left transition-colors disabled:opacity-50"
                >
                  <span className="font-mono text-xs font-semibold text-neutral-900">
                    {machine.qrCode}
                  </span>
                  <span className="text-[11px] text-neutral-500 truncate w-full">
                    {machine.outletName.replace('Laundrykuy ', '')} ·{' '}
                    {machine.type === 'WASHER' ? 'Cuci' : 'Pengering'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-neutral-100">
            <button
              type="button"
              disabled={scanning}
              onClick={() => handleCapture('QR-INVALID-99')}
              className="text-xs font-medium text-neutral-500 hover:text-neutral-800 underline underline-offset-2"
            >
              Simulasikan QR Tidak Valid
            </button>
            <button
              type="button"
              disabled={scanning}
              onClick={() => handleCapture(targetQr)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors disabled:opacity-50"
            >
              <ScanLine className="w-4 h-4" />
              Pindai Sekarang
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
