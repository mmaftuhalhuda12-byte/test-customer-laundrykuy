import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Package, ReceiptText } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import type { CourierOrderStatus, TransactionType } from '../types/laundry';
import { formatDateTimeID, formatRupiah } from '../utils/format';

const TYPE_LABEL: Record<TransactionType, string> = {
  TOPUP: 'Top-Up Saldo',
  MACHINE_CYCLE: 'Self-Service Mesin',
  COURIER_ORDER: 'Kurir Antar-Jemput',
};

const ORDER_STATUS_LABEL: Record<CourierOrderStatus, string> = {
  MENUNGGU_KURIR: 'Menunggu Kurir',
  MENUJU_LOKASI: 'Menuju Lokasi',
  DIPROSES: 'Diproses Outlet',
  DIANTAR_KEMBALI: 'Diantar Kembali',
  SELESAI: 'Selesai',
};

export const HistoryView: React.FC = () => {
  const { activeCustomer, customerTransactions, customerCourierOrders, setActiveTab } = usePortal();
  const [trxFilter, setTrxFilter] = useState<'ALL' | TransactionType>('ALL');

  const filteredTransactions = useMemo(() => {
    if (trxFilter === 'ALL') return customerTransactions;
    return customerTransactions.filter((t) => t.type === trxFilter);
  }, [customerTransactions, trxFilter]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 balance-wrap">
          Riwayat Transaksi &amp; Pesanan Kurir
        </h1>
        <p className="text-sm text-neutral-600 mt-1">
          Catatan real-time seluruh aktivitas saldo dan pengiriman untuk akun{' '}
          <span className="font-medium text-neutral-900">
            {activeCustomer?.name || 'Pelanggan'}
          </span>
          .
        </p>
      </div>

      {/* Section 1: Courier Orders Table */}
      <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-neutral-900">
              Riwayat Pesanan Kurir
            </h2>
            <p className="text-xs text-neutral-500">
              Pembaruan status penjemputan dan pengantaran secara real-time
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('kurir')}
            className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
          >
            + Pesan Kurir Baru
          </button>
        </div>

        {customerCourierOrders.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <Package className="w-8 h-8 text-neutral-300 mx-auto" />
            <p className="text-sm text-neutral-600">Belum ada riwayat pesanan kurir untuk akun ini.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-medium text-neutral-500">
                  <th className="py-3 px-4">ID Pesanan</th>
                  <th className="py-3 px-4">Outlet &amp; Alamat</th>
                  <th className="py-3 px-4">Estimasi</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Biaya</th>
                  <th className="py-3 px-4 text-right">Waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 text-sm">
                {customerCourierOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-neutral-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-neutral-900 whitespace-nowrap">
                      {order.orderId}
                    </td>
                    <td className="py-3.5 px-4 min-w-[220px]">
                      <span className="font-medium text-neutral-900 block text-xs">
                        {order.outletName}
                      </span>
                      <span className="text-xs text-neutral-500 line-clamp-1">
                        {order.address}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-neutral-600 whitespace-nowrap">
                      {order.estimatedWeight}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-neutral-800 whitespace-nowrap">
                      {ORDER_STATUS_LABEL[order.status] || order.status}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-neutral-900 tabular-nums whitespace-nowrap">
                      {formatRupiah(order.fee)}
                    </td>
                    <td className="py-3.5 px-4 text-right text-xs text-neutral-500 tabular-nums whitespace-nowrap">
                      {formatDateTimeID(order.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Section 2: Transactions Ledger */}
      <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-neutral-900">
              Riwayat Transaksi Saldo
            </h2>
            <p className="text-xs text-neutral-500">
              Catatan aktivitas top-up, pemakaian mesin, dan pesanan kurir
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-neutral-100 rounded-lg">
            {(
              [
                { id: 'ALL', label: 'Semua' },
                { id: 'TOPUP', label: 'Top-Up' },
                { id: 'MACHINE_CYCLE', label: 'Mesin' },
                { id: 'COURIER_ORDER', label: 'Kurir' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTrxFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  trxFilter === tab.id
                    ? 'bg-white text-neutral-900 shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <ReceiptText className="w-8 h-8 text-neutral-300 mx-auto" />
            <p className="text-sm text-neutral-600">Belum ada transaksi untuk kategori ini.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-medium text-neutral-500">
                  <th className="py-3 px-4">Tipe</th>
                  <th className="py-3 px-4">Keterangan</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Nominal</th>
                  <th className="py-3 px-4 text-right">Waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 text-sm">
                {filteredTransactions.map((trx) => {
                  const isCredit = trx.type === 'TOPUP';
                  return (
                    <tr key={trx.id} className="hover:bg-neutral-50/70 transition-colors">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-800">
                          {isCredit ? (
                            <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <ArrowUpRight className="w-3.5 h-3.5 text-neutral-500" />
                          )}
                          {TYPE_LABEL[trx.type]}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-neutral-700 min-w-[220px]">
                        {trx.description}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-emerald-700 whitespace-nowrap">
                        {trx.status}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                          isCredit ? 'text-emerald-700' : 'text-neutral-900'
                        }`}
                      >
                        {isCredit ? '+' : '-'}
                        {formatRupiah(trx.amount)}
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs text-neutral-500 tabular-nums whitespace-nowrap">
                        {formatDateTimeID(trx.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
