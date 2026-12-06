import React, { useState } from 'react';
import { LogOut, Sparkles, UserCheck, UserPlus, X } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { formatRupiah } from '../utils/format';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({ open, onClose }) => {
  const {
    activeCustomer,
    registerOrLoginCustomer,
    loginDemoCustomer,
    logoutCustomer,
  } = usePortal();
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

  const handleDemoLogin = async () => {
    setSubmitting(true);
    const res = await loginDemoCustomer();
    setSubmitting(false);
    if (res.ok) {
      onClose();
    }
  };

  const handleLogout = () => {
    logoutCustomer();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
    >
      <div className="w-full max-w-md bg-white rounded-xl border border-neutral-200 shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
          <div>
            <h2 id="account-modal-title" className="text-lg font-semibold text-neutral-900">
              {activeCustomer ? 'Akun Pelanggan Aktif' : 'Masuk Akun Laundrykuy'}
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Masuk dengan email Anda, daftar baru, atau gunakan akses akun demo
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

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Active session banner with Logout button */}
          {activeCustomer && (
            <div className="p-4 rounded-lg bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                  <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Sedang Masuk</span>
                </div>
                <p className="text-sm font-semibold text-neutral-900 truncate mt-0.5">
                  {activeCustomer.name}
                </p>
                <p className="text-xs text-neutral-600 truncate">
                  {activeCustomer.email} · Saldo {formatRupiah(activeCustomer.balance)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-800 bg-white border border-neutral-300 hover:bg-neutral-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Keluar Akun
              </button>
            </div>
          )}

          {/* Email Login / Register Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
              <UserPlus className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              <span>Masuk dengan Email atau Daftar Baru</span>
            </div>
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
                Nama Lengkap (diisi jika mendaftar akun baru)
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
            <button
              type="submit"
              disabled={submitting}
              className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors disabled:opacity-50"
            >
              {submitting ? 'Memproses...' : 'Masuk / Daftar Akun'}
            </button>
          </form>

          <hr className="border-neutral-200" />

          {/* Single Demo Account Access Button */}
          <div className="p-4 rounded-lg bg-neutral-50 border border-neutral-200 space-y-2.5">
            <div>
              <span className="text-xs font-semibold text-neutral-900 block">
                Akses Cepat Akun Demo
              </span>
              <span className="text-xs text-neutral-500">
                Masuk langsung menggunakan 1 akun demo siap uji (Nadia Kusuma)
              </span>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={handleDemoLogin}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              Masuk sebagai Akun Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
