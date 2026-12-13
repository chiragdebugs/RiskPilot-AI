import React, { useEffect, useState } from 'react';
import { ArrowRight, Menu } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { fetchWithRetry } from '../../config/api';
import { RiskPilotLogo } from '../landing/RiskPilotLogo';

interface HeaderProps {
  onOpenMobileNav?: () => void;
  mobileNavOpen?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileNav, mobileNavOpen = false }) => {
  const navigate = useNavigate();
  const [llmActive, setLlmActive] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    fetchWithRetry('/api/health', undefined, { retries: 2, timeoutMs: 12000 })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && data.llm_configured) {
          setLlmActive(true);
        }
      })
      .catch(() => {
        if (active) setLlmActive(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-[#F6F4F0]/82 backdrop-blur-md border-b border-[rgba(22,24,29,0.08)]">
      <div className="px-4 sm:px-6 lg:px-8 max-w-[1600px] mx-auto">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Mobile Trigger + Brand */}
          <div className="flex items-center gap-3">
            {onOpenMobileNav && (
              <button
                type="button"
                onClick={onOpenMobileNav}
                aria-label="Open navigation menu"
                aria-expanded={mobileNavOpen}
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-white border border-[rgba(22,24,29,0.14)] text-[#16181D] shadow-xs cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>
            )}

            <Link to="/" className="flex items-center gap-3 focus:outline-none">
              <RiskPilotLogo />
            </Link>

            <span className="hidden md:inline-flex items-center font-mono text-[10px] uppercase tracking-[0.16em] text-[#868A93] border-l border-[rgba(22,24,29,0.12)] pl-3">
              Intelligence Console
            </span>
          </div>

          {/* Live Status Pills & Primary Studio Action */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="hidden xl:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 border border-[rgba(22,24,29,0.09)] font-mono text-[10px] uppercase tracking-wider text-[#5A5E67]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#B46914]" />
              <span>Demo Sandbox</span>
            </div>

            <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 border border-[rgba(22,24,29,0.09)] font-mono text-[10px] uppercase tracking-wider text-[#5A5E67]">
              <span className={`w-1.5 h-1.5 rounded-full ${llmActive ? 'bg-[#157A57]' : 'bg-[#23479E]'}`} />
              <span>{llmActive ? 'Gemini Active' : 'Fallback Engine'}</span>
            </div>

            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate('/simulator')}
              className="rp-pill-primary px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              <span className="hidden sm:inline">Simulate Payment</span>
              <span className="sm:hidden">Simulate</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </motion.button>
          </div>
        </div>
      </div>
    </header>
  );
};
