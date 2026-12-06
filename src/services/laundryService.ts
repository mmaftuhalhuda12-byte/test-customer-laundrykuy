import { FirebaseApp, deleteApp, initializeApp } from 'firebase/app';
import {
  Firestore,
  collection,
  doc,
  getDocs,
  getDocsFromServer,
  getFirestore,
  limit,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { FirebaseConfigData } from '../config/firebaseConfig';
import {
  DEFAULT_CYCLE_TARIFF,
  DEFAULT_DRYER_SECONDS,
  DEFAULT_WASHER_SECONDS,
  createSeedData,
} from '../data/seedData';
import type {
  ActionResult,
  ConnectionStatus,
  CourierOrder,
  Customer,
  Machine,
  Transaction,
} from '../types/laundry';
import { formatRupiah, normalizeTimestamp } from '../utils/format';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
}

function logFirestoreError(error: unknown, operationType: OperationType, path: string | null): string {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const errInfo: FirestoreErrorInfo = {
    error: rawMessage,
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  if (rawMessage.toLowerCase().includes('permission-denied') || rawMessage.toLowerCase().includes('missing or insufficient permissions')) {
    return 'Akses ditolak oleh Firestore Rules. Periksa aturan keamanan proyek Firebase Anda.';
  }
  if (rawMessage.toLowerCase().includes('client is offline') || rawMessage.toLowerCase().includes('unavailable')) {
    return 'Klien sedang offline atau proyek Firebase tidak terjangkau. Periksa konfigurasi & jaringan.';
  }
  return rawMessage;
}

const SIM_STORAGE_KEY = 'laundrykuy_sim_db_v1';
const SIM_CHANNEL_NAME = 'laundrykuy_sim_sync_v1';

interface SimDatabase {
  customers: Customer[];
  machines: Machine[];
  transactions: Transaction[];
  courierOrders: CourierOrder[];
}

export interface DataSubscribers {
  onCustomers: (items: Customer[]) => void;
  onMachines: (items: Machine[]) => void;
  onTransactions: (items: Transaction[]) => void;
  onCourierOrders: (items: CourierOrder[]) => void;
  onConnection: (status: ConnectionStatus) => void;
}

function readSimDb(): SimDatabase {
  try {
    const raw = localStorage.getItem(SIM_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SimDatabase>;
      if (
        Array.isArray(parsed.customers) &&
        Array.isArray(parsed.machines) &&
        Array.isArray(parsed.transactions) &&
        Array.isArray(parsed.courierOrders)
      ) {
        return parsed as SimDatabase;
      }
    }
  } catch {
    // Re-seed if corrupted
  }
  const seeded = createSeedData();
  localStorage.setItem(SIM_STORAGE_KEY, JSON.stringify(seeded));
  return seeded;
}

function writeSimDb(db: SimDatabase, channel: BroadcastChannel | null): void {
  localStorage.setItem(SIM_STORAGE_KEY, JSON.stringify(db));
  channel?.postMessage({ type: 'SYNC_DB', updatedAt: Date.now() });
}

export class LaundryService {
  private firebaseApp: FirebaseApp | null = null;
  private firestoreDb: Firestore | null = null;
  private activeConfig: FirebaseConfigData | null = null;
  private unsubscribers: Array<() => void> = [];
  private simChannel: BroadcastChannel | null = null;
  private subscribers: DataSubscribers | null = null;
  private storageListener: ((e: StorageEvent) => void) | null = null;

  public async connect(config: FirebaseConfigData | null, subscribers: DataSubscribers): Promise<void> {
    this.disconnect();
    this.subscribers = subscribers;
    this.activeConfig = config;

    if (!config) {
      this.startLocalSimulation(subscribers);
      return;
    }

    subscribers.onConnection({
      mode: 'connecting',
      projectId: config.projectId,
      message: `Menghubungkan ke proyek ${config.projectId}...`,
      lastSyncedAt: null,
    });

    try {
      const appName = `laundrykuy-portal-${Date.now()}`;
      this.firebaseApp = initializeApp(
        {
          apiKey: config.apiKey,
          authDomain: config.authDomain,
          projectId: config.projectId,
          storageBucket: config.storageBucket,
          messagingSenderId: config.messagingSenderId,
          appId: config.appId,
        },
        appName
      );

      this.firestoreDb = config.firestoreDatabaseId
        ? getFirestore(this.firebaseApp, config.firestoreDatabaseId)
        : getFirestore(this.firebaseApp);

      // Test live connection against server
      await getDocsFromServer(query(collection(this.firestoreDb, 'machines'), limit(1)));

      const nowIso = new Date().toISOString();
      subscribers.onConnection({
        mode: 'connected',
        projectId: config.projectId,
        message: `Terhubung ke Cloud Firestore (${config.projectId})`,
        lastSyncedAt: nowIso,
      });

      this.attachFirestoreListeners(this.firestoreDb, config.projectId, subscribers);
    } catch (error) {
      const friendly = logFirestoreError(error, OperationType.GET, 'machines');
      subscribers.onConnection({
        mode: 'error',
        projectId: config.projectId,
        message: friendly,
        lastSyncedAt: null,
      });
    }
  }

  private attachFirestoreListeners(db: Firestore, projectId: string, subscribers: DataSubscribers): void {
    const touchSync = () => {
      subscribers.onConnection({
        mode: 'connected',
        projectId,
        message: `Terhubung ke Cloud Firestore (${projectId})`,
        lastSyncedAt: new Date().toISOString(),
      });
    };

    const unsubCustomers = onSnapshot(
      collection(db, 'customers'),
      (snap) => {
        const list: Customer[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || 'Pelanggan'),
            email: String(data.email || ''),
            balance: Number(data.balance || 0),
            updatedAt: normalizeTimestamp(data.updatedAt),
          };
        });
        subscribers.onCustomers(list);
        touchSync();
      },
      (err) => {
        const msg = logFirestoreError(err, OperationType.LIST, 'customers');
        subscribers.onConnection({ mode: 'error', projectId, message: msg, lastSyncedAt: null });
      }
    );

    const unsubMachines = onSnapshot(
      collection(db, 'machines'),
      (snap) => {
        const list: Machine[] = snap.docs
          .map((d) => {
            const data = d.data();
            const type: Machine['type'] = data.type === 'DRYER' ? 'DRYER' : 'WASHER';
            const defaultDuration = type === 'DRYER' ? DEFAULT_DRYER_SECONDS : DEFAULT_WASHER_SECONDS;
            return {
              id: d.id,
              outletName: String(data.outletName || 'Laundrykuy Pusat'),
              name: data.name ? String(data.name) : undefined,
              type,
              qrCode: String(data.qrCode || d.id),
              doorClosed: Boolean(data.doorClosed),
              status: (data.status as Machine['status']) || 'AVAILABLE',
              cycleSecondsLeft: Number(data.cycleSecondsLeft || 0),
              currentCustomerId: data.currentCustomerId ? String(data.currentCustomerId) : null,
              cycleDurationSeconds: Number(data.cycleDurationSeconds || defaultDuration),
              tariff: Number(data.tariff || DEFAULT_CYCLE_TARIFF),
            };
          })
          .sort((a, b) => a.qrCode.localeCompare(b.qrCode));
        subscribers.onMachines(list);
        touchSync();
      },
      (err) => {
        const msg = logFirestoreError(err, OperationType.LIST, 'machines');
        subscribers.onConnection({ mode: 'error', projectId, message: msg, lastSyncedAt: null });
      }
    );

    const unsubTransactions = onSnapshot(
      collection(db, 'transactions'),
      (snap) => {
        const list: Transaction[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              customerId: String(data.customerId || ''),
              customerName: data.customerName ? String(data.customerName) : undefined,
              type: (data.type as Transaction['type']) || 'TOPUP',
              amount: Number(data.amount || 0),
              status: 'SUCCESS' as const,
              description: String(data.description || ''),
              machineId: data.machineId ? String(data.machineId) : undefined,
              qrCode: data.qrCode ? String(data.qrCode) : undefined,
              orderId: data.orderId ? String(data.orderId) : undefined,
              createdAt: normalizeTimestamp(data.createdAt),
            };
          })
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        subscribers.onTransactions(list);
        touchSync();
      },
      (err) => {
        const msg = logFirestoreError(err, OperationType.LIST, 'transactions');
        subscribers.onConnection({ mode: 'error', projectId, message: msg, lastSyncedAt: null });
      }
    );

    const unsubOrders = onSnapshot(
      collection(db, 'courierOrders'),
      (snap) => {
        const list: CourierOrder[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              orderId: String(data.orderId || d.id),
              customerId: String(data.customerId || ''),
              customerName: String(data.customerName || ''),
              outletName: String(data.outletName || ''),
              address: String(data.address || ''),
              estimatedWeight: String(data.estimatedWeight || ''),
              notes: data.notes ? String(data.notes) : undefined,
              fee: Number(data.fee || 0),
              isPaid: Boolean(data.isPaid ?? true),
              status: (data.status as CourierOrder['status']) || 'MENUNGGU_KURIR',
              createdAt: normalizeTimestamp(data.createdAt),
            };
          })
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        subscribers.onCourierOrders(list);
        touchSync();
      },
      (err) => {
        const msg = logFirestoreError(err, OperationType.LIST, 'courierOrders');
        subscribers.onConnection({ mode: 'error', projectId, message: msg, lastSyncedAt: null });
      }
    );

    this.unsubscribers.push(unsubCustomers, unsubMachines, unsubTransactions, unsubOrders);
  }

  private startLocalSimulation(subscribers: DataSubscribers): void {
    const emit = () => {
      const db = readSimDb();
      subscribers.onCustomers(db.customers);
      subscribers.onMachines([...db.machines].sort((a, b) => a.qrCode.localeCompare(b.qrCode)));
      subscribers.onTransactions(
        [...db.transactions].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      );
      subscribers.onCourierOrders(
        [...db.courierOrders].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      );
      subscribers.onConnection({
        mode: 'simulation',
        projectId: null,
        message: 'Mode Simulasi Lokal aktif (sinkron antar tab browser)',
        lastSyncedAt: new Date().toISOString(),
      });
    };

    emit();

    if (typeof BroadcastChannel !== 'undefined') {
      this.simChannel = new BroadcastChannel(SIM_CHANNEL_NAME);
      this.simChannel.onmessage = () => emit();
    }

    this.storageListener = (event: StorageEvent) => {
      if (event.key === SIM_STORAGE_KEY) {
        emit();
      }
    };
    window.addEventListener('storage', this.storageListener);
  }

  public disconnect(): void {
    this.unsubscribers.forEach((fn) => fn());
    this.unsubscribers = [];
    if (this.simChannel) {
      this.simChannel.close();
      this.simChannel = null;
    }
    if (this.storageListener) {
      window.removeEventListener('storage', this.storageListener);
      this.storageListener = null;
    }
    if (this.firebaseApp) {
      const appToDelete = this.firebaseApp;
      this.firebaseApp = null;
      this.firestoreDb = null;
      void deleteApp(appToDelete).catch(() => undefined);
    }
  }

  public isFirestoreActive(): boolean {
    return Boolean(this.firestoreDb && this.activeConfig);
  }

  private emitSimSnapshot(): void {
    if (!this.subscribers) return;
    const db = readSimDb();
    this.subscribers.onCustomers(db.customers);
    this.subscribers.onMachines([...db.machines].sort((a, b) => a.qrCode.localeCompare(b.qrCode)));
    this.subscribers.onTransactions(
      [...db.transactions].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    );
    this.subscribers.onCourierOrders(
      [...db.courierOrders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    );
  }

  public async resetLocalSimulation(): Promise<ActionResult> {
    const seeded = createSeedData();
    writeSimDb(seeded, this.simChannel);
    this.emitSimSnapshot();
    return { ok: true, message: 'Data simulasi lokal berhasil direset ke kondisi awal.' };
  }

  public async seedFirestoreDemoData(): Promise<ActionResult> {
    if (!this.firestoreDb) {
      return { ok: false, message: 'Firestore belum terhubung.' };
    }
    try {
      const seeded = createSeedData();
      const batch = writeBatch(this.firestoreDb);
      const existingMachines = await getDocs(collection(this.firestoreDb, 'machines'));
      if (existingMachines.empty) {
        for (const m of seeded.machines) {
          batch.set(doc(this.firestoreDb, 'machines', m.id), {
            outletName: m.outletName,
            name: m.name || m.qrCode,
            type: m.type,
            qrCode: m.qrCode,
            doorClosed: m.doorClosed,
            status: m.status,
            cycleSecondsLeft: m.cycleSecondsLeft,
            currentCustomerId: m.currentCustomerId,
            cycleDurationSeconds: m.cycleDurationSeconds || DEFAULT_WASHER_SECONDS,
            tariff: m.tariff || DEFAULT_CYCLE_TARIFF,
          });
        }
      }
      const existingCustomers = await getDocs(collection(this.firestoreDb, 'customers'));
      if (existingCustomers.empty) {
        for (const c of seeded.customers) {
          batch.set(doc(this.firestoreDb, 'customers', c.id), {
            name: c.name,
            email: c.email,
            balance: c.balance,
            updatedAt: c.updatedAt,
          });
        }
      }
      await batch.commit();
      return {
        ok: true,
        message: 'Data awal mesin dan pelanggan demo berhasil disinkronkan ke Cloud Firestore.',
      };
    } catch (error) {
      return {
        ok: false,
        message: logFirestoreError(error, OperationType.WRITE, 'machines'),
      };
    }
  }

  public async registerOrLoginCustomer(name: string, email: string): Promise<ActionResult<Customer>> {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { ok: false, message: 'Masukkan alamat email yang valid.' };
    }

    const nowIso = new Date().toISOString();

    if (this.firestoreDb) {
      try {
        const snap = await getDocs(collection(this.firestoreDb, 'customers'));
        const existingDoc = snap.docs.find(
          (d) => String(d.data().email || '').toLowerCase() === cleanEmail
        );
        if (existingDoc) {
          const data = existingDoc.data();
          const customer: Customer = {
            id: existingDoc.id,
            name: String(data.name || cleanName || 'Pelanggan'),
            email: String(data.email || cleanEmail),
            balance: Number(data.balance || 0),
            updatedAt: normalizeTimestamp(data.updatedAt),
          };
          return { ok: true, message: `Masuk sebagai ${customer.name}.`, data: customer };
        }

        if (!cleanName) {
          return { ok: false, message: 'Email belum terdaftar. Isi nama lengkap untuk mendaftar akun baru.' };
        }

        const newDocRef = doc(collection(this.firestoreDb, 'customers'));
        const payload = {
          name: cleanName,
          email: cleanEmail,
          balance: 0,
          updatedAt: nowIso,
        };
        await setDoc(newDocRef, payload);
        return {
          ok: true,
          message: `Akun baru ${cleanName} berhasil dibuat di Cloud Firestore.`,
          data: { id: newDocRef.id, ...payload },
        };
      } catch (error) {
        return { ok: false, message: logFirestoreError(error, OperationType.WRITE, 'customers') };
      }
    }

    const db = readSimDb();
    const found = db.customers.find((c) => c.email.toLowerCase() === cleanEmail);
    if (found) {
      return { ok: true, message: `Masuk sebagai ${found.name}.`, data: found };
    }
    if (!cleanName) {
      return { ok: false, message: 'Email belum terdaftar. Isi nama lengkap untuk mendaftar akun baru.' };
    }

    const created: Customer = {
      id: `cust-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      balance: 0,
      updatedAt: nowIso,
    };
    db.customers = [created, ...db.customers];
    writeSimDb(db, this.simChannel);
    this.emitSimSnapshot();
    return { ok: true, message: `Akun pelanggan ${cleanName} berhasil didaftarkan.`, data: created };
  }

  public async loginDemoCustomer(): Promise<ActionResult<Customer>> {
    const demoEmail = 'nadia.kusuma@mail.id';
    const demoName = 'Nadia Kusuma';
    const demoInitialBalance = 125000;
    const nowIso = new Date().toISOString();

    if (this.firestoreDb) {
      try {
        const snap = await getDocs(collection(this.firestoreDb, 'customers'));
        const existingDoc = snap.docs.find(
          (d) => String(d.data().email || '').toLowerCase() === demoEmail
        );
        if (existingDoc) {
          const data = existingDoc.data();
          const customer: Customer = {
            id: existingDoc.id,
            name: String(data.name || demoName),
            email: String(data.email || demoEmail),
            balance: Number(data.balance || 0),
            updatedAt: normalizeTimestamp(data.updatedAt),
          };
          return { ok: true, message: `Masuk ke akun demo ${customer.name}.`, data: customer };
        }

        const demoRef = doc(this.firestoreDb, 'customers', 'cust-nadia');
        const payload = {
          name: demoName,
          email: demoEmail,
          balance: demoInitialBalance,
          updatedAt: nowIso,
        };
        await setDoc(demoRef, payload);
        return {
          ok: true,
          message: `Masuk ke akun demo ${demoName}.`,
          data: { id: demoRef.id, ...payload },
        };
      } catch (error) {
        return { ok: false, message: logFirestoreError(error, OperationType.WRITE, 'customers') };
      }
    }

    const db = readSimDb();
    let found = db.customers.find((c) => c.email.toLowerCase() === demoEmail);
    if (!found) {
      found = {
        id: 'cust-nadia',
        name: demoName,
        email: demoEmail,
        balance: demoInitialBalance,
        updatedAt: nowIso,
      };
      db.customers = [found, ...db.customers];
      writeSimDb(db, this.simChannel);
      this.emitSimSnapshot();
    }
    return { ok: true, message: `Masuk ke akun demo ${found.name}.`, data: found };
  }

  public async topUpBalance(customerId: string, amount: number): Promise<ActionResult> {
    if (!Number.isFinite(amount) || amount < 5000) {
      return { ok: false, message: 'Nominal top-up minimal Rp5.000.' };
    }

    const nowIso = new Date().toISOString();

    if (this.firestoreDb) {
      const db = this.firestoreDb;
      try {
        await runTransaction(db, async (tx) => {
          const customerRef = doc(db, 'customers', customerId);
          const customerSnap = await tx.get(customerRef);
          if (!customerSnap.exists()) {
            throw new Error('Dokumen pelanggan tidak ditemukan di Firestore.');
          }
          const currentData = customerSnap.data();
          const newBalance = Number(currentData.balance || 0) + amount;
          tx.update(customerRef, {
            balance: newBalance,
            updatedAt: nowIso,
          });
          const trxRef = doc(collection(db, 'transactions'));
          tx.set(trxRef, {
            customerId,
            customerName: String(currentData.name || ''),
            type: 'TOPUP',
            amount,
            status: 'SUCCESS',
            description: `Top-up saldo dompet Laundrykuy (${formatRupiah(amount)})`,
            createdAt: nowIso,
          });
        });
        return { ok: true, message: `Top-up ${formatRupiah(amount)} berhasil ditambahkan ke saldo.` };
      } catch (error) {
        return { ok: false, message: logFirestoreError(error, OperationType.WRITE, `customers/${customerId}`) };
      }
    }

    const db = readSimDb();
    const target = db.customers.find((c) => c.id === customerId);
    if (!target) {
      return { ok: false, message: 'Pelanggan tidak ditemukan.' };
    }
    target.balance += amount;
    target.updatedAt = nowIso;
    db.transactions.unshift({
      id: `trx-${Date.now()}`,
      customerId: target.id,
      customerName: target.name,
      type: 'TOPUP',
      amount,
      status: 'SUCCESS',
      description: `Top-up saldo dompet Laundrykuy (${formatRupiah(amount)})`,
      createdAt: nowIso,
    });
    writeSimDb(db, this.simChannel);
    this.emitSimSnapshot();
    return { ok: true, message: `Top-up ${formatRupiah(amount)} berhasil ditambahkan ke saldo.` };
  }

  public async setMachineDoorSensor(machineId: string, doorClosed: boolean): Promise<ActionResult> {
    if (this.firestoreDb) {
      const db = this.firestoreDb;
      try {
        await runTransaction(db, async (tx) => {
          const machineRef = doc(db, 'machines', machineId);
          const snap = await tx.get(machineRef);
          if (!snap.exists()) throw new Error('Unit mesin tidak ditemukan.');
          const data = snap.data();
          if (data.status === 'RUNNING') {
            throw new Error('Pintu terkunci otomatis selama siklus mesin sedang berjalan.');
          }
          const nextStatus =
            data.status === 'MAINTENANCE'
              ? 'MAINTENANCE'
              : doorClosed
                ? 'AVAILABLE'
                : 'DOOR_OPEN';
          tx.update(machineRef, {
            doorClosed,
            status: nextStatus,
          });
        });
        return {
          ok: true,
          message: doorClosed
            ? 'Sensor pintu mendeteksi pintu tertutup rapat.'
            : 'Sensor pintu mendeteksi pintu terbuka.',
        };
      } catch (error) {
        return { ok: false, message: logFirestoreError(error, OperationType.UPDATE, `machines/${machineId}`) };
      }
    }

    const db = readSimDb();
    const machine = db.machines.find((m) => m.id === machineId);
    if (!machine) return { ok: false, message: 'Unit mesin tidak ditemukan.' };
    if (machine.status === 'RUNNING') {
      return { ok: false, message: 'Pintu terkunci otomatis selama siklus mesin sedang berjalan.' };
    }
    machine.doorClosed = doorClosed;
    if (machine.status !== 'MAINTENANCE') {
      machine.status = doorClosed ? 'AVAILABLE' : 'DOOR_OPEN';
    }
    writeSimDb(db, this.simChannel);
    this.emitSimSnapshot();
    return {
      ok: true,
      message: doorClosed
        ? 'Sensor pintu mendeteksi pintu tertutup rapat.'
        : 'Sensor pintu mendeteksi pintu terbuka.',
    };
  }

  public async startMachineCycle(
    customerId: string,
    qrInput: string,
    allMachines: Machine[]
  ): Promise<ActionResult> {
    const cleanQr = qrInput.trim().toUpperCase();
    if (!cleanQr) {
      return { ok: false, message: 'Masukkan atau pindai kode QR mesin terlebih dahulu.' };
    }

    const matched = allMachines.find((m) => m.qrCode.toUpperCase() === cleanQr);
    if (!matched) {
      return { ok: false, message: `Kode QR "${cleanQr}" tidak terdaftar pada sistem mesin.` };
    }

    const tariff = matched.tariff || DEFAULT_CYCLE_TARIFF;
    const duration =
      matched.cycleDurationSeconds ||
      (matched.type === 'DRYER' ? DEFAULT_DRYER_SECONDS : DEFAULT_WASHER_SECONDS);
    const nowIso = new Date().toISOString();

    if (this.firestoreDb) {
      const db = this.firestoreDb;
      try {
        await runTransaction(db, async (tx) => {
          const customerRef = doc(db, 'customers', customerId);
          const machineRef = doc(db, 'machines', matched.id);
          const [custSnap, machSnap] = await Promise.all([tx.get(customerRef), tx.get(machineRef)]);
          if (!custSnap.exists()) throw new Error('Akun pelanggan tidak ditemukan.');
          if (!machSnap.exists()) throw new Error('Unit mesin tidak ditemukan.');

          const custData = custSnap.data();
          const machData = machSnap.data();
          const machTariff = Number(machData.tariff || tariff);

          if (machData.status === 'MAINTENANCE') {
            throw new Error(`Unit ${cleanQr} sedang dalam pemeliharaan teknisi.`);
          }
          if (machData.status === 'RUNNING') {
            throw new Error(`Unit ${cleanQr} sedang digunakan oleh pelanggan lain.`);
          }
          if (!machData.doorClosed || machData.status === 'DOOR_OPEN') {
            throw new Error(`Pintu unit ${cleanQr} masih terbuka. Tutup pintu sebelum memulai siklus.`);
          }
          if (machData.status !== 'AVAILABLE') {
            throw new Error(`Unit ${cleanQr} belum tersedia (${machData.status}).`);
          }
          if (Number(custData.balance || 0) < machTariff) {
            throw new Error(
              `Saldo tidak mencukupi. Dibutuhkan ${formatRupiah(machTariff)}, saldo Anda ${formatRupiah(Number(custData.balance || 0))}.`
            );
          }

          tx.update(customerRef, {
            balance: Number(custData.balance || 0) - machTariff,
            updatedAt: nowIso,
          });
          tx.update(machineRef, {
            status: 'RUNNING',
            cycleSecondsLeft: duration,
            currentCustomerId: customerId,
          });

          const trxRef = doc(collection(db, 'transactions'));
          const label = machData.type === 'DRYER' ? 'Mesin Pengering' : 'Mesin Cuci';
          tx.set(trxRef, {
            customerId,
            customerName: String(custData.name || ''),
            type: 'MACHINE_CYCLE',
            amount: machTariff,
            status: 'SUCCESS',
            description: `Siklus ${label} ${cleanQr} (${machData.outletName})`,
            machineId: matched.id,
            qrCode: cleanQr,
            createdAt: nowIso,
          });
        });

        return {
          ok: true,
          message: `Siklus ${matched.type === 'DRYER' ? 'pengering' : 'cuci'} ${cleanQr} dimulai!`,
        };
      } catch (error) {
        return { ok: false, message: logFirestoreError(error, OperationType.WRITE, `machines/${matched.id}`) };
      }
    }

    const db = readSimDb();
    const customer = db.customers.find((c) => c.id === customerId);
    const machine = db.machines.find((m) => m.id === matched.id);
    if (!customer) return { ok: false, message: 'Akun pelanggan tidak ditemukan.' };
    if (!machine) return { ok: false, message: 'Unit mesin tidak ditemukan.' };
    if (machine.status === 'MAINTENANCE') {
      return { ok: false, message: `Unit ${cleanQr} sedang dalam pemeliharaan teknisi.` };
    }
    if (machine.status === 'RUNNING') {
      return { ok: false, message: `Unit ${cleanQr} sedang berjalan.` };
    }
    if (!machine.doorClosed || machine.status === 'DOOR_OPEN') {
      return { ok: false, message: `Pintu unit ${cleanQr} masih terbuka. Tutup pintu terlebih dahulu.` };
    }
    if (machine.status !== 'AVAILABLE') {
      return { ok: false, message: `Unit ${cleanQr} tidak tersedia.` };
    }
    if (customer.balance < tariff) {
      return {
        ok: false,
        message: `Saldo tidak cukup. Dibutuhkan ${formatRupiah(tariff)}, saldo aktif ${formatRupiah(customer.balance)}.`,
      };
    }

    customer.balance -= tariff;
    customer.updatedAt = nowIso;
    machine.status = 'RUNNING';
    machine.cycleSecondsLeft = duration;
    machine.currentCustomerId = customer.id;

    const label = machine.type === 'DRYER' ? 'Mesin Pengering' : 'Mesin Cuci';
    db.transactions.unshift({
      id: `trx-${Date.now()}`,
      customerId: customer.id,
      customerName: customer.name,
      type: 'MACHINE_CYCLE',
      amount: tariff,
      status: 'SUCCESS',
      description: `Siklus ${label} ${cleanQr} (${machine.outletName})`,
      machineId: machine.id,
      qrCode: cleanQr,
      createdAt: nowIso,
    });

    writeSimDb(db, this.simChannel);
    this.emitSimSnapshot();
    return {
      ok: true,
      message: `Siklus ${label.toLowerCase()} ${cleanQr} berhasil dimulai!`,
    };
  }

  public async updateMachineCycleTick(machineId: string, nextSecondsLeft: number, doorClosed: boolean): Promise<void> {
    const completed = nextSecondsLeft <= 0;
    const payload = completed
      ? {
          cycleSecondsLeft: 0,
          status: doorClosed ? 'AVAILABLE' : 'DOOR_OPEN',
          currentCustomerId: null,
        }
      : {
          cycleSecondsLeft: nextSecondsLeft,
        };

    if (this.firestoreDb) {
      try {
        await updateDoc(doc(this.firestoreDb, 'machines', machineId), payload);
      } catch (err) {
        logFirestoreError(err, OperationType.UPDATE, `machines/${machineId}`);
      }
      return;
    }

    const db = readSimDb();
    const machine = db.machines.find((m) => m.id === machineId);
    if (!machine || machine.status !== 'RUNNING') return;
    if (completed) {
      machine.cycleSecondsLeft = 0;
      machine.status = machine.doorClosed ? 'AVAILABLE' : 'DOOR_OPEN';
      machine.currentCustomerId = null;
    } else {
      machine.cycleSecondsLeft = nextSecondsLeft;
    }
    writeSimDb(db, this.simChannel);
    this.emitSimSnapshot();
  }

  public async createCourierOrder(input: {
    customerId: string;
    outletName: string;
    address: string;
    estimatedWeight: string;
    notes?: string;
    fee: number;
  }): Promise<ActionResult<CourierOrder>> {
    const cleanAddress = input.address.trim();
    if (cleanAddress.length < 8) {
      return { ok: false, message: 'Masukkan alamat jemput/antar yang lengkap (minimal 8 karakter).' };
    }
    if (!input.outletName) {
      return { ok: false, message: 'Pilih outlet Laundrykuy terdekat.' };
    }

    const nowIso = new Date().toISOString();
    const orderCode = `KUR-${Math.floor(1000 + Math.random() * 9000)}`;

    if (this.firestoreDb) {
      const db = this.firestoreDb;
      try {
        let createdOrder: CourierOrder | undefined;
        await runTransaction(db, async (tx) => {
          const customerRef = doc(db, 'customers', input.customerId);
          const custSnap = await tx.get(customerRef);
          if (!custSnap.exists()) throw new Error('Akun pelanggan tidak ditemukan.');
          const custData = custSnap.data();
          const currentBalance = Number(custData.balance || 0);
          if (currentBalance < input.fee) {
            throw new Error(
              `Saldo tidak mencukupi. Biaya kurir ${formatRupiah(input.fee)}, saldo Anda ${formatRupiah(currentBalance)}.`
            );
          }

          tx.update(customerRef, {
            balance: currentBalance - input.fee,
            updatedAt: nowIso,
          });

          const orderRef = doc(collection(db, 'courierOrders'));
          const orderPayload = {
            orderId: orderCode,
            customerId: input.customerId,
            customerName: String(custData.name || 'Pelanggan'),
            outletName: input.outletName,
            address: cleanAddress,
            estimatedWeight: input.estimatedWeight,
            notes: input.notes?.trim() || '',
            fee: input.fee,
            isPaid: true,
            status: 'MENUNGGU_KURIR' as const,
            createdAt: nowIso,
          };
          tx.set(orderRef, orderPayload);
          createdOrder = { id: orderRef.id, ...orderPayload };

          const trxRef = doc(collection(db, 'transactions'));
          tx.set(trxRef, {
            customerId: input.customerId,
            customerName: String(custData.name || 'Pelanggan'),
            type: 'COURIER_ORDER',
            amount: input.fee,
            status: 'SUCCESS',
            description: `Kurir antar-jemput ${orderCode} (${input.outletName})`,
            orderId: orderCode,
            createdAt: nowIso,
          });
        });

        return {
          ok: true,
          message: `Pesanan kurir ${orderCode} berhasil dibayar & dibuat!`,
          data: createdOrder,
        };
      } catch (error) {
        return { ok: false, message: logFirestoreError(error, OperationType.WRITE, 'courierOrders') };
      }
    }

    const db = readSimDb();
    const customer = db.customers.find((c) => c.id === input.customerId);
    if (!customer) return { ok: false, message: 'Akun pelanggan tidak ditemukan.' };
    if (customer.balance < input.fee) {
      return {
        ok: false,
        message: `Saldo tidak mencukupi. Biaya kurir ${formatRupiah(input.fee)}, saldo aktif ${formatRupiah(customer.balance)}.`,
      };
    }

    customer.balance -= input.fee;
    customer.updatedAt = nowIso;

    const newOrder: CourierOrder = {
      id: `order-${Date.now()}`,
      orderId: orderCode,
      customerId: customer.id,
      customerName: customer.name,
      outletName: input.outletName,
      address: cleanAddress,
      estimatedWeight: input.estimatedWeight,
      notes: input.notes?.trim() || '',
      fee: input.fee,
      isPaid: true,
      status: 'MENUNGGU_KURIR',
      createdAt: nowIso,
    };

    db.courierOrders.unshift(newOrder);
    db.transactions.unshift({
      id: `trx-${Date.now()}`,
      customerId: customer.id,
      customerName: customer.name,
      type: 'COURIER_ORDER',
      amount: input.fee,
      status: 'SUCCESS',
      description: `Kurir antar-jemput ${orderCode} (${input.outletName})`,
      orderId: orderCode,
      createdAt: nowIso,
    });

    writeSimDb(db, this.simChannel);
    this.emitSimSnapshot();

    return {
      ok: true,
      message: `Pesanan kurir ${orderCode} berhasil dibayar & dibuat!`,
      data: newOrder,
    };
  }
}

export const laundryService = new LaundryService();
