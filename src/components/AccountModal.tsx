import React, { useState } from 'react';
import { Check, UserPlus, Users, X } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { formatRupiah } from '../utils/format';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({ open, onClose }) => {
  const { customers, activeCustomer, setActiveCustomerId, registerOrLoginCustomer } = usePortal();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await registerOrLoginCustomer(name, email);
    setSubmitting(false);
    if (res.ok) {
      setName('');
      setEmail('');
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
    >
      <div className="w-full max-w-lg bg-white rounded-xl border border-neutral-200 shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
          <div>
            <h2 id="account-modal-title" className="text-lg font-semibold text-neutral-900">
              Akun Pelanggan Laundrykuy
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Pilih akun demo atau masuk/daftar akun baru pada koleksi customers
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal akun"
            className="p-2 text-neutral-500 hover:text-neutral-900 rounded-lg hover:bg-neutral-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Customer Switcher List */}
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-neutral-900 mb-3">
              <Users className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              <span>Daftar Akun Tersedia</span>
            </div>
            {customers.length === 0 ? (
              <p className="text-sm text-neutral-500 py-4 border border-dashed border-neutral-200 rounded-lg text-center">
                Belum ada data pelanggan di database. Daftarkan akun baru di bawah.
              </p>
            ) : (
              <div className="divide-y divide-neutral-200 border border-neutral-200 rounded-lg overflow-hidden">
                {customers.map((customer) => {
                  const selected = activeCustomer?.id === customer.id;
                  return (
                    <button
                      key={customer.id}
                      type="button"
                      onClick={() => {
                        setActiveCustomerId(customer.id);
                        onClose();
                      }}
                      className={`w-full px-4 py-3 flex items-center justify-between gap-4 text-left transition-colors ${
                        selected
                          ? 'bg-emerald-50/80 hover:bg-emerald-50'
                          : 'bg-white hover:bg-neutral-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-neutral-900 truncate">
                            {customer.name}
                          </span>
                          {selected && (
                            <Check className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                          )}
                        </div>
                        <p className="text-xs text-neutral-500 truncate">{customer.email}</p>
                      </div>
                      <span className="font-mono text-sm font-semibold text-neutral-900 tabular-nums shrink-0">
                        {formatRupiah(customer.balance)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <hr className="border-neutral-200" />

          {/* Login / Register Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
              <UserPlus className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              <span>Masuk dengan Email atau Daftar Akun Baru</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="cust-email" className="block text-xs font-medium text-neutral-700 mb-1">
                  Email Pelanggan
                </label>
                <input
                  id="cust-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>
              <div>
                <label htmlFor="cust-name" className="block text-xs font-medium text-neutral-700 mb-1">
                  Nama Lengkap (untuk akun baru)
                </label>
                <input
                  id="cust-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100 rounded-lg transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors disabled:opacity-50"
              >
                {submitting ? 'Memproses...' : 'Masuk / Daftar'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
