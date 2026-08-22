import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, RefreshCw } from 'lucide-react';
import gsap from 'gsap';
import type { AuditLog } from '../types';
import { DecisionBadge } from '../components/common/RiskBadge';
import { getApiUrl } from '../config/api';

export const AuditLogsPage: React.FC = () => {
  const navigate = useNavigate();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchLogs = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);

    fetch(getApiUrl(`/api/audit-logs?${params.toString()}`))
      .then((res) => res.json())
      .then((data) => {
        setLogs(data || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load audit logs:', err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchLogs();
  }, [search]);

  useEffect(() => {
    if (!loading && containerRef.current) {
      gsap.fromTo(
        containerRef.current.querySelectorAll('.gsap-fade-up'),
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.35, stagger: 0.04, ease: 'power2.out' }
      );
    }
  }, [loading, logs]);

  return (
    <div ref={containerRef} className="space-y-6 pb-12 font-mono">
      {/* Technical Header */}
      <div className="gsap-fade-up border-b border-[#2E2E2E] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#8B3A2A] block">
            AUDIT // COMPLIANCE LOGS
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#F0ECE1] font-sans mt-0.5">
            IMMUTABLE SECURITY LEDGER
          </h1>
          <p className="text-xs text-[#8A857C] font-sans mt-1">
            Traceable log recording automated risk evaluations, ML anomaly outputs, and analyst decisions.
          </p>
        </div>

        <button
          onClick={fetchLogs}
          className="inline-flex items-center space-x-2 px-3 py-1.5 text-xs text-[#C8C4BC] bg-[#242424] hover:bg-[#2A2A2A] border border-[#3A3A3A] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>REFRESH LOGS</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="gsap-fade-up bg-[#202020] p-3 border border-[#2E2E2E]">
        <div className="relative">
          <Search className="w-4 h-4 text-[#706B63] absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search audit trail by Transaction ID, Actor, Decision, or Rules..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-[#141414] border border-[#2E2E2E] text-xs text-[#C8C4BC] placeholder-[#706B63] focus:outline-none focus:border-[#8B3A2A]"
          />
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="gsap-fade-up bg-[#202020] border border-[#2E2E2E]">
        {loading ? (
          <div className="py-20 text-center text-[#8A857C] text-xs flex items-center justify-center space-x-2">
            <RefreshCw className="w-4 h-4 animate-spin text-[#8B3A2A]" />
            <span>[ FETCHING COMPLIANCE TRAIL... ]</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="py-16 text-center text-[#706B63] text-xs">
            No audit records match search criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#141414] text-[#706B63] uppercase text-[10px] font-semibold border-b border-[#2E2E2E]">
                <tr>
                  <th className="py-2.5 px-3">TIMESTAMP</th>
                  <th className="py-2.5 px-3">TX-ID</th>
                  <th className="py-2.5 px-3">EVENT TYPE</th>
                  <th className="py-2.5 px-3">ACTOR</th>
                  <th className="py-2.5 px-3">SCORE</th>
                  <th className="py-2.5 px-3">TRIGGERED RULES</th>
                  <th className="py-2.5 px-3">AI REC</th>
                  <th className="py-2.5 px-3">DECISION</th>
                  <th className="py-2.5 px-3">VERSION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2E2E2E]/60">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#2A2A2A] transition-colors">
                    <td className="py-2.5 px-3 text-[#706B63] text-[10px]">
                      {new Date(log.timestamp).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'medium' })}
                    </td>
                    <td
                      onClick={() => navigate(`/investigation/${log.transaction_id}`)}
                      className="py-2.5 px-3 font-bold text-[#C8C4BC] hover:text-white cursor-pointer"
                    >
                      {log.transaction_id}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`px-1.5 py-0.2 text-[9px] font-bold ${
                        log.event_type === 'MANUAL_REVIEW_DECISION' ? 'bg-[#8B3A2A]/20 text-[#8B3A2A] border border-[#8B3A2A]/40' : 'bg-[#141414] text-[#8A857C] border border-[#2E2E2E]'
                      }`}>
                        {log.event_type}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[#8A857C]">{log.actor}</td>
                    <td className="py-2.5 px-3 font-bold text-[#F0ECE1]">{log.risk_score}/100</td>
                    <td className="py-2.5 px-3 text-[#8A857C] truncate max-w-[170px] font-sans">
                      {log.triggered_rules_summary || 'None'}
                    </td>
                    <td className="py-2.5 px-3 text-[#8A857C] font-semibold">{log.ai_decision || 'N/A'}</td>
                    <td className="py-2.5 px-3 font-sans">
                      <DecisionBadge decision={log.final_decision} />
                    </td>
                    <td className="py-2.5 px-3 text-[#706B63] text-[10px]">{log.system_version}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
