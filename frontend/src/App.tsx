import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { WorkspaceLayout } from './components/layout/WorkspaceLayout';

const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const TransactionsPage = lazy(() =>
  import('./pages/TransactionsPage').then((m) => ({ default: m.TransactionsPage }))
);
const TransactionDetailPage = lazy(() =>
  import('./pages/TransactionDetailPage').then((m) => ({ default: m.TransactionDetailPage }))
);
const ReviewQueuePage = lazy(() =>
  import('./pages/ReviewQueuePage').then((m) => ({ default: m.ReviewQueuePage }))
);
const AuditLogsPage = lazy(() =>
  import('./pages/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage }))
);
const SimulationPage = lazy(() =>
  import('./pages/SimulationPage').then((m) => ({ default: m.SimulationPage }))
);
const ModelEvaluationPage = lazy(() =>
  import('./pages/ModelEvaluationPage').then((m) => ({ default: m.ModelEvaluationPage }))
);

const RouteLoadingFallback: React.FC = () => (
  <div className="min-h-[55vh] flex items-center justify-center font-mono text-xs text-[#5A5E67]">
    <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white/85 border border-[rgba(22,24,29,0.09)] shadow-xs">
      <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#23479E]" />
      <span>Loading module…</span>
    </div>
  </div>
);

const NotFoundFallback: React.FC = () => (
  <div className="p-10 max-w-lg mx-auto my-12 rp-surface-elevated text-center space-y-4">
    <span className="inline-flex px-3 py-1 rounded-full bg-[#C63636]/10 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#C63636]">
      404 // Route Not Found
    </span>
    <h1 className="font-display text-3xl font-semibold text-[#16181D]">
      Requested Workspace Route Unavailable
    </h1>
    <div className="flex justify-center gap-3 pt-2 text-xs font-semibold">
      <Link to="/" className="rp-pill-secondary px-5 py-2.5">
        Landing
      </Link>
      <Link to="/dashboard" className="rp-pill-primary px-5 py-2.5">
        Launch Console
      </Link>
    </div>
  </div>
);

const withWorkspace = (node: React.ReactNode) => (
  <WorkspaceLayout>
    <ErrorBoundary>
      <Suspense fallback={<RouteLoadingFallback />}>{node}</Suspense>
    </ErrorBoundary>
  </WorkspaceLayout>
);

export const App: React.FC = () => {
  return (
    <Router>
      <ErrorBoundary>
        <Routes>
          <Route
            path="/"
            element={
              <Suspense fallback={<RouteLoadingFallback />}>
                <LandingPage />
              </Suspense>
            }
          />
          <Route path="/dashboard" element={withWorkspace(<DashboardPage />)} />
          <Route path="/transactions" element={withWorkspace(<TransactionsPage />)} />
          <Route path="/investigation/:transactionId" element={withWorkspace(<TransactionDetailPage />)} />
          <Route path="/model-evaluation" element={withWorkspace(<ModelEvaluationPage />)} />
          <Route path="/review-queue" element={withWorkspace(<ReviewQueuePage />)} />
          <Route path="/audit-logs" element={withWorkspace(<AuditLogsPage />)} />
          <Route path="/simulator" element={withWorkspace(<SimulationPage />)} />
          <Route path="*" element={withWorkspace(<NotFoundFallback />)} />
        </Routes>
      </ErrorBoundary>
    </Router>
  );
};

export default App;
