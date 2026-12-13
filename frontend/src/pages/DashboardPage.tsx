import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, RefreshCw } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { motion } from 'framer-motion';
import type { DashboardStats } from '../types';
import { DecisionBadge } from '../components/common/RiskBadge';
import { PageHeader } from '../components/common/PageHeader';
import { apiRequest } from '../config/api';

function resolveRiskColor(entry: { name: string; level?: string; color?: string }): string {
  const key = (entry.level || entry.name || '').toUpperCase();
  if (key.startsWith('LOW')) return '#157A57';
  if (key.startsWith('MEDIUM')) return '#B46914';
  if (key.startsWith('HIGH')) return '#C63636';
  if (key.startsWith('CRITICAL')) return '#16181D';
  return entry.color || '#868A93';
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [trendMode, setTrendMode] = useState<'score' | 'volume'>('score');

  const loadStats = useCallback(async (signal?: AbortSignal, showSpinner = false) => {
    if (showSpinner) setLoading(true);
    setError(null);
    try {
      const { data } = await apiRequest<DashboardStats>('/api/dashboard', { signal });
      if (!signal?.aborted) {
        setStats(data);
        setLoading(false);
      }
    } catch (err) {
      if (signal?.aborted) return;
      console.error('Failed to load dashboard stats:', err);
      setError(err instanceof Error ? err.message : 'Failed to load operational telemetry.');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const { data } = await apiRequest<DashboardStats>('/api/dashboard', {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setStats(data);
          setLoading(false);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error('Failed to load dashboard stats:', err);
        setError(err instanceof Error ? err.message : 'Failed to load operational telemetry.');
        setLoading(false);
      }
    })();
    return () => controller.abort();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-full bg-white/85 border border-[rgba(22,24,29,0.09)] font-mono text-xs text-[#5A5E67] shadow-xs">
          <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#23479E]" />
          <span>Initializing Operations Console…</span>
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-8 text-center rp-surface-elevated space-y-4">
        <p className="text-[#C63636] font-mono text-xs font-semibold">
          {error || 'Failed to load operational telemetry.'}
        </p>
        <button
          type="button"
          onClick={() => void loadStats(undefined, true)}
          className="rp-pill-primary px-5 py-2.5 text-xs font-semibold cursor-pointer"
        >
          Retry Telemetry
        </button>
      </div>
    );
  }

  const settledCapital = stats.settled_volume ?? stats.total_volume;
  const riskDistribution = stats.risk_distribution || [];
  const recentSuspicious = stats.recent_suspicious || [];
  const aiAlerts = stats.ai_alerts || [];

  const totalCount = Math.max(stats.total_transactions, 1);
  const approvePct = Math.round((stats.approved_count / totalCount) * 1000) / 10;
  const reviewPct = Math.round((stats.review_count / totalCount) * 1000) / 10;
  const blockPct = Math.round((stats.blocked_count / totalCount) * 1000) / 10;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE }}
      className="space-y-8 pb-12"
    >
      <PageHeader
        eyebrow="Operations Console // Live Telemetry"
        eyebrowTone="emerald"
        title="Payment Risk Intelligence"
        description="Aggregated clearing telemetry across behavioral signals, synthetic RandomForest classification, deterministic rule floors, and human analyst overrides."
        actions={
          <>
            <button
              type="button"
              onClick={() => void loadStats(undefined, true)}
              className="rp-pill-secondary px-4 py-2.5 text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/simulator')}
              className="rp-pill-primary px-5 py-2.5 text-xs font-semibold cursor-pointer"
            >
              <span>Launch Simulator</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </>
        }
      />

      {/* Asymmetric Clearing Architecture Strip (Avoids 4-equal generic boxes) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Primary Obsidian Capital Clearing Chamber */}
        <section className="lg:col-span-7 rp-surface-obsidian p-6 sm:p-7 flex flex-col justify-between space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A1A5AE]">
              Capital Clearing Position
            </span>
            <span className="font-mono text-[11px] text-[#A1A5AE]">
              Total Processed:{' '}
              <strong className="text-[#F6F4F0]">
                ${stats.total_volume.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#868A93] block">
                Settled Capital (Approved)
              </span>
              <div className="font-display text-3xl sm:text-4xl font-semibold text-[#5BC49B] mt-1">
                ${settledCapital.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="sm:border-l sm:border-white/10 sm:pl-6">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#868A93] block">
                Amount Held at Risk
              </span>
              <div className="font-display text-3xl sm:text-4xl font-semibold text-[#E8A964] mt-1">
                ${stats.amount_at_risk.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>

          {/* Proportional Clearing Flow Bar */}
          <div className="space-y-2.5 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
              <span className="text-[#5BC49B]">Approve {approvePct}%</span>
              <span className="text-[#E8A964]">Review {reviewPct}%</span>
              <span className="text-[#EE7878]">Block {blockPct}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-white/10 overflow-hidden flex">
              <div className="bg-[#4F8F72] h-full transition-all" style={{ width: `${approvePct}%` }} />
              <div className="bg-[#D48D3B] h-full transition-all" style={{ width: `${reviewPct}%` }} />
              <div className="bg-[#C63636] h-full transition-all" style={{ width: `${blockPct}%` }} />
            </div>
          </div>
        </section>

        {/* Companion Ceramic Telemetry Stack */}
        <section className="lg:col-span-5 rp-surface-elevated p-6 sm:p-7 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-4 border-b border-[rgba(22,24,29,0.08)]">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#868A93]">
              Throughput &amp; Flag Metrics
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold text-[#157A57]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#157A57]" />
              LIVE
            </span>
          </div>

          <div className="divide-y divide-[rgba(22,24,29,0.07)] my-1">
            <div className="py-3.5 flex items-baseline justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-[#5A5E67]">Transactions Analyzed</div>
                <div className="font-mono text-[10px] text-[#868A93] mt-0.5">
                  {stats.approved_count} approved · {stats.review_count} review · {stats.blocked_count} blocked
                </div>
              </div>
              <div className="font-display text-3xl font-semibold text-[#16181D]">
                {stats.total_transactions.toLocaleString()}
              </div>
            </div>

            <div className="py-3.5 flex items-baseline justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-[#5A5E67]">Flagged / Risk Rate</div>
                <div className="font-mono text-[10px] text-[#868A93] mt-0.5">Share routed to review or block</div>
              </div>
              <div className="font-display text-3xl font-semibold text-[#C63636]">
                {stats.fraud_rate}%
              </div>
            </div>

            <div className="pt-3.5 flex items-baseline justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-[#5A5E67]">Mean Composite Score</div>
                <div className="font-mono text-[10px] text-[#868A93] mt-0.5">75/25 blend + rule escalation</div>
              </div>
              <div className="font-mono text-2xl font-semibold text-[#23479E]">
                {stats.avg_risk_score}
                <span className="text-xs text-[#868A93] font-normal">/100</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Analytics Visualization Layer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rp-surface-elevated p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#23479E] block">
                7-Day Clearing Trajectory
              </span>
              <h2 className="font-display text-2xl font-semibold text-[#16181D] mt-0.5">
                {trendMode === 'score' ? 'Average Risk Score Trajectory' : 'Total vs At-Risk Capital Volume'}
              </h2>
            </div>

            <div className="inline-flex p-1 rounded-full bg-[#F1EEE8] border border-[rgba(22,24,29,0.08)] font-mono text-[10px]">
              <button
                type="button"
                onClick={() => setTrendMode('score')}
                className={`px-3.5 py-1.5 rounded-full cursor-pointer transition-colors ${
                  trendMode === 'score'
                    ? 'bg-[#16181D] text-[#F6F4F0] font-semibold'
                    : 'text-[#5A5E67] hover:text-[#16181D]'
                }`}
              >
                Risk Score
              </button>
              <button
                type="button"
                onClick={() => setTrendMode('volume')}
                className={`px-3.5 py-1.5 rounded-full cursor-pointer transition-colors ${
                  trendMode === 'volume'
                    ? 'bg-[#16181D] text-[#F6F4F0] font-semibold'
                    : 'text-[#5A5E67] hover:text-[#16181D]'
                }`}
              >
                Capital Volume
              </button>
            </div>
          </div>

          <div className="h-64">
            {stats.total_transactions === 0 ? (
              <div className="h-full flex flex-col items-center justify-center font-mono text-xs text-[#868A93] space-y-3">
                <span>No transaction telemetry recorded yet.</span>
                <button
                  type="button"
                  onClick={() => navigate('/simulator')}
                  className="rp-pill-primary px-4 py-2 text-[11px] font-semibold cursor-pointer"
                >
                  Run First Simulation
                </button>
              </div>
            ) : trendMode === 'score' ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.risk_trend || []}>
                  <defs>
                    <linearGradient id="studioScoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#23479E" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#23479E" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(22,24,29,0.08)" />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#868A93', fontFamily: 'IBM Plex Mono' }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#868A93', fontFamily: 'IBM Plex Mono' }} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#16181D', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.12)', color: '#F6F4F0', fontSize: '11px', fontFamily: 'IBM Plex Mono' }}
                  />
                  <Area type="monotone" dataKey="avg_score" stroke="#23479E" strokeWidth={2.2} fillOpacity={1} fill="url(#studioScoreGrad)" name="Avg Risk Score" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.volume_trend || []}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(22,24,29,0.08)" />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#868A93', fontFamily: 'IBM Plex Mono' }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#868A93', fontFamily: 'IBM Plex Mono' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#16181D', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.12)', color: '#F6F4F0', fontSize: '11px', fontFamily: 'IBM Plex Mono' }}
                  />
                  <Area type="monotone" dataKey="total_volume" stroke="#157A57" strokeWidth={2} fill="#157A57" fillOpacity={0.14} name="Total Volume ($)" />
                  <Area type="monotone" dataKey="blocked_volume" stroke="#C63636" strokeWidth={2} fill="#C63636" fillOpacity={0.18} name="At-Risk Volume ($)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Severity Distribution Ring */}
        <div className="rp-surface-elevated p-6 flex flex-col justify-between">
          <div>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5A5E67] block">
              Severity Breakdown
            </span>
            <h2 className="font-display text-2xl font-semibold text-[#16181D] mt-0.5">
              Risk Distribution
            </h2>
          </div>

          {stats.total_transactions === 0 || riskDistribution.length === 0 ? (
            <div className="py-16 text-center font-mono text-xs text-[#868A93]">
              No distribution data available.
            </div>
          ) : (
            <>
              <div className="h-44 my-2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={riskDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={46}
                      outerRadius={68}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {riskDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={resolveRiskColor(entry)} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#16181D', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.12)', color: '#F6F4F0', fontSize: '11px', fontFamily: 'IBM Plex Mono' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                {riskDistribution.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F1EEE8] border border-[rgba(22,24,29,0.06)]">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: resolveRiskColor(item) }} />
                    <span className="text-[#5A5E67] truncate text-[10px]">{item.level || item.name}</span>
                    <span className="font-semibold text-[#16181D] ml-auto text-[11px]">{item.value}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Workspace Grid: Recent Flagged Transactions + Telemetry Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rp-surface-elevated overflow-hidden">
          <div className="p-6 pb-4 border-b border-[rgba(22,24,29,0.08)] flex items-center justify-between gap-4">
            <div>
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C63636] block">
                Flagged Activity
              </span>
              <h2 id="dashboard-flagged-caption" className="font-display text-2xl font-semibold text-[#16181D] mt-0.5">
                Recent High-Severity Activity
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/transactions?decision=REVIEW,BLOCK')}
              className="rp-pill-secondary px-4 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentSuspicious.length === 0 ? (
            <div className="py-12 text-center font-mono text-xs text-[#868A93]">
              No high-severity or flagged transactions recorded.
            </div>
          ) : (
            <div tabIndex={0} role="region" aria-labelledby="dashboard-flagged-caption" className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F1EEE8]/75 text-[#5A5E67] font-mono uppercase text-[10px] font-semibold border-b border-[rgba(22,24,29,0.08)]">
                  <tr>
                    <th className="py-3 px-4 whitespace-nowrap">Transaction</th>
                    <th className="py-3 px-4 whitespace-nowrap">Amount</th>
                    <th className="py-3 px-4 whitespace-nowrap">Merchant</th>
                    <th className="py-3 px-4 whitespace-nowrap">Location</th>
                    <th className="py-3 px-4 whitespace-nowrap">Score</th>
                    <th className="py-3 px-4 whitespace-nowrap">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(22,24,29,0.06)]">
                  {recentSuspicious.map((tx) => (
                    <tr
                      key={tx.id}
                      onClick={() => navigate(`/investigation/${tx.transaction_id}`)}
                      className="hover:bg-[#F6F4F0] cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-semibold text-[#16181D] whitespace-nowrap">
                        {tx.transaction_id}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-[#16181D] whitespace-nowrap">
                        ${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 text-[#5A5E67] truncate max-w-[150px]">{tx.merchant_name}</td>
                      <td className="py-3 px-4 text-[#868A93] whitespace-nowrap">
                        {tx.location_city}, {tx.location_country}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold whitespace-nowrap">
                        <span className={tx.risk_score >= 80 ? 'text-[#C63636]' : tx.risk_score >= 60 ? 'text-[#B46914]' : 'text-[#157A57]'}>
                          {tx.risk_score}/100
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <DecisionBadge decision={tx.decision} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Obsidian Rule & Diagnostic Alerts Panel */}
        <div className="rp-surface-obsidian p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
            <div>
              <span className="font-mono text-[10px] text-[#A1A5AE] uppercase tracking-[0.14em] block">
                Rule Diagnostics
              </span>
              <h2 className="font-display text-2xl font-semibold text-[#F6F4F0] mt-0.5">
                System Telemetry Alerts
              </h2>
            </div>
            <span className="w-2 h-2 rounded-full bg-[#E8A964]" />
          </div>

          <div className="space-y-3">
            {aiAlerts.length === 0 ? (
              <div className="p-4 rounded-xl bg-white/5 border border-white/10 font-mono text-xs text-[#868A93]">
                No active telemetry alerts. Run a simulation to populate system diagnostics.
              </div>
            ) : (
              aiAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                    alert.type === 'CRITICAL'
                      ? 'bg-[#C63636]/18 border-[#C63636]/45 text-[#F6F4F0]'
                      : alert.type === 'HIGH'
                      ? 'bg-[#B46914]/15 border-[#B46914]/40 text-[#F6F4F0]'
                      : 'bg-white/5 border-white/10 text-[#E5E3DD]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono font-semibold text-[11px]">
                    <span>{alert.title}</span>
                    <span className="text-[10px] font-normal text-[#A1A5AE]">{alert.timestamp}</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#C8CBD2]">{alert.description}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
