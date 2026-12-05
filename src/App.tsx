import React, { useState } from 'react';
import { AccountModal } from './components/AccountModal';
import { CourierView } from './components/CourierView';
import { FirebaseConfigModal } from './components/FirebaseConfigModal';
import { HistoryView } from './components/HistoryView';
import { OverviewView } from './components/OverviewView';
import { SelfServiceView } from './components/SelfServiceView';
import { ToastContainer } from './components/ToastContainer';
import { TopBar } from './components/TopBar';
import { TopUpModal } from './components/TopUpModal';
import { WorkspaceBar } from './components/WorkspaceBar';
import { PortalProvider, usePortal } from './context/PortalContext';

const PortalShell: React.FC = () => {
  const { activeTab } = usePortal();
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [topUpModalOpen, setTopUpModalOpen] = useState(false);
  const [configModalOpen, setConfigModalOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F6] text-neutral-900">
      <TopBar onOpenAccount={() => setAccountModalOpen(true)} />
      <WorkspaceBar
        onOpenTopUp={() => setTopUpModalOpen(true)}
        onOpenConfig={() => setConfigModalOpen(true)}
        onOpenAccount={() => setAccountModalOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'ringkasan' && (
          <OverviewView
            onOpenTopUp={() => setTopUpModalOpen(true)}
            onOpenConfig={() => setConfigModalOpen(true)}
          />
        )}
        {activeTab === 'mesin' && (
          <SelfServiceView onOpenTopUp={() => setTopUpModalOpen(true)} />
        )}
        {activeTab === 'kurir' && (
          <CourierView onOpenTopUp={() => setTopUpModalOpen(true)} />
        )}
        {activeTab === 'riwayat' && <HistoryView />}
      </main>

      <footer className="border-t border-neutral-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-500">
          <span>Laundrykuy - Customer Portal</span>
          <span>Terhubung ke koleksi terpusat: customers · machines · transactions · courierOrders</span>
        </div>
      </footer>

      <AccountModal
        open={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
      />
      <TopUpModal
        open={topUpModalOpen}
        onClose={() => setTopUpModalOpen(false)}
      />
      <FirebaseConfigModal
        open={configModalOpen}
        onClose={() => setConfigModalOpen(false)}
      />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <PortalProvider>
      <PortalShell />
    </PortalProvider>
  );
}
