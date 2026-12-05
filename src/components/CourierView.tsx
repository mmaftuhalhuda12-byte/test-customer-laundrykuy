import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, MapPin, Package, Truck } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { COURIER_PACKAGES, OUTLET_LIST } from '../data/seedData';
import type { CourierOrderStatus } from '../types/laundry';
import { formatDateTimeID, formatRupiah } from '../utils/format';

interface CourierViewProps {
  onOpenTopUp: () => void;
}

const COURIER_STATUS_META: Record<
  CourierOrderStatus,
  { label: string; tone: string }
> = {
  MENUNGGU_KURIR: { label: 'Menunggu Kurir', tone: 'text-amber-700' },
  MENUJU_LOKASI: { label: 'Kurir Menuju Lokasi', tone: 'text-sky-700' },
  DIPROSES: { label: 'Sedang Diproses di Outlet', tone: 'text-indigo-700' },
  DIANTAR_KEMBALI: { label: 'Sedang Diantar Kembali', tone: 'text-sky-700' },
  SELESAI: { label: 'Selesai', tone: 'text-emerald-700' },
};

export const CourierView: React.FC<CourierViewProps> = ({ onOpenTopUp }) => {
  const { activeCustomer, machines, customerCourierOrders, createCourierOrder } = usePortal();

  const outletOptions = useMemo(() => {
    const fromMachines = machines.map((m) => m.outletName);
    return Array.from(new Set([...OUTLET_LIST, ...fromMachines]));
  }, [machines]);

  const [outletName, setOutletName] = useState<string>(outletOptions[0] || 'Laundrykuy Sudirman');
  const [packageId, setPackageId] = useState<string>(COURIER_PACKAGES[0].id);
  const [address, setAddress] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const selectedPackage =
    COURIER_PACKAGES.find((p) => p.id === packageId) || COURIER_PACKAGES[0];
  const hasEnoughBalance = Boolean(
    activeCustomer && activeCustomer.balance >= selectedPackage.fee
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCustomer) return;
    setSubmitting(true);
    const res = await createCourierOrder({
      outletName,
      address,
      estimatedWeight: selectedPackage.weight,
      notes,
      fee: selectedPackage.fee,
    });
    setSubmitting(false);
    if (res.ok) {
      setAddress('');
      setNotes('');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 balance-wrap">
          Layanan Kurir Antar-Jemput
        </h1>
        <p className="text-sm text-neutral-600 mt-1 max-w-2xl">
          Pesan penjemputan cucian dari alamat Anda dan pantau status pengiriman secara real-time bersama sistem outlet.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Courier Booking Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 bg-white border border-neutral-200 rounded-xl p-6 space-y-5"
        >
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">
              Formulir Pemesanan Kurir
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Pembayaran dipotong langsung dari saldo Laundrykuy Anda
            </p>
          </div>

          <div>
            <label htmlFor="courier-outlet" className="block text-xs font-medium text-neutral-700 mb-1.5">
              Outlet Terdekat
            </label>
            <select
              id="courier-outlet"
              value={outletName}
              onChange={(e) => setOutletName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {outletOptions.map((outlet) => (
                <option key={outlet} value={outlet}>
                  {outlet}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-medium text-neutral-700 mb-2">
              Estimasi Berat / Paket &amp; Biaya Layanan Kurir
            </span>
            <div className="grid grid-cols-1 gap-2">
              {COURIER_PACKAGES.map((pkg) => {
                const selected = pkg.id === packageId;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setPackageId(pkg.id)}
                    className={`flex items-center justify-between px-4 py-3 rounded-lg border text-left transition-colors ${
                      selected
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-950'
                        : 'bg-white border-neutral-200 hover:bg-neutral-50 text-neutral-800'
                    }`}
                  >
                    <div>
                      <span className="text-sm font-medium block">{pkg.label}</span>
                      <span className="text-xs text-neutral-500">Estimasi berat {pkg.weight}</span>
                    </div>
                    <span className="font-mono text-sm font-semibold tabular-nums">
                      {formatRupiah(pkg.fee)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="courier-address" className="block text-xs font-medium text-neutral-700 mb-1.5">
              Alamat Jemput &amp; Antar
            </label>
            <textarea
              id="courier-address"
              required
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Contoh: Jl. Sudirman Kav. 52, Apartemen Verde Tower B Unit 14A"
              className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label htmlFor="courier-notes" className="block text-xs font-medium text-neutral-700 mb-1.5">
              Catatan untuk Kurir (Opsional)
            </label>
            <input
              id="courier-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Pisahkan pakaian putih, hubungi saat tiba di lobi"
              className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          {/* Payment Summary */}
          <div className="p-4 rounded-lg bg-neutral-50 border border-neutral-200 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-neutral-600 text-xs">Biaya Layanan Kurir</span>
              <span className="font-mono font-semibold text-neutral-900 tabular-nums">
                {formatRupiah(selectedPackage.fee)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-600 text-xs">Saldo Aktif Anda</span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  hasEnoughBalance ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {formatRupiah(activeCustomer?.balance || 0)}
              </span>
            </div>
            {!hasEnoughBalance && activeCustomer && (
              <div className="pt-2 border-t border-neutral-200 flex items-center justify-between text-xs text-red-700">
                <span>Saldo belum mencukupi untuk pesanan ini.</span>
                <button
                  type="button"
                  onClick={onOpenTopUp}
                  className="font-semibold text-emerald-700 hover:text-emerald-800 underline underline-offset-2"
                >
                  Top-Up Sekarang
                </button>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || !activeCustomer || !hasEnoughBalance}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors disabled:bg-neutral-300 disabled:text-neutral-600 disabled:cursor-not-allowed"
          >
            <Truck className="w-4 h-4" />
            {submitting
              ? 'Membuat Pesanan...'
              : `Bayar & Pesan Kurir (${formatRupiah(selectedPackage.fee)})`}
          </button>
        </form>

        {/* Right: Active & Recent Customer Courier Orders */}
        <section className="lg:col-span-6 bg-white border border-neutral-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-neutral-900">
                Status Pesanan Kurir Anda
              </h2>
              <p className="text-xs text-neutral-500">
                Tersinkronisasi otomatis dengan pembaruan dari Admin outlet
              </p>
            </div>
            <span className="font-mono text-xs font-medium text-neutral-500 tabular-nums">
              {customerCourierOrders.length} pesanan
            </span>
          </div>

          {customerCourierOrders.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <Package className="w-8 h-8 text-neutral-300 mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-neutral-800">
                Belum ada pesanan kurir
              </p>
              <p className="text-xs text-neutral-500 max-w-xs mx-auto">
                Lengkapi formulir di sebelah kiri untuk menjadwalkan penjemputan cucian oleh kurir Laundrykuy.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-neutral-200">
              {customerCourierOrders.map((order) => {
                const statusInfo = COURIER_STATUS_META[order.status] || {
                  label: order.status,
                  tone: 'text-neutral-700',
                };
                return (
                  <article key={order.id} className="p-5 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-neutral-500">
                          <span className="font-mono font-semibold text-neutral-900">
                            {order.orderId}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{order.outletName}</span>
                        </div>
                        <p className={`text-sm font-semibold mt-0.5 ${statusInfo.tone}`}>
                          {statusInfo.label}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="font-mono text-sm font-semibold text-neutral-900 tabular-nums block">
                          {formatRupiah(order.fee)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700">
                          <CheckCircle2 className="w-3 h-3" />
                          {order.isPaid ? 'Lunas' : 'Belum Bayar'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 text-xs text-neutral-600">
                      <MapPin className="w-3.5 h-3.5 text-neutral-400 mt-0.5 shrink-0" />
                      <span>{order.address}</span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 pt-1">
                      <span>Paket {order.estimatedWeight}{order.notes ? ` · ${order.notes}` : ''}</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3 h-3" />
                        {formatDateTimeID(order.createdAt)}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
