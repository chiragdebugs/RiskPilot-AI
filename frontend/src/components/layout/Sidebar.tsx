import React from 'react';
import { NavLink } from 'react-router-dom';

export const Sidebar: React.FC = () => {
  const navItems = [
    { to: '/', num: '01', label: 'Dashboard' },
    { to: '/transactions', num: '02', label: 'Transactions' },
    { to: '/model-evaluation', num: '03', label: 'Model Evaluation' },
    { to: '/review-queue', num: '04', label: 'Review Queue' },
    { to: '/audit-logs', num: '05', label: 'Audit Logs' },
    { to: '/simulator', num: '06', label: 'Simulate Payment' },
  ];

  return (
    <aside className="w-56 bg-[#141414] border-r border-[#2E2E2E] text-[#C8C4BC] min-h-[calc(100vh-3.5rem)] flex flex-col justify-between p-4 shrink-0 font-mono">
      <div className="space-y-6">
        <div>
          <h2 className="px-2 text-[10px] font-bold uppercase tracking-widest text-[#706B63] mb-3">
            OPERATIONS // CONSOLE
          </h2>
          <nav className="space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center space-x-3 px-3 py-2 text-xs font-semibold transition-colors border-l-2 ${
                    isActive
                      ? 'bg-[#242424] text-[#F0ECE1] border-[#8B3A2A]'
                      : 'text-[#8A857C] hover:text-[#C8C4BC] hover:bg-[#1C1C1C] border-transparent'
                  }`
                }
              >
                <span className="text-[10px] text-[#706B63]">{item.num}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </div>

      <div className="p-3 bg-[#1A1A1A] border border-[#2E2E2E] space-y-1 text-[10px]">
        <div className="flex items-center justify-between text-[#8A857C]">
          <span>SYSTEM.VER</span>
          <span className="text-[#8B3A2A] font-bold">1.0-T2</span>
        </div>
        <p className="text-[#706B63] leading-tight font-sans text-[10px]">
          Autonomous risk intelligence platform. Real-time classifier & Gemini agent.
        </p>
      </div>
    </aside>
  );
};
