import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MotionConfig, motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Cpu,
  Pause,
  Play,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { DashboardStats } from '../types';
import { apiRequest, fetchWithRetry } from '../config/api';
import { LandingNavbar } from '../components/landing/LandingNavbar';
import {
  PaymentSculptureHero,
  type NetworkFlowFilter,
} from '../components/landing/PaymentSculptureHero';
import { RiskPilotLogo } from '../components/landing/RiskPilotLogo';

interface HealthStatus {
  status: string;
  environment: string;
  database?: string;
  llm_configured: boolean;
}

const HERO_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [flowFilter, setFlowFilter] = useState<NetworkFlowFilter>('all');
  const [scenePaused, setScenePaused] = useState<boolean>(false);

  useEffect(() => {
    const controller = new AbortController();

    fetchWithRetry('/api/health', { signal: controller.signal }, { retries: 2, timeoutMs: 12000 })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!controller.signal.aborted && data) setHealth(data);
      })
      .catch(() => {});

    apiRequest<DashboardStats>('/api/dashboard', { signal: controller.signal }, { retries: 1, timeoutMs: 12000 })
      .then(({ data }) => {
        if (!controller.signal.aborted) setStats(data);
      })
      .catch(() => {});

    return () => controller.abort();
  }, []);

  const scrollToIntelligence = () => {
    const el = document.getElementById('intelligence');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const pipelineLayers = [
    {
      num: '01',
      title: 'Behavioral Signal Telemetry',
      weight: '75% Weight',
      icon: Activity,
      desc: 'Scores 8 live payment dimensions—notional deviation, 24h velocity bursts, failed auth streaks, cross-border drift, device trust, account age, channel, and proxy exposure.',
    },
    {
      num: '02',
      title: 'Deterministic Financial Rules',
      weight: 'Boost ≤20 + Floors',
      icon: Scale,
      desc: 'Enforces 7 auditable rules with additive escalations and Policy Guardrail Floors (55 REVIEW / 80 BLOCK) on compounding risk.',
    },
    {
      num: '03',
      title: 'Synthetic Benchmark Classifier',
      weight: '25% Weight (Demo)',
      icon: Cpu,
      desc: 'Scikit-Learn RandomForest trained on a 15,000-record synthetic dataset with explicit heuristic feature mapping and dynamic threshold evaluation.',
    },
    {
      num: '04',
      title: 'Grounded AI Investigation',
      weight: 'Gemini + Fallback',
      icon: Sparkles,
      desc: 'Generates transaction-specific investigation syntheses and grounded analyst Q&A—gracefully degrading to deterministic rationale offline.',
    },
  ];

  const workspaceModules = [
    {
      path: '/dashboard',
      code: '01',
      label: 'Operations Console',
      desc: 'KPI ledger, 7-day risk & capital volume trajectories, severity distribution, and triggered rules.',
    },
    {
      path: '/simulator',
      code: '02',
      label: 'Risk Simulator Lab',
      desc: 'Run calibrated presets or custom telemetry payloads across the complete 6-step composite pipeline.',
    },
    {
      path: '/transactions',
      code: '03',
      label: 'Transaction Ledger',
      desc: 'Search, filter by decision or severity, sort records, and open complete investigation dossiers.',
    },
    {
      path: '/review-queue',
      code: '04',
      label: 'Analyst Review Queue',
      desc: 'Human-in-the-loop decision override workflow to APPROVE, BLOCK, or issue MFA challenge.',
    },
    {
      path: '/model-evaluation',
      code: '05',
      label: 'Model Evaluation Lab',
      desc: 'Dynamic threshold calibration, 2x2 confusion matrix, and illustrative synthetic cost trade-offs.',
    },
    {
      path: '/audit-logs',
      code: '06',
      label: 'Compliance Audit Trail',
      desc: 'Immutable ledger tracking automated rules, ML predictions, and human analyst overrides.',
    },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen text-[#16181D] font-sans">
        <LandingNavbar
          llmConfigured={Boolean(health?.llm_configured)}
          dbConnected={health?.database === 'connected'}
        />

        {/* FULLSCREEN STUDIO HERO — WARM STONE CANVAS + RIGHT 3D PAYMENT MACHINE */}
        <section
          id="overview"
          className="relative min-h-[100svh] flex flex-col justify-between overflow-hidden pt-20 pb-8"
        >
          {/* Full-Viewport Studio 3D Sculpture positioned asymmetrically on the right on desktop */}
          <div className="lg:absolute lg:inset-0 lg:left-[28%] xl:left-[32%] z-0 h-[360px] sm:h-[440px] lg:h-full order-2 lg:order-none pointer-events-none">
            <PaymentSculptureHero flowFilter={flowFilter} paused={scenePaused} />
          </div>

          {/* Left-Side Soft Studio Readability Wash on desktop so text sits crisply in open air */}
          <div
            aria-hidden="true"
            className="hidden lg:block pointer-events-none absolute inset-y-0 left-0 w-[56%] z-10 bg-gradient-to-r from-[#EDEAE4]/92 via-[#F2EFE9]/68 to-transparent"
          />

          {/* Main Left Asymmetric Foreground Lockup */}
          <div className="relative z-20 flex-1 max-w-7xl w-full mx-auto px-5 sm:px-8 lg:px-10 flex items-center py-6 sm:py-10 lg:py-12">
            <div className="max-w-[540px] space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.06, ease: HERO_EASE }}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/80 border border-[rgba(22,24,29,0.1)] shadow-xs font-mono text-[10px] uppercase tracking-[0.14em] text-[#5A5E67]"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#157A57]" />
                <span>Payment Risk Intelligence</span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.14, ease: HERO_EASE }}
                className="font-display text-5xl sm:text-6xl lg:text-[64px] font-semibold leading-[1.01] tracking-[-0.035em] text-[#16181D]"
              >
                See Risk Before It Becomes Fraud.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.24, ease: HERO_EASE }}
                className="text-base sm:text-[17px] text-[#5A5E67] leading-relaxed max-w-[46ch]"
              >
                Understand every transaction. Detect suspicious patterns. Make smarter payment decisions with explainable risk analysis built for modern financial teams.
              </motion.p>

              {/* VaultShield-inspired Tactile Pill CTAs */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.34, ease: HERO_EASE }}
                className="flex flex-wrap items-center gap-3.5 pt-2"
              >
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={scrollToIntelligence}
                  className="rp-pill-primary pl-6 pr-2.5 py-2.5 text-sm font-semibold cursor-pointer"
                >
                  <span>Explore Intelligence</span>
                  <span className="w-8 h-8 rounded-full bg-white text-[#16181D] inline-flex items-center justify-center ml-1">
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigate('/dashboard')}
                  className="rp-pill-secondary px-6 py-3.5 text-sm font-semibold cursor-pointer"
                >
                  <span>Launch Console</span>
                </motion.button>
              </motion.div>
            </div>
          </div>

          {/* Bottom Telemetry & Studio Sculpture Controls */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.44, ease: HERO_EASE }}
            className="relative z-20 max-w-7xl w-full mx-auto px-5 sm:px-8 lg:px-10 order-3"
          >
            <div className="rp-surface px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              {/* Live Backend Telemetry Strip */}
              <div className="grid grid-cols-3 gap-5 sm:gap-9 font-mono">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.12em] text-[#868A93] block">
                    Evaluated Flow
                  </span>
                  <span className="text-lg sm:text-xl font-semibold text-[#16181D]">
                    {stats ? stats.total_transactions.toLocaleString() : '—'}
                  </span>
                </div>
                <div className="border-l border-[rgba(22,24,29,0.1)] pl-5">
                  <span className="text-[10px] uppercase tracking-[0.12em] text-[#868A93] block">
                    Flagged Rate
                  </span>
                  <span className="text-lg sm:text-xl font-semibold text-[#C63636]">
                    {stats ? `${stats.fraud_rate}%` : '—'}
                  </span>
                </div>
                <div className="border-l border-[rgba(22,24,29,0.1)] pl-5">
                  <span className="text-[10px] uppercase tracking-[0.12em] text-[#868A93] block">
                    Clearing Store
                  </span>
                  <span
                    className={`text-xs sm:text-sm font-semibold uppercase mt-1 inline-flex items-center gap-1.5 ${
                      health?.database === 'connected' ? 'text-[#157A57]' : 'text-[#B46914]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        health?.database === 'connected' ? 'bg-[#157A57]' : 'bg-[#B46914]'
                      }`}
                    />
                    {health?.database === 'connected' ? 'Connected' : health ? 'Degraded' : 'Syncing'}
                  </span>
                </div>
              </div>

              {/* Studio Chamber Flow Isolators */}
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                <span className="uppercase tracking-[0.12em] text-[#868A93] mr-1 hidden sm:inline">
                  Chamber Lens:
                </span>
                {(
                  [
                    { id: 'all', label: 'All Flows', dot: 'bg-[#157A57]' },
                    { id: 'suspicious', label: 'Review Chute', dot: 'bg-[#B46914]' },
                    { id: 'blocked', label: 'Blocked Intercept', dot: 'bg-[#C63636]' },
                  ] as const
                ).map((item) => {
                  const active = flowFilter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFlowFilter(item.id)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full uppercase tracking-wider border cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#16181D] text-[#F6F4F0] border-[#16181D] font-semibold'
                          : 'bg-white/80 text-[#5A5E67] border-[rgba(22,24,29,0.12)] hover:border-[rgba(22,24,29,0.3)] hover:text-[#16181D]'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${item.dot}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setScenePaused((p) => !p)}
                  aria-pressed={scenePaused}
                  aria-label={scenePaused ? 'Resume 3D studio motion' : 'Pause 3D studio motion'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full uppercase tracking-wider bg-white/80 text-[#16181D] border border-[rgba(22,24,29,0.12)] hover:border-[rgba(22,24,29,0.3)] cursor-pointer transition-colors"
                >
                  {scenePaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                  <span>{scenePaused ? 'Resume' : 'Pause'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        </section>

        {/* PLATFORM ARCHITECTURE BAND — ASYMMETRIC STUDIO LAYOUT */}
        <section id="platform" className="py-16 sm:py-24 border-t border-[rgba(22,24,29,0.08)]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 space-y-12">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, ease: HERO_EASE }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end"
            >
              <div className="lg:col-span-7 space-y-3">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#23479E] block">
                  Platform Architecture // Composite v2
                </span>
                <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#16181D] leading-[1.06]">
                  Every clearing verdict is transparent, bounded, and auditable.
                </h2>
              </div>
              <div className="lg:col-span-5 lg:text-right">
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/85 border border-[rgba(22,24,29,0.1)] font-mono text-[11px] text-[#5A5E67]">
                  <ShieldCheck className="w-4 h-4 text-[#157A57]" />
                  <span>75% Behavioral + 25% Synthetic RF + Rule Floors</span>
                </span>
              </div>
            </motion.div>

            {/* Asymmetric Showcase: Obsidian Telemetry Chamber Summary + Ceramic Layers */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, ease: HERO_EASE }}
                className="lg:col-span-5 rp-surface-obsidian p-7 sm:p-8 flex flex-col justify-between space-y-8"
              >
                <div className="space-y-4">
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#868A93] block">
                    Deterministic Decision Equation
                  </span>
                  <h3 className="font-display text-3xl font-semibold text-[#F6F4F0] leading-tight">
                    No unexplainable black-box scores.
                  </h3>
                  <p className="text-sm text-[#A1A5AE] leading-relaxed">
                    Every transaction passing through the chamber separates cleanly into weighted signal scores, held-out ML probability, additive rule escalations, and hard guardrail floors.
                  </p>
                </div>

                <div className="space-y-3 pt-4 border-t border-white/10 font-mono text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#A1A5AE]">Behavioral Telemetry</span>
                    <span className="text-[#4F8F72] font-semibold">0.75 weight</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A1A5AE]">RandomForest Classifier</span>
                    <span className="text-[#88A9F2] font-semibold">0.25 weight</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A1A5AE]">Rule Escalation Cap</span>
                    <span className="text-[#E6A259] font-semibold">+20.0 max</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A1A5AE]">Policy Guardrails</span>
                    <span className="text-[#EF7B7B] font-semibold">55 / 80 floor</span>
                  </div>
                </div>
              </motion.div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
                {pipelineLayers.map((layer, idx) => {
                  const Icon = layer.icon;
                  return (
                    <motion.article
                      key={layer.num}
                      initial={{ opacity: 0, y: 14 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.45, delay: idx * 0.06, ease: HERO_EASE }}
                      className="rp-surface-elevated p-6 flex flex-col justify-between space-y-5"
                    >
                      <div className="space-y-3.5">
                        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider">
                          <span className="text-[#23479E] font-semibold">{layer.num}</span>
                          <span className="text-[#868A93]">{layer.weight}</span>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-[#F1EEE8] border border-[rgba(22,24,29,0.08)] flex items-center justify-center text-[#16181D]">
                          <Icon className="w-4 h-4" />
                        </div>
                        <h3 className="font-display text-xl font-semibold text-[#16181D]">
                          {layer.title}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-[#5A5E67] leading-relaxed">
                          {layer.desc}
                        </p>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* INTELLIGENCE WORKSPACE DIRECTORY */}
        <section
          id="intelligence"
          className="py-16 sm:py-24 border-t border-[rgba(22,24,29,0.08)] bg-[#F6F4F0]/60"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 space-y-10">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, ease: HERO_EASE }}
              className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
            >
              <div>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#23479E] block">
                  Analyst Environment // 6 Modules
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#16181D] mt-1.5">
                  Explore the Operations Workspace
                </h2>
              </div>
              <Link
                to="/dashboard"
                className="rp-pill-secondary px-5 py-2.5 text-xs font-semibold"
              >
                <span>Open Operations Console</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </motion.div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {workspaceModules.map((mod, idx) => (
                <motion.div
                  key={mod.path}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.4, delay: idx * 0.05, ease: HERO_EASE }}
                >
                  <Link
                    to={mod.path}
                    className="group h-full rp-surface-elevated p-6 hover:-translate-y-1 hover:border-[rgba(22,24,29,0.24)] transition-all duration-200 flex flex-col justify-between space-y-5"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F1EEE8] text-[#16181D] font-semibold">
                          {mod.code}
                        </span>
                        <ArrowUpRight className="w-4 h-4 text-[#868A93] group-hover:text-[#16181D] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                      <h3 className="font-display text-2xl font-semibold text-[#16181D] group-hover:text-[#23479E] transition-colors">
                        {mod.label}
                      </h3>
                      <p className="text-xs sm:text-[13px] text-[#5A5E67] leading-relaxed">
                        {mod.desc}
                      </p>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* DOCUMENTATION & TRANSPARENCY + ABOUT FOOTER */}
        <section
          id="documentation"
          className="py-14 border-t border-[rgba(22,24,29,0.08)]"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-2.5">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#157A57] block">
                Documentation &amp; Benchmark Disclosure
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#16181D]">
                Synthetic Model Governance &amp; Full Audit Traceability
              </h2>
              <p className="text-sm text-[#5A5E67] leading-relaxed max-w-2xl">
                RiskPilot-AI pairs deterministic financial guardrails with a RandomForest benchmark trained on 15,000 synthetic transactions (0.8% fraud rate). All thresholds, feature sensitivities, and manual analyst overrides remain explicitly documented.
              </p>
            </div>
            <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-3">
              <Link
                to="/model-evaluation"
                className="rp-pill-secondary px-5 py-2.5 text-xs font-semibold"
              >
                Inspect Model Metrics
              </Link>
              <Link
                to="/audit-logs"
                className="rp-pill-primary px-5 py-2.5 text-xs font-semibold"
              >
                Inspect Audit Ledger
              </Link>
            </div>
          </div>
        </section>

        <footer
          id="about"
          className="border-t border-[rgba(22,24,29,0.1)] bg-[#EAE6DE]/75 py-8"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <RiskPilotLogo compact />
              <div className="font-mono text-[11px] text-[#5A5E67]">
                <span className="text-[#16181D] font-semibold">RiskPilot-AI</span> — Payment Risk Intelligence Platform (Synthetic Benchmark Demo).
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-5 font-mono text-[11px] text-[#5A5E67]">
              <Link to="/dashboard" className="hover:text-[#16181D] transition-colors">
                Console
              </Link>
              <Link to="/simulator" className="hover:text-[#16181D] transition-colors">
                Simulator
              </Link>
              <Link to="/model-evaluation" className="hover:text-[#16181D] transition-colors">
                Model Lab
              </Link>
              <Link to="/audit-logs" className="hover:text-[#16181D] transition-colors">
                Audit Trail
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
};
