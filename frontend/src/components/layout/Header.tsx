import React, { useEffect, useState } from 'react';
import { Shield, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { getApiUrl } from '../../config/api';

export const Header: React.FC = () => {
  const navigate = useNavigate();
  const [llmActive, setLlmActive] = useState<boolean>(false);

  useEffect(() => {
    fetch(getApiUrl('/api/health'))
      .then(res => res.json())
      .then(data => {
        if (data && data.llm_configured) {
          setLlmActive(true);
        }
      })
      .catch(() => setLlmActive(false));
  }, []);

  return (
    <header className="sticky top-0 z-50 bg-[#141414] text-[#C8C4BC] border-b border-[#2E2E2E]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Logo & Technical Monospace Instrument Label */}
          <div className="flex items-center space-x-3.5">
            <Link to="/" className="flex items-center space-x-2 group">
              <div className="w-7 h-7 bg-[#242424] border border-[#3A3A3A] flex items-center justify-center text-[#8B3A2A]">
                <Shield className="w-4 h-4" />
              </div>
              <span className="font-bold text-lg tracking-tight text-[#E2DEC5]">
                RiskPilot<span className="text-[#8B3A2A] font-extrabold">.AI</span>
              </span>
            </Link>

            <span className="hidden sm:inline-flex items-center font-mono text-[10px] uppercase tracking-widest text-[#8A857C] border-l border-[#2E2E2E] pl-3">
              AUTONOMOUS RISK ENGINE
            </span>
          </div>

          {/* Technical Instrument Panel Statuses & Action */}
          <div className="flex items-center space-x-4 font-mono text-xs">
            {/* Sandbox Environment Status */}
            <div className="hidden lg:flex items-center space-x-2 text-[#8A857C] text-[11px]">
              <span>ENVIRONMENT:</span>
              <span className="text-[#C28E38] font-bold flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#C28E38] animate-pulse"></span>
                DEMO / SANDBOX
              </span>
            </div>

            {/* Dynamic AI Investigator Status */}
            <div className="flex items-center space-x-2 text-[#8A857C] text-[11px] border-l border-[#2E2E2E] pl-3">
              <span>AI INVESTIGATOR:</span>
              {llmActive ? (
                <span className="text-[#4E8752] font-bold flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#4E8752]"></span>
                  ACTIVE
                </span>
              ) : (
                <span className="text-[#8A857C] font-bold flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8A857C]"></span>
                  FALLBACK
                </span>
              )}
            </div>

            {/* Primary Technical CTA */}
            <button
              onClick={() => navigate('/simulator')}
              className="inline-flex items-center space-x-2 bg-[#8B3A2A] hover:bg-[#A34533] text-white px-3.5 py-1.5 font-mono text-xs font-semibold tracking-wider transition-colors cursor-pointer border border-[#A34533]/40"
            >
              <span>SIMULATE PAYMENT</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
