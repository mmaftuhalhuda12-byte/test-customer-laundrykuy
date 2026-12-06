/**
 * Konfigurasi Firebase Terpusat untuk Laundrykuy - Customer Portal.
 * Mengambil konfigurasi langsung dari DEFAULT_FIREBASE_CONFIG atau variabel lingkungan VITE_FIREBASE_*.
 */

export interface FirebaseConfigData {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId?: string;
}

export const DEFAULT_FIREBASE_CONFIG: FirebaseConfigData = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAp8eS8YGgpZ7SpN-yQhVrWNAvuYmEktIY',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'laundrykuy-test.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'laundrykuy-test',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'laundrykuy-test.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '1069390931320',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:1069390931320:web:2136c96a12dccf8734148d',
  firestoreDatabaseId: import.meta.env.VITE_FIREBASE_DATABASE_ID || '',
};

export function isFirebaseConfigValid(config: Partial<FirebaseConfigData> | null | undefined): config is FirebaseConfigData {
  if (!config) return false;
  return Boolean(
    config.apiKey?.trim() &&
    config.projectId?.trim() &&
    config.appId?.trim()
  );
}

export function loadActiveFirebaseConfig(): FirebaseConfigData | null {
  if (isFirebaseConfigValid(DEFAULT_FIREBASE_CONFIG)) {
    return {
      ...DEFAULT_FIREBASE_CONFIG,
      firestoreDatabaseId: DEFAULT_FIREBASE_CONFIG.firestoreDatabaseId?.trim() || undefined,
    };
  }
  return null;
}
