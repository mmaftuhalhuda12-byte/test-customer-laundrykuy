export type MachineType = 'WASHER' | 'DRYER';

export type MachineStatus = 'AVAILABLE' | 'RUNNING' | 'DOOR_OPEN' | 'MAINTENANCE';

export type TransactionType = 'TOPUP' | 'MACHINE_CYCLE' | 'COURIER_ORDER';

export type CourierOrderStatus =
  | 'MENUNGGU_KURIR'
  | 'MENUJU_LOKASI'
  | 'DIPROSES'
  | 'DIANTAR_KEMBALI'
  | 'SELESAI';

export interface Customer {
  id: string;
  name: string;
  email: string;
  balance: number;
  updatedAt: string;
}

export interface Machine {
  id: string;
  outletName: string;
  name?: string;
  type: MachineType;
  qrCode: string;
  doorClosed: boolean;
  status: MachineStatus;
  cycleSecondsLeft: number;
  currentCustomerId: string | null;
  cycleDurationSeconds?: number;
  tariff?: number;
}

export interface Transaction {
  id: string;
  customerId: string;
  customerName?: string;
  type: TransactionType;
  amount: number;
  status: 'SUCCESS';
  description: string;
  machineId?: string;
  qrCode?: string;
  orderId?: string;
  createdAt: string;
}

export interface CourierOrder {
  id: string;
  orderId: string;
  customerId: string;
  customerName: string;
  outletName: string;
  address: string;
  estimatedWeight: string;
  notes?: string;
  fee: number;
  isPaid: boolean;
  status: CourierOrderStatus;
  createdAt: string;
}

export type ConnectionMode = 'simulation' | 'connecting' | 'connected' | 'error';

export interface ConnectionStatus {
  mode: ConnectionMode;
  projectId: string | null;
  message: string;
  lastSyncedAt: string | null;
}

export interface ActionResult<T = void> {
  ok: boolean;
  message: string;
  data?: T;
}
