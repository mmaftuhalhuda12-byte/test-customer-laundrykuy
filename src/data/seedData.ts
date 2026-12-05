import type { CourierOrder, Customer, Machine, Transaction } from '../types/laundry';

export const DEFAULT_CYCLE_TARIFF = 15000;
export const DEFAULT_WASHER_SECONDS = 45;
export const DEFAULT_DRYER_SECONDS = 40;

export const OUTLET_LIST = [
  'Laundrykuy Sudirman',
  'Laundrykuy Kemang',
  'Laundrykuy Dago Bandung',
] as const;

export const COURIER_PACKAGES = [
  { id: 'reguler-3kg', label: 'Reguler (Maks. 3 kg)', weight: '1 - 3 kg', fee: 12000 },
  { id: 'hemat-5kg', label: 'Keluarga (4 - 5 kg)', weight: '4 - 5 kg', fee: 18000 },
  { id: 'ekspres-8kg', label: 'Jumbo / Bedcover (6 - 8 kg)', weight: '6 - 8 kg', fee: 25000 },
] as const;

export function createSeedData(): {
  customers: Customer[];
  machines: Machine[];
  transactions: Transaction[];
  courierOrders: CourierOrder[];
} {
  const now = Date.now();
  const iso = (offsetMs: number) => new Date(now + offsetMs).toISOString();

  const customers: Customer[] = [
    {
      id: 'cust-nadia',
      name: 'Nadia Kusuma',
      email: 'nadia.kusuma@mail.id',
      balance: 125000,
      updatedAt: iso(-3600_000),
    },
    {
      id: 'cust-raka',
      name: 'Raka Pratama',
      email: 'raka.pratama@mail.id',
      balance: 45000,
      updatedAt: iso(-7200_000),
    },
    {
      id: 'cust-sinta',
      name: 'Sinta Wijaya',
      email: 'sinta.wijaya@mail.id',
      balance: 10000,
      updatedAt: iso(-10800_000),
    },
  ];

  const machines: Machine[] = [
    {
      id: 'machine-wsh-01',
      outletName: 'Laundrykuy Sudirman',
      name: 'Mesin Cuci Unit 01',
      type: 'WASHER',
      qrCode: 'QR-WSH-01',
      doorClosed: true,
      status: 'AVAILABLE',
      cycleSecondsLeft: 0,
      currentCustomerId: null,
      cycleDurationSeconds: DEFAULT_WASHER_SECONDS,
      tariff: DEFAULT_CYCLE_TARIFF,
    },
    {
      id: 'machine-wsh-02',
      outletName: 'Laundrykuy Sudirman',
      name: 'Mesin Cuci Unit 02',
      type: 'WASHER',
      qrCode: 'QR-WSH-02',
      doorClosed: false,
      status: 'DOOR_OPEN',
      cycleSecondsLeft: 0,
      currentCustomerId: null,
      cycleDurationSeconds: DEFAULT_WASHER_SECONDS,
      tariff: DEFAULT_CYCLE_TARIFF,
    },
    {
      id: 'machine-dry-01',
      outletName: 'Laundrykuy Sudirman',
      name: 'Mesin Pengering Unit 01',
      type: 'DRYER',
      qrCode: 'QR-DRY-01',
      doorClosed: true,
      status: 'AVAILABLE',
      cycleSecondsLeft: 0,
      currentCustomerId: null,
      cycleDurationSeconds: DEFAULT_DRYER_SECONDS,
      tariff: DEFAULT_CYCLE_TARIFF,
    },
    {
      id: 'machine-wsh-03',
      outletName: 'Laundrykuy Kemang',
      name: 'Mesin Cuci Unit 03',
      type: 'WASHER',
      qrCode: 'QR-WSH-03',
      doorClosed: true,
      status: 'AVAILABLE',
      cycleSecondsLeft: 0,
      currentCustomerId: null,
      cycleDurationSeconds: DEFAULT_WASHER_SECONDS,
      tariff: DEFAULT_CYCLE_TARIFF,
    },
    {
      id: 'machine-dry-02',
      outletName: 'Laundrykuy Kemang',
      name: 'Mesin Pengering Unit 02',
      type: 'DRYER',
      qrCode: 'QR-DRY-02',
      doorClosed: true,
      status: 'MAINTENANCE',
      cycleSecondsLeft: 0,
      currentCustomerId: null,
      cycleDurationSeconds: DEFAULT_DRYER_SECONDS,
      tariff: DEFAULT_CYCLE_TARIFF,
    },
    {
      id: 'machine-wsh-04',
      outletName: 'Laundrykuy Dago Bandung',
      name: 'Mesin Cuci Unit 04',
      type: 'WASHER',
      qrCode: 'QR-WSH-04',
      doorClosed: true,
      status: 'AVAILABLE',
      cycleSecondsLeft: 0,
      currentCustomerId: null,
      cycleDurationSeconds: DEFAULT_WASHER_SECONDS,
      tariff: DEFAULT_CYCLE_TARIFF,
    },
    {
      id: 'machine-dry-03',
      outletName: 'Laundrykuy Dago Bandung',
      name: 'Mesin Pengering Unit 03',
      type: 'DRYER',
      qrCode: 'QR-DRY-03',
      doorClosed: true,
      status: 'AVAILABLE',
      cycleSecondsLeft: 0,
      currentCustomerId: null,
      cycleDurationSeconds: DEFAULT_DRYER_SECONDS,
      tariff: DEFAULT_CYCLE_TARIFF,
    },
  ];

  const transactions: Transaction[] = [
    {
      id: 'trx-seed-1',
      customerId: 'cust-nadia',
      customerName: 'Nadia Kusuma',
      type: 'TOPUP',
      amount: 100000,
      status: 'SUCCESS',
      description: 'Top-up saldo dompet Laundrykuy',
      createdAt: iso(-86400_000),
    },
    {
      id: 'trx-seed-2',
      customerId: 'cust-nadia',
      customerName: 'Nadia Kusuma',
      type: 'MACHINE_CYCLE',
      amount: 15000,
      status: 'SUCCESS',
      description: 'Siklus Mesin Cuci QR-WSH-01 (Laundrykuy Sudirman)',
      machineId: 'machine-wsh-01',
      qrCode: 'QR-WSH-01',
      createdAt: iso(-43200_000),
    },
    {
      id: 'trx-seed-3',
      customerId: 'cust-nadia',
      customerName: 'Nadia Kusuma',
      type: 'COURIER_ORDER',
      amount: 12000,
      status: 'SUCCESS',
      description: 'Kurir antar-jemput KUR-8421 (Laundrykuy Sudirman)',
      orderId: 'KUR-8421',
      createdAt: iso(-18000_000),
    },
  ];

  const courierOrders: CourierOrder[] = [
    {
      id: 'order-seed-1',
      orderId: 'KUR-8421',
      customerId: 'cust-nadia',
      customerName: 'Nadia Kusuma',
      outletName: 'Laundrykuy Sudirman',
      address: 'Jl. Jenderal Sudirman Kav. 52, Apartemen Verde Tower B Lt. 14',
      estimatedWeight: '1 - 3 kg',
      notes: 'Titip di lobi resepsionis bila tidak di unit',
      fee: 12000,
      isPaid: true,
      status: 'DIPROSES',
      createdAt: iso(-18000_000),
    },
  ];

  return { customers, machines, transactions, courierOrders };
}
