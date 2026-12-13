import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Menu, X } from 'lucide-react';
import { RiskPilotLogo } from './RiskPilotLogo';

interface LandingNavbarProps {
  llmConfigured?: boolean;
  dbConnected?: boolean;
}

const NAV_LINKS = [
  { label: 'Overview', href: '#overview' },
  { label: 'Platform', href: '#platform' },
  { label: 'Intelligence', href: '#intelligence' },
  { label: 'Documentation', href: '#documentation' },
  { label: 'About', href: '#about' },
];

export const LandingNavbar: React.FC<LandingNavbarProps> = ({
  llmConfigured = false,
  dbConnected = false,
}) => {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const scrollToSection = (href: string) => {
    setMobileOpen(false);
    const id = href.replace('#', '');
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'bg-[#F6F4F0]/85 backdrop-blur-md border-b border-[rgba(22,24,29,0.08)] shadow-xs'
            : 'bg-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 h-20 flex items-center justify-between gap-6">
          <Link
            to="/"
            aria-label="RiskPilot AI Home"
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16181D] rounded-lg"
          >
            <RiskPilotLogo />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7 font-sans text-[13px] font-medium text-[#5A5E67]"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(item.href);
                }}
                className="relative py-1 hover:text-[#16181D] transition-colors group"
              >
                <span>{item.label}</span>
                <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full bg-[#16181D] scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-200" />
              </a>
            ))}
          </nav>

          {/* Right Pill Action Cluster (VaultShield Proportions) */}
          <div className="hidden lg:flex items-center gap-3">
            <div
              className="hidden xl:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/75 border border-[rgba(22,24,29,0.09)] font-mono text-[10px] uppercase tracking-wider text-[#5A5E67]"
              title="Backend connection and inference mode"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  dbConnected
                    ? llmConfigured
                      ? 'bg-[#157A57]'
                      : 'bg-[#23479E]'
                    : 'bg-[#868A93]'
                }`}
              />
              <span>{llmConfigured ? 'Gemini Ready' : 'Engine Live'}</span>
            </div>

            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => scrollToSection('#platform')}
              className="rp-pill-secondary px-5 py-2.5 text-[13px] font-semibold cursor-pointer"
            >
              Explore Platform
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate('/dashboard')}
              className="rp-pill-primary px-5 py-2.5 text-[13px] font-semibold cursor-pointer"
            >
              <span>Launch Console</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </motion.button>
          </div>

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-sheet"
            aria-label="Open navigation menu"
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/90 border border-[rgba(22,24,29,0.14)] text-[#16181D] shadow-xs cursor-pointer"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </motion.header>

      {/* Mobile Right-Side Animated Sheet */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#16181D]/35 backdrop-blur-md"
              aria-hidden="true"
            />

            <motion.aside
              id="mobile-nav-sheet"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              className="fixed top-0 right-0 bottom-0 w-full max-w-sm bg-[#F6F4F0] border-l border-[rgba(22,24,29,0.1)] text-[#16181D] flex flex-col justify-between p-6 shadow-2xl"
            >
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-[rgba(22,24,29,0.1)]">
                  <RiskPilotLogo />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation menu"
                    className="w-9 h-9 rounded-full bg-white border border-[rgba(22,24,29,0.14)] flex items-center justify-center text-[#16181D] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <ul className="mt-6 space-y-1">
                  {NAV_LINKS.map((item, idx) => (
                    <motion.li
                      key={item.href}
                      initial={{ opacity: 0, x: 18 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        delay: 0.05 * idx + 0.06,
                        duration: 0.28,
                        ease: 'easeOut',
                      }}
                    >
                      <a
                        href={item.href}
                        onClick={(e) => {
                          e.preventDefault();
                          scrollToSection(item.href);
                        }}
                        className="flex items-center justify-between py-3.5 px-2 border-b border-[rgba(22,24,29,0.07)] font-display text-2xl font-semibold text-[#16181D] hover:text-[#23479E] transition-colors"
                      >
                        <span>{item.label}</span>
                        <span className="font-mono text-[10px] tracking-widest text-[#868A93]">
                          0{idx + 1}
                        </span>
                      </a>
                    </motion.li>
                  ))}
                </ul>
              </div>

              <div className="pt-6 border-t border-[rgba(22,24,29,0.1)] space-y-3">
                <button
                  type="button"
                  onClick={() => scrollToSection('#intelligence')}
                  className="rp-pill-secondary w-full py-3.5 px-5 text-sm font-semibold cursor-pointer"
                >
                  Explore Intelligence
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/dashboard');
                  }}
                  className="rp-pill-primary w-full py-3.5 px-5 text-sm font-semibold cursor-pointer"
                >
                  <span>Launch Console</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
