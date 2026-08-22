import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, ArrowUpRight } from 'lucide-react';
import { 
  ResponsiveContainer, XAxis, YAxis, Tooltip, 
  CartesianGrid, PieChart, Pie, Cell, AreaChart, Area 
} from 'recharts';
import gsap from 'gsap';
import type { DashboardStats } from '../types';
import { DecisionBadge } from '../components/common/RiskBadge';
import { getApiUrl } from '../config/api';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchStats = () => {
    setLoading(true);
    fetch(getApiUrl('/api/dashboard'))
      .then((res) => res.json())
      .then((data) => {
        setStats(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load dashboard stats:', err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    if (!loading && stats && containerRef.current) {
      gsap.fromTo(
        containerRef.current.querySelectorAll('.gsap-fade-up'),
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.35, stagger: 0.04, ease: 'power2.out' }
      );
    }
  }, [loading, stats]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex items-center space-x-3 text-[#8A857C] font-mono text-xs">
          <RefreshCw className="w-4 h-4 animate-spin text-[#8B3A2A]" />
          <span>[ INITIALIZING OPERATIONS CONSOLE ]</span>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="p-8 text-center font-mono text-xs text-[#8A857C]">
        Failed to load operational telemetry. Verify backend server status.
      </div>
    );
  }

  return (
    <div ref={containerRef} className="space-y-8 pb-12">
      {/* Hero / Overview Section — Technical Poster Format */}
      <div className="gsap-fade-up border-b border-[#2E2E2E] pb-6 space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#8B3A2A]">
            [ RISK ENGINE // OVERVIEW ]
          </span>
          <div className="flex items-center space-x-3">
            <span className="font-mono text-[10px] text-[#706B63]">LIVE TELEMETRY STREAM</span>
            <button
              onClick={fetchStats}
              className="px-2.5 py-1 font-mono text-[10px] text-[#C8C4BC] bg-[#242424] hover:bg-[#2A2A2A] border border-[#3A3A3A] transition-colors cursor-pointer"
            >
              REFRESH
            </button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F0ECE1] font-sans">
              PAYMENT RISK<br />OPERATIONS CONSOLE
            </h1>
            <p className="text-xs text-[#8A857C] mt-2 max-w-2xl leading-relaxed font-sans">
              Real-time transaction intelligence across ML classification / deterministic rules / risk signals / AI investigation.
            </p>
          </div>

          <div className="font-mono text-xs text-right border-l-2 border-[#8B3A2A] pl-4 py-1">
            <div className="text-[10px] text-[#706B63] uppercase">ENGINE STATUS</div>
            <div className="text-[#4E8752] font-bold flex items-center gap-1.5 justify-end">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4E8752] animate-pulse"></span>
              ONLINE // LOW LATENCY
            </div>
          </div>
        </div>
      </div>

      {/* Operational Financial Terminal Metrics Readouts */}
      <div className="gsap-fade-up grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 py-2 border-b border-[#2E2E2E]">
        {/* Transactions Analyzed */}
        <div className="space-y-1">
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#706B63] block">
            TRANSACTIONS ANALYZED
          </span>
          <div className="font-mono text-3xl font-extrabold text-[#F0ECE1]">
            {stats.total_transactions.toLocaleString()}
          </div>
          <div className="font-mono text-[10px] text-[#8A857C] pt-1">
            Approve: <span className="text-[#4E8752] font-bold">{stats.approved_count}</span> | Review: <span className="text-[#C28E38] font-bold">{stats.review_count}</span> | Block: <span className="text-[#A84332] font-bold">{stats.blocked_count}</span>
          </div>
        </div>

        {/* Fraud / Risk Rate */}
        <div className="space-y-1 sm:border-l border-[#2E2E2E] sm:pl-6">
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#706B63] block">
            FRAUD / RISK RATE
          </span>
          <div className="font-mono text-3xl font-extrabold text-[#A84332]">
            {stats.fraud_rate}%
          </div>
          <div className="font-mono text-[10px] text-[#8A857C] pt-1">
            Avg System Score: <span className="text-[#C8C4BC] font-bold">{stats.avg_risk_score}/100</span>
          </div>
        </div>

        {/* Settled Volume */}
        <div className="space-y-1 lg:border-l border-[#2E2E2E] lg:pl-6">
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#706B63] block">
            SETTLED VOLUME
          </span>
          <div className="font-mono text-3xl font-extrabold text-[#C8C4BC]">
            ${stats.total_volume.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="font-mono text-[10px] text-[#4E8752] pt-1">
            VERIFIED CLEAN CAPITAL
          </div>
        </div>

        {/* Amount at Risk */}
        <div className="space-y-1 sm:border-l border-[#2E2E2E] sm:pl-6">
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#706B63] block">
            AMOUNT AT RISK
          </span>
          <div className="font-mono text-3xl font-extrabold text-[#C28E38]">
            ${stats.amount_at_risk.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="font-mono text-[10px] text-[#C28E38] pt-1">
            HELD IN REVIEW / BLOCKED
          </div>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Risk Trend over 7 Days */}
        <div className="gsap-fade-up lg:col-span-2 bg-[#202020] p-5 border border-[#2E2E2E] space-y-4">
          <div className="flex items-center justify-between border-b border-[#2A2A2A] pb-3">
            <div>
              <span className="font-mono text-[10px] text-[#8B3A2A] uppercase font-bold block">[ TREND // 7-DAY ]</span>
              <h3 className="font-bold text-[#F0ECE1] text-sm font-sans mt-0.5">Average Risk Score Trajectory</h3>
            </div>
            <span className="font-mono text-[10px] text-[#706B63]">SYSTEM TELEMETRY</span>
          </div>

          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.risk_trend}>
                <defs>
                  <linearGradient id="scoreColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B3A2A" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#8B3A2A" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="2 2" vertical={false} stroke="#2E2E2E" />
                <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#706B63', fontFamily: 'JetBrains Mono' }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#706B63', fontFamily: 'JetBrains Mono' }} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#141414', borderRadius: '0px', border: '1px solid #3A3A3A', color: '#C8C4BC', fontSize: '11px', fontFamily: 'JetBrains Mono' }}
                  itemStyle={{ color: '#E0A84D' }}
                />
                <Area type="monotone" dataKey="avg_score" stroke="#8B3A2A" strokeWidth={2} fillOpacity={1} fill="url(#scoreColor)" name="Avg Risk Score" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Risk Level Distribution Donut */}
        <div className="gsap-fade-up bg-[#202020] p-5 border border-[#2E2E2E] flex flex-col justify-between">
          <div className="border-b border-[#2A2A2A] pb-3">
            <span className="font-mono text-[10px] text-[#8B3A2A] uppercase font-bold block">[ BREAKDOWN // SEVERITY ]</span>
            <h3 className="font-bold text-[#F0ECE1] text-sm font-sans mt-0.5">Risk Level Distribution</h3>
          </div>

          <div className="h-44 my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.risk_distribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={42}
                  outerRadius={65}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {stats.risk_distribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={
                      entry.name === 'LOW' ? '#4E8752' :
                      entry.name === 'MEDIUM' ? '#C28E38' :
                      entry.name === 'HIGH' ? '#A84332' : '#D94132'
                    } />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#141414', borderRadius: '0px', border: '1px solid #3A3A3A', color: '#C8C4BC', fontSize: '11px', fontFamily: 'JetBrains Mono' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            {stats.risk_distribution.map((item, idx) => (
              <div key={idx} className="flex items-center space-x-2 p-1.5 bg-[#141414] border border-[#2E2E2E]">
                <span className="w-2 h-2 shrink-0" style={{ backgroundColor: 
                  item.name === 'LOW' ? '#4E8752' :
                  item.name === 'MEDIUM' ? '#C28E38' :
                  item.name === 'HIGH' ? '#A84332' : '#D94132'
                }} />
                <span className="text-[#8A857C] truncate text-[10px]">{item.name}:</span>
                <span className="font-bold text-[#C8C4BC] ml-auto text-[10px]">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Grid: Recent Suspicious Feed & AI Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Suspicious Transactions Data Terminal Table */}
        <div className="gsap-fade-up lg:col-span-2 bg-[#202020] border border-[#2E2E2E]">
          <div className="p-4 border-b border-[#2E2E2E] flex items-center justify-between">
            <div>
              <span className="font-mono text-[10px] text-[#8B3A2A] uppercase font-bold block">[ FEED // RECENT FLAGGED ]</span>
              <h3 className="font-bold text-[#F0ECE1] text-sm font-sans mt-0.5">High Severity Telemetry</h3>
            </div>
            <button
              onClick={() => navigate('/transactions?decision=REVIEW')}
              className="font-mono text-[11px] text-[#8B3A2A] hover:text-[#A34533] flex items-center gap-1 cursor-pointer"
            >
              <span>VIEW ALL</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-[#141414] text-[#706B63] uppercase text-[10px] font-semibold border-b border-[#2E2E2E]">
                <tr>
                  <th className="py-2.5 px-3">Transaction ID</th>
                  <th className="py-2.5 px-3">Amount</th>
                  <th className="py-2.5 px-3">Merchant</th>
                  <th className="py-2.5 px-3">Location</th>
                  <th className="py-2.5 px-3">Score</th>
                  <th className="py-2.5 px-3">Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2E2E2E]/60">
                {stats.recent_suspicious.map((tx) => (
                  <tr
                    key={tx.id}
                    onClick={() => navigate(`/investigation/${tx.transaction_id}`)}
                    className="hover:bg-[#2A2A2A] cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-3 font-bold text-[#C8C4BC]">{tx.transaction_id}</td>
                    <td className="py-2.5 px-3 font-bold text-[#F0ECE1]">${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="py-2.5 px-3 text-[#8A857C] truncate max-w-[110px] font-sans">{tx.merchant_name}</td>
                    <td className="py-2.5 px-3 text-[#706B63]">{tx.location_city}, {tx.location_country}</td>
                    <td className="py-2.5 px-3 font-bold">
                      <span className={tx.risk_score >= 80 ? 'text-[#D94132]' : tx.risk_score >= 60 ? 'text-[#C28E38]' : 'text-[#4E8752]'}>
                        {tx.risk_score}/100
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <DecisionBadge decision={tx.decision} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* AI System Ticker / Alerts */}
        <div className="gsap-fade-up bg-[#202020] p-5 border border-[#2E2E2E] space-y-4">
          <div className="flex items-center justify-between border-b border-[#2E2E2E] pb-3">
            <div>
              <span className="font-mono text-[10px] text-[#8B3A2A] uppercase font-bold block">[ INTELLIGENCE // ALERTS ]</span>
              <h3 className="font-bold text-[#F0ECE1] text-sm font-sans mt-0.5">System Alerts Feed</h3>
            </div>
            <span className="w-2 h-2 bg-[#8B3A2A]"></span>
          </div>

          <div className="space-y-3 font-mono">
            {stats.ai_alerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-3 border text-xs space-y-1 ${
                  alert.type === 'CRITICAL'
                    ? 'bg-[#D94132]/10 border-[#D94132]/30 text-[#D94132]'
                    : alert.type === 'HIGH'
                    ? 'bg-[#C28E38]/10 border-[#C28E38]/30 text-[#E0A84D]'
                    : 'bg-[#141414] border-[#2E2E2E] text-[#C8C4BC]'
                }`}
              >
                <div className="flex items-center justify-between font-bold text-[11px]">
                  <span>{alert.title}</span>
                  <span className="text-[9px] font-normal text-[#706B63]">{alert.timestamp}</span>
                </div>
                <p className="text-[10px] leading-relaxed text-[#8A857C] font-sans">{alert.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
