import React, { useEffect, useState } from 'react';
import { Cloud, Database, RotateCcw, Sparkles, X } from 'lucide-react';
import {
  FirebaseConfigData,
  parseFirebaseConfigSnippet,
} from '../config/firebaseConfig';
import { usePortal } from '../context/PortalContext';

interface FirebaseConfigModalProps {
  open: boolean;
  onClose: () => void;
}

const EMPTY_FORM: FirebaseConfigData = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
  firestoreDatabaseId: '',
};

export const FirebaseConfigModal: React.FC<FirebaseConfigModalProps> = ({ open, onClose }) => {
  const {
    activeConfig,
    connectionStatus,
    applyFirebaseConfig,
    switchToLocalSimulation,
    reconnectCurrent,
    resetLocalSimulation,
    seedFirestoreDemoData,
    pushToast,
  } = usePortal();

  const [form, setForm] = useState<FirebaseConfigData>(activeConfig || EMPTY_FORM);
  const [snippetInput, setSnippetInput] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(activeConfig || EMPTY_FORM);
      setSnippetInput('');
    }
  }, [open, activeConfig]);

  if (!open) return null;

  const handleParseSnippet = () => {
    const parsed = parseFirebaseConfigSnippet(snippetInput);
    if (!parsed) {
      pushToast(
        'error',
        'Format snippet tidak dikenali. Pastikan memuat apiKey, projectId, dan appId.'
      );
      return;
    }
    setForm(parsed);
    pushToast('info', 'Konfigurasi berhasil diisi otomatis dari snippet.');
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.apiKey.trim() || !form.projectId.trim() || !form.appId.trim()) {
      pushToast('error', 'Field apiKey, projectId, dan appId wajib diisi.');
      return;
    }
    setBusy(true);
    await applyFirebaseConfig({
      apiKey: form.apiKey.trim(),
      authDomain: form.authDomain.trim() || `${form.projectId.trim()}.firebaseapp.com`,
      projectId: form.projectId.trim(),
      storageBucket: form.storageBucket.trim() || `${form.projectId.trim()}.firebasestorage.app`,
      messagingSenderId: form.messagingSenderId.trim(),
      appId: form.appId.trim(),
      firestoreDatabaseId: form.firestoreDatabaseId?.trim() || undefined,
    });
    setBusy(false);
    onClose();
  };

  const handleSeedFirestore = async () => {
    setBusy(true);
    await seedFirestoreDemoData();
    setBusy(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fb-config-modal-title"
    >
      <div className="w-full max-w-2xl bg-white rounded-xl border border-neutral-200 shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
          <div>
            <h2 id="fb-config-modal-title" className="text-lg font-semibold text-neutral-900">
              Pengaturan Koneksi Firebase Firestore
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Hubungkan ke proyek Firebase Admin pusat atau jalankan dalam Mode Simulasi Lokal
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal konfigurasi Firebase"
            className="p-2 text-neutral-500 hover:text-neutral-900 rounded-lg hover:bg-neutral-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Status summary */}
          <div className="p-3.5 rounded-lg border border-neutral-200 bg-neutral-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="text-sm">
              <span className="text-neutral-500 text-xs block">Status Saat Ini</span>
              <span className="font-medium text-neutral-900">{connectionStatus.message}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {connectionStatus.mode === 'connected' && (
                <button
                  type="button"
                  onClick={handleSeedFirestore}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Isi Data Demo ke Firestore
                </button>
              )}
              {connectionStatus.mode === 'error' && (
                <button
                  type="button"
                  onClick={() => void reconnectCurrent()}
                  className="px-3 py-1.5 text-xs font-medium text-neutral-700 bg-white border border-neutral-300 rounded-md hover:bg-neutral-50"
                >
                  Uji Ulang
                </button>
              )}
              {connectionStatus.mode === 'simulation' ? (
                <button
                  type="button"
                  onClick={() => void resetLocalSimulation()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-700 bg-white border border-neutral-300 rounded-md hover:bg-neutral-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Data Simulasi
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void switchToLocalSimulation()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-700 bg-white border border-neutral-300 rounded-md hover:bg-neutral-50"
                >
                  <Database className="w-3.5 h-3.5" />
                  Kembali ke Simulasi Lokal
                </button>
              )}
            </div>
          </div>

          {/* Quick paste snippet */}
          <div className="space-y-2">
            <label htmlFor="fb-snippet" className="block text-xs font-medium text-neutral-700">
              Tempel JSON atau Snippet `firebaseConfig` dari Firebase Console (Opsional)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <textarea
                id="fb-snippet"
                rows={3}
                value={snippetInput}
                onChange={(e) => setSnippetInput(e.target.value)}
                placeholder={'{\n  "apiKey": "...",\n  "projectId": "...",\n  "appId": "..."\n}'}
                className="flex-1 px-3 py-2 text-xs font-mono border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              <button
                type="button"
                onClick={handleParseSnippet}
                className="px-4 py-2 text-xs font-medium text-neutral-800 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors self-start whitespace-nowrap"
              >
                Ekstrak Config
              </button>
            </div>
          </div>

          {/* Form fields */}
          <form onSubmit={handleSaveConfig} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  apiKey <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.apiKey}
                  onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                  placeholder="AIzaSy..."
                  className="w-full px-3 py-2 text-xs font-mono border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  projectId <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.projectId}
                  onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                  placeholder="laundrykuy-cloud"
                  className="w-full px-3 py-2 text-xs font-mono border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  appId <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.appId}
                  onChange={(e) => setForm({ ...form, appId: e.target.value })}
                  placeholder="1:123456:web:abcdef"
                  className="w-full px-3 py-2 text-xs font-mono border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  authDomain
                </label>
                <input
                  type="text"
                  value={form.authDomain}
                  onChange={(e) => setForm({ ...form, authDomain: e.target.value })}
                  placeholder="project-id.firebaseapp.com"
                  className="w-full px-3 py-2 text-xs font-mono border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  storageBucket
                </label>
                <input
                  type="text"
                  value={form.storageBucket}
                  onChange={(e) => setForm({ ...form, storageBucket: e.target.value })}
                  placeholder="project-id.firebasestorage.app"
                  className="w-full px-3 py-2 text-xs font-mono border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  messagingSenderId
                </label>
                <input
                  type="text"
                  value={form.messagingSenderId}
                  onChange={(e) => setForm({ ...form, messagingSenderId: e.target.value })}
                  placeholder="1234567890"
                  className="w-full px-3 py-2 text-xs font-mono border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  firestoreDatabaseId (Kosongkan untuk database default)
                </label>
                <input
                  type="text"
                  value={form.firestoreDatabaseId || ''}
                  onChange={(e) => setForm({ ...form, firestoreDatabaseId: e.target.value })}
                  placeholder="(default)"
                  className="w-full px-3 py-2 text-xs font-mono border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-neutral-100 gap-3">
              <span className="text-xs text-neutral-500">
                Konfigurasi terpusat juga tersedia di <code className="font-mono">src/config/firebaseConfig.ts</code>.
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100 rounded-lg transition-colors"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors disabled:opacity-50"
                >
                  <Cloud className="w-4 h-4" />
                  {busy ? 'Menghubungkan...' : 'Simpan & Hubungkan'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
