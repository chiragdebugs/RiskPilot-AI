import React, { useEffect } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowLeft,
  Cpu,
  FileSearch,
  LayoutDashboard,
  ListChecks,
  Sliders,
  X,
} from 'lucide-react';
import { RiskPilotLogo } from '../landing/RiskPilotLogo';

interface SidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Operations Console', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: Activity },
  { to: '/model-evaluation', label: 'Model Evaluation', icon: Cpu },
  { to: '/review-queue', label: 'Review Queue', icon: ListChecks },
  { to: '/audit-logs', label: 'Audit Logs', icon: FileSearch },
  { to: '/simulator', label: 'Simulate Payment', icon: Sliders },
];

const SidebarNavBody: React.FC<{ onNavigate?: () => void }> = ({ onNavigate }) => (
  <div className="flex flex-col justify-between h-full p-4">
    <div className="space-y-5">
      <div>
        <h2 className="px-3 text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-[#868A93] mb-2.5">
          Workspace
        </h2>
        <nav className="space-y-1" aria-label="Workspace navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-full text-[13px] font-medium transition-all ${
                    isActive
                      ? 'bg-[#16181D] text-[#F6F4F0] shadow-sm font-semibold'
                      : 'text-[#5A5E67] hover:text-[#16181D] hover:bg-white/75'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-[rgba(22,24,29,0.09)]">
        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 px-3.5 py-2 rounded-full text-xs font-medium text-[#5A5E67] hover:text-[#16181D] hover:bg-white/70 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Landing</span>
        </Link>
      </div>
    </div>

    <div className="p-4 rounded-2xl bg-white/75 border border-[rgba(22,24,29,0.08)] space-y-1.5">
      <div className="flex items-center justify-between font-mono text-[10px]">
        <span className="text-[#868A93] uppercase tracking-wider">Scoring Model</span>
        <span className="px-2 py-0.5 rounded-full bg-[#16181D] text-[#F6F4F0] font-semibold">V2.0</span>
      </div>
      <p className="text-[11px] text-[#5A5E67] leading-relaxed">
        75% Behavioral Telemetry · 25% Synthetic RF · Deterministic Policy Floors.
      </p>
    </div>
  </div>
);

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen = false, onCloseMobile }) => {
  useEffect(() => {
    if (!mobileOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile?.();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen, onCloseMobile]);

  return (
    <>
      {/* Desktop Frosted Mineral Rail */}
      <aside className="hidden lg:flex w-64 bg-[#F6F4F0]/65 backdrop-blur-md border-r border-[rgba(22,24,29,0.08)] min-h-[calc(100vh-4rem)] flex-col shrink-0">
        <SidebarNavBody />
      </aside>

      {/* Mobile / Tablet Framer Motion Right-Side Sheet Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => onCloseMobile?.()}
              className="fixed inset-0 bg-[#16181D]/35 backdrop-blur-md"
              aria-hidden="true"
            />

            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Workspace navigation drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              className="fixed top-0 right-0 bottom-0 w-full max-w-xs bg-[#F6F4F0] border-l border-[rgba(22,24,29,0.1)] flex flex-col shadow-2xl"
            >
              <div className="flex items-center justify-between px-5 h-16 border-b border-[rgba(22,24,29,0.09)]">
                <RiskPilotLogo />
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => onCloseMobile?.()}
                  className="w-9 h-9 rounded-full bg-white border border-[rgba(22,24,29,0.14)] flex items-center justify-center text-[#16181D] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                <SidebarNavBody onNavigate={onCloseMobile} />
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
