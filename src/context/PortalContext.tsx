import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  FirebaseConfigData,
  clearFirebaseConfigOverride,
  loadActiveFirebaseConfig,
  saveFirebaseConfigOverride,
} from '../config/firebaseConfig';
import { laundryService } from '../services/laundryService';
import type {
  ActionResult,
  ConnectionStatus,
  CourierOrder,
  Customer,
  Machine,
  Transaction,
} from '../types/laundry';

export type PortalTab = 'ringkasan' | 'mesin' | 'kurir' | 'riwayat';

interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}

interface PortalContextValue {
  activeTab: PortalTab;
  setActiveTab: (tab: PortalTab) => void;
  customers: Customer[];
  activeCustomer: Customer | null;
  setActiveCustomerId: (id: string) => void;
  machines: Machine[];
  transactions: Transaction[];
  courierOrders: CourierOrder[];
  customerTransactions: Transaction[];
  customerCourierOrders: CourierOrder[];
  connectionStatus: ConnectionStatus;
  activeConfig: FirebaseConfigData | null;
  toasts: ToastMessage[];
  pushToast: (tone: ToastMessage['tone'], text: string) => void;
  dismissToast: (id: string) => void;
  applyFirebaseConfig: (config: FirebaseConfigData) => Promise<void>;
  switchToLocalSimulation: () => Promise<void>;
  reconnectCurrent: () => Promise<void>;
  resetLocalSimulation: () => Promise<ActionResult>;
  seedFirestoreDemoData: () => Promise<ActionResult>;
  registerOrLoginCustomer: (name: string, email: string) => Promise<ActionResult<Customer>>;
  topUpBalance: (amount: number) => Promise<ActionResult>;
  toggleMachineDoor: (machineId: string, doorClosed: boolean) => Promise<ActionResult>;
  startMachineCycle: (qrCode: string) => Promise<ActionResult>;
  createCourierOrder: (input: {
    outletName: string;
    address: string;
    estimatedWeight: string;
    notes?: string;
    fee: number;
  }) => Promise<ActionResult<CourierOrder>>;
}

const ACTIVE_CUSTOMER_STORAGE_KEY = 'laundrykuy_active_customer_id_v1';

const PortalContext = createContext<PortalContextValue | null>(null);

export const PortalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<PortalTab>('ringkasan');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [activeCustomerId, setActiveCustomerIdState] = useState<string>(() => {
    return localStorage.getItem(ACTIVE_CUSTOMER_STORAGE_KEY) || '';
  });
  const [machines, setMachines] = useState<Machine[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [courierOrders, setCourierOrders] = useState<CourierOrder[]>([]);
  const [activeConfig, setActiveConfig] = useState<FirebaseConfigData | null>(() =>
    loadActiveFirebaseConfig()
  );
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>({
    mode: 'simulation',
    projectId: null,
    message: 'Memulai layanan...',
    lastSyncedAt: null,
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((tone: ToastMessage['tone'], text: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const setActiveCustomerId = useCallback((id: string) => {
    setActiveCustomerIdState(id);
    if (id) {
      localStorage.setItem(ACTIVE_CUSTOMER_STORAGE_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_CUSTOMER_STORAGE_KEY);
    }
  }, []);

  const connectWithConfig = useCallback(async (config: FirebaseConfigData | null) => {
    await laundryService.connect(config, {
      onCustomers: setCustomers,
      onMachines: setMachines,
      onTransactions: setTransactions,
      onCourierOrders: setCourierOrders,
      onConnection: setConnectionStatus,
    });
  }, []);

  useEffect(() => {
    void connectWithConfig(activeConfig);
    return () => {
      laundryService.disconnect();
    };
  }, [activeConfig, connectWithConfig]);

  // Ensure an active customer is auto-selected if list loads and current ID is missing
  useEffect(() => {
    if (customers.length === 0) return;
    const stillExists = customers.some((c) => c.id === activeCustomerId);
    if (!stillExists) {
      setActiveCustomerId(customers[0].id);
    }
  }, [customers, activeCustomerId, setActiveCustomerId]);

  // Real-time automatic countdown engine for RUNNING machines
  const machinesRef = useRef<Machine[]>(machines);
  machinesRef.current = machines;

  useEffect(() => {
    const timer = window.setInterval(() => {
      const running = machinesRef.current.filter((m) => m.status === 'RUNNING');
      for (const machine of running) {
        const nextSeconds = Math.max(0, machine.cycleSecondsLeft - 1);
        // Update smoothly in local mode every second; in Firestore mode update state locally & sync every 5s or at 0
        if (!laundryService.isFirestoreActive()) {
          void laundryService.updateMachineCycleTick(machine.id, nextSeconds, machine.doorClosed);
        } else {
          setMachines((prev) =>
            prev.map((m) =>
              m.id === machine.id
                ? nextSeconds <= 0
                  ? {
                      ...m,
                      cycleSecondsLeft: 0,
                      status: m.doorClosed ? 'AVAILABLE' : 'DOOR_OPEN',
                      currentCustomerId: null,
                    }
                  : { ...m, cycleSecondsLeft: nextSeconds }
                : m
            )
          );
          if (nextSeconds === 0 || nextSeconds % 5 === 0) {
            void laundryService.updateMachineCycleTick(machine.id, nextSeconds, machine.doorClosed);
          }
        }
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const activeCustomer = useMemo(() => {
    return customers.find((c) => c.id === activeCustomerId) || null;
  }, [customers, activeCustomerId]);

  const customerTransactions = useMemo(() => {
    if (!activeCustomer) return [];
    return transactions.filter((t) => t.customerId === activeCustomer.id);
  }, [transactions, activeCustomer]);

  const customerCourierOrders = useMemo(() => {
    if (!activeCustomer) return [];
    return courierOrders.filter((o) => o.customerId === activeCustomer.id);
  }, [courierOrders, activeCustomer]);

  const applyFirebaseConfig = useCallback(
    async (config: FirebaseConfigData) => {
      saveFirebaseConfigOverride(config);
      setActiveConfig(config);
      pushToast('info', `Menyambungkan ke proyek Firebase ${config.projectId}...`);
    },
    [pushToast]
  );

  const switchToLocalSimulation = useCallback(async () => {
    clearFirebaseConfigOverride();
    setActiveConfig(null);
    pushToast('info', 'Beralih ke Mode Simulasi Lokal.');
  }, [pushToast]);

  const reconnectCurrent = useCallback(async () => {
    await connectWithConfig(activeConfig);
  }, [activeConfig, connectWithConfig]);

  const resetLocalSimulation = useCallback(async () => {
    const res = await laundryService.resetLocalSimulation();
    pushToast(res.ok ? 'success' : 'error', res.message);
    return res;
  }, [pushToast]);

  const seedFirestoreDemoData = useCallback(async () => {
    const res = await laundryService.seedFirestoreDemoData();
    pushToast(res.ok ? 'success' : 'error', res.message);
    return res;
  }, [pushToast]);

  const registerOrLoginCustomer = useCallback(
    async (name: string, email: string) => {
      const res = await laundryService.registerOrLoginCustomer(name, email);
      if (res.ok && res.data) {
        setActiveCustomerId(res.data.id);
      }
      pushToast(res.ok ? 'success' : 'error', res.message);
      return res;
    },
    [setActiveCustomerId, pushToast]
  );

  const topUpBalance = useCallback(
    async (amount: number) => {
      if (!activeCustomer) {
        const err = { ok: false, message: 'Pilih atau masuk ke akun pelanggan terlebih dahulu.' };
        pushToast('error', err.message);
        return err;
      }
      const res = await laundryService.topUpBalance(activeCustomer.id, amount);
      pushToast(res.ok ? 'success' : 'error', res.message);
      return res;
    },
    [activeCustomer, pushToast]
  );

  const toggleMachineDoor = useCallback(
    async (machineId: string, doorClosed: boolean) => {
      const res = await laundryService.setMachineDoorSensor(machineId, doorClosed);
      pushToast(res.ok ? 'info' : 'error', res.message);
      return res;
    },
    [pushToast]
  );

  const startMachineCycle = useCallback(
    async (qrCode: string) => {
      if (!activeCustomer) {
        const err = { ok: false, message: 'Pilih akun pelanggan terlebih dahulu.' };
        pushToast('error', err.message);
        return err;
      }
      const res = await laundryService.startMachineCycle(activeCustomer.id, qrCode, machines);
      pushToast(res.ok ? 'success' : 'error', res.message);
      return res;
    },
    [activeCustomer, machines, pushToast]
  );

  const createCourierOrder = useCallback(
    async (input: {
      outletName: string;
      address: string;
      estimatedWeight: string;
      notes?: string;
      fee: number;
    }) => {
      if (!activeCustomer) {
        const err = { ok: false, message: 'Pilih akun pelanggan terlebih dahulu.' };
        pushToast('error', err.message);
        return err;
      }
      const res = await laundryService.createCourierOrder({
        customerId: activeCustomer.id,
        ...input,
      });
      pushToast(res.ok ? 'success' : 'error', res.message);
      return res;
    },
    [activeCustomer, pushToast]
  );

  const value: PortalContextValue = {
    activeTab,
    setActiveTab,
    customers,
    activeCustomer,
    setActiveCustomerId,
    machines,
    transactions,
    courierOrders,
    customerTransactions,
    customerCourierOrders,
    connectionStatus,
    activeConfig,
    toasts,
    pushToast,
    dismissToast,
    applyFirebaseConfig,
    switchToLocalSimulation,
    reconnectCurrent,
    resetLocalSimulation,
    seedFirestoreDemoData,
    registerOrLoginCustomer,
    topUpBalance,
    toggleMachineDoor,
    startMachineCycle,
    createCourierOrder,
  };

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
};

export function usePortal(): PortalContextValue {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error('usePortal harus digunakan di dalam PortalProvider');
  return ctx;
}
