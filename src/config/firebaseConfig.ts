/**
 * Konfigurasi Firebase Terpusat untuk Laundrykuy - Customer Portal.
 *
 * Anda dapat mengisi nilai DEFAULT_FIREBASE_CONFIG di bawah ini secara langsung
 * (atau melalui variabel lingkungan VITE_FIREBASE_*), ATAU menempelkannya lewat
 * modal "Pengaturan Firebase" di antarmuka web saat melakukan pengujian bersama
 * website Admin.
 *
 * Jika konfigurasi belum diisi, aplikasi otomatis berjalan pada Mode Simulasi Lokal.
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

const STORAGE_KEY = 'laundrykuy_firebase_config_v1';

export function isFirebaseConfigValid(config: Partial<FirebaseConfigData> | null | undefined): config is FirebaseConfigData {
  if (!config) return false;
  return Boolean(
    config.apiKey?.trim() &&
    config.projectId?.trim() &&
    config.appId?.trim()
  );
}

export function loadActiveFirebaseConfig(): FirebaseConfigData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<FirebaseConfigData>;
      if (isFirebaseConfigValid(parsed)) {
        return {
          apiKey: parsed.apiKey.trim(),
          authDomain: (parsed.authDomain || `${parsed.projectId}.firebaseapp.com`).trim(),
          projectId: parsed.projectId.trim(),
          storageBucket: (parsed.storageBucket || `${parsed.projectId}.firebasestorage.app`).trim(),
          messagingSenderId: (parsed.messagingSenderId || '').trim(),
          appId: parsed.appId.trim(),
          firestoreDatabaseId: parsed.firestoreDatabaseId?.trim() || undefined,
        };
      }
    }
  } catch {
    // Ignore malformed localStorage entry
  }

  if (isFirebaseConfigValid(DEFAULT_FIREBASE_CONFIG)) {
    return DEFAULT_FIREBASE_CONFIG;
  }

  return null;
}

export function saveFirebaseConfigOverride(config: FirebaseConfigData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export function clearFirebaseConfigOverride(): void {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Mengurai input JSON murni maupun potongan objek JS dari Firebase Console
 * (contoh: `const firebaseConfig = { apiKey: "...", ... };`).
 */
export function parseFirebaseConfigSnippet(rawInput: string): FirebaseConfigData | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  // Attempt strict JSON parse first
  try {
    const direct = JSON.parse(trimmed) as Partial<FirebaseConfigData>;
    if (isFirebaseConfigValid(direct)) {
      return {
        apiKey: direct.apiKey.trim(),
        authDomain: (direct.authDomain || `${direct.projectId}.firebaseapp.com`).trim(),
        projectId: direct.projectId.trim(),
        storageBucket: (direct.storageBucket || '').trim(),
        messagingSenderId: (direct.messagingSenderId || '').trim(),
        appId: direct.appId.trim(),
        firestoreDatabaseId: direct.firestoreDatabaseId?.trim() || undefined,
      };
    }
  } catch {
    // Fall through to JS object literal extraction
  }

  // Extract key-value pairs from JS object snippet
  const extractField = (key: string): string => {
    const regex = new RegExp(`["']?${key}["']?\\s*:\\s*["']([^"']+)["']`, 'i');
    const match = trimmed.match(regex);
    return match ? match[1].trim() : '';
  };

  const apiKey = extractField('apiKey');
  const projectId = extractField('projectId');
  const appId = extractField('appId');

  if (!apiKey || !projectId || !appId) {
    return null;
  }

  return {
    apiKey,
    authDomain: extractField('authDomain') || `${projectId}.firebaseapp.com`,
    projectId,
    storageBucket: extractField('storageBucket') || `${projectId}.firebasestorage.app`,
    messagingSenderId: extractField('messagingSenderId'),
    appId,
    firestoreDatabaseId: extractField('firestoreDatabaseId') || undefined,
  };
}
