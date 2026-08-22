import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';

import { DashboardPage } from './pages/DashboardPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { TransactionDetailPage } from './pages/TransactionDetailPage';
import { ReviewQueuePage } from './pages/ReviewQueuePage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { SimulationPage } from './pages/SimulationPage';
import { ModelEvaluationPage } from './pages/ModelEvaluationPage';

export const App: React.FC = () => {
  return (
    <Router>
      <div className="min-h-screen bg-[#1A1A1A] text-[#C8C4BC] flex flex-col font-sans relative bg-grid-pattern selection:bg-[#8B3A2A] selection:text-white">
        {/* Subtle Technical Fixed Vertical Edge Lines */}
        <div className="fixed inset-y-0 left-4 right-4 sm:left-6 sm:right-6 border-x border-[#2E2E2E]/40 pointer-events-none z-40 hidden md:block" />

        <Header />

        <div className="flex flex-1 relative z-10">
          <Sidebar />

          <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl mx-auto w-full">
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/transactions" element={<TransactionsPage />} />
              <Route path="/investigation/:transactionId" element={<TransactionDetailPage />} />
              <Route path="/model-evaluation" element={<ModelEvaluationPage />} />
              <Route path="/review-queue" element={<ReviewQueuePage />} />
              <Route path="/audit-logs" element={<AuditLogsPage />} />
              <Route path="/simulator" element={<SimulationPage />} />
            </Routes>
          </main>
        </div>
      </div>
    </Router>
  );
};

export default App;
