import React, { useState } from 'react';
import { Wallet, X } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { formatRupiah } from '../utils/format';

interface TopUpModalProps {
  open: boolean;
  onClose: () => void;
}

const QUICK_AMOUNTS = [25000, 50000, 100000, 200000];

export const TopUpModal: React.FC<TopUpModalProps> = ({ open, onClose }) => {
  const { activeCustomer, topUpBalance } = usePortal();
  const [selectedAmount, setSelectedAmount] = useState<number>(50000);
  const [customInput, setCustomInput] = useState<string>('50000');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const numericAmount = Number(customInput.replace(/\D/g, '')) || 0;

  const handleSelectQuick = (amount: number) => {
    setSelectedAmount(amount);
    setCustomInput(String(amount));
  };

  const handleCustomChange = (val: string) => {
    const digitsOnly = val.replace(/\D/g, '');
    setCustomInput(digitsOnly);
    setSelectedAmount(Number(digitsOnly) || 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCustomer) return;
    setSubmitting(true);
    const res = await topUpBalance(numericAmount);
    setSubmitting(false);
    if (res.ok) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="topup-modal-title"
    >
      <div className="w-full max-w-md bg-white rounded-xl border border-neutral-200 shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
          <div className="flex items-center gap-2.5">
            <Wallet className="w-5 h-5 text-emerald-600" aria-hidden="true" />
            <div>
              <h2 id="topup-modal-title" className="text-lg font-semibold text-neutral-900">
                Top-Up Saldo Dompet
              </h2>
              <p className="text-xs text-neutral-500">
                {activeCustomer ? `${activeCustomer.name} · Saldo ${formatRupiah(activeCustomer.balance)}` : 'Belum ada akun aktif'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal top-up"
            className="p-2 text-neutral-500 hover:text-neutral-900 rounded-lg hover:bg-neutral-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <span className="block text-xs font-medium text-neutral-700 mb-2">
              Pilih Nominal Cepat
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              {QUICK_AMOUNTS.map((amount) => {
                const isSelected = selectedAmount === amount;
                return (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => handleSelectQuick(amount)}
                    className={`py-2.5 px-3 text-sm font-mono font-semibold tabular-nums rounded-lg border transition-colors ${
                      isSelected
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-800'
                        : 'bg-white border-neutral-200 text-neutral-800 hover:bg-neutral-50'
                    }`}
                  >
                    {formatRupiah(amount)}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="custom-topup" className="block text-xs font-medium text-neutral-700 mb-1.5">
              Atau Masukkan Nominal Bebas (Minimal Rp5.000)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono text-neutral-500">
                Rp
              </span>
              <input
                id="custom-topup"
                type="text"
                inputMode="numeric"
                value={customInput}
                onChange={(e) => handleCustomChange(e.target.value)}
                placeholder="50000"
                className="w-full pl-10 pr-4 py-2.5 text-sm font-mono tabular-nums border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              />
            </div>
            <p className="text-xs text-neutral-500 mt-1.5">
              Total yang akan ditambahkan:{' '}
              <span className="font-mono font-semibold text-neutral-900 tabular-nums">
                {formatRupiah(numericAmount)}
              </span>
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-neutral-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100 rounded-lg transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || !activeCustomer || numericAmount < 5000}
              className="px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Memproses...' : 'Konfirmasi Top-Up'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
