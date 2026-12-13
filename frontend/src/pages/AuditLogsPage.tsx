import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Filter, RefreshCw, Search } from 'lucide-react';
import { motion } from 'framer-motion';
import type { AuditLog } from '../types';
import { DecisionBadge } from '../components/common/RiskBadge';
import { PageHeader } from '../components/common/PageHeader';
import { apiRequest } from '../config/api';

const PAGE_LIMIT = 50;

export const AuditLogsPage: React.FC = () => {
  const navigate = useNavigate();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [eventType, setEventType] = useState<string>('ALL');
  const [page, setPage] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadLogs = useCallback(
    async (signal?: AbortSignal, showSpinner = false) => {
      if (showSpinner) setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
      if (eventType !== 'ALL') params.set('event_type', eventType);
      params.set('limit', String(PAGE_LIMIT));
      params.set('offset', String((page - 1) * PAGE_LIMIT));

      try {
        const { data, response } = await apiRequest<AuditLog[]>(
          `/api/audit-logs?${params.toString()}`,
          { signal }
        );
        if (!signal?.aborted) {
          const list = Array.isArray(data) ? data : [];
          const headerTotal = parseInt(response.headers.get('X-Total-Count') || '', 10);
          setLogs(list);
          setTotalCount(Number.isFinite(headerTotal) ? headerTotal : list.length);
          setLoading(false);
        }
      } catch (err) {
        if (signal?.aborted) return;
        console.error('Failed to load audit logs:', err);
        setError(err instanceof Error ? err.message : 'Failed to load audit logs.');
        setLoading(false);
      }
    },
    [debouncedSearch, eventType, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadLogs(controller.signal, false);
    return () => controller.abort();
  }, [loadLogs]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_LIMIT));

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6 pb-12"
    >
      <PageHeader
        eyebrow="Compliance // Immutable Trail"
        eyebrowTone="neutral"
        headingId="audit-logs-heading"
        title="Compliance Audit Trail"
        description={`Traceable record of automated evaluations, ML outputs, and analyst decision overrides (${totalCount.toLocaleString()} entries).`}
        actions={
          <button
            type="button"
            onClick={() => void loadLogs(undefined, true)}
            className="rp-pill-secondary px-4 py-2.5 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Logs</span>
          </button>
        }
      />

      {/* Search & Event Filter */}
      <div className="rp-surface-elevated p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#868A93] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            id="audit-search-input"
            name="search"
            type="search"
            aria-label="Search audit logs"
            placeholder="Search audit trail by Transaction ID, Actor, Decision, or Rules…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#F1EEE8] border border-[rgba(22,24,29,0.1)] font-mono text-xs text-[#16181D] placeholder-[#868A93] focus:outline-none focus:border-[#23479E]"
          />
        </div>

        <label
          htmlFor="audit-event-select"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#F1EEE8] border border-[rgba(22,24,29,0.1)] font-mono text-xs"
        >
          <Filter className="w-3 h-3 text-[#868A93]" />
          <span className="text-[#5A5E67] text-[10px] uppercase font-semibold">Event:</span>
          <select
            id="audit-event-select"
            name="event_type"
            value={eventType}
            onChange={(e) => {
              setEventType(e.target.value);
              setPage(1);
              setLoading(true);
            }}
            className="bg-transparent text-xs font-semibold text-[#16181D] focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Events</option>
            <option value="TRANSACTION_ANALYZED">TRANSACTION_ANALYZED</option>
            <option value="MANUAL_REVIEW_DECISION">MANUAL_REVIEW_DECISION</option>
          </select>
        </label>
      </div>

      {/* Audit Table */}
      <div className="rp-surface-elevated overflow-hidden">
        {loading ? (
          <div className="py-20 text-center font-mono text-[#5A5E67] text-xs flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-[#23479E]" />
            <span>Fetching compliance trail…</span>
          </div>
        ) : error ? (
          <div className="py-16 text-center space-y-3">
            <p className="font-mono text-xs text-[#C63636] font-semibold">{error}</p>
            <button
              type="button"
              onClick={() => void loadLogs(undefined, true)}
              className="rp-pill-primary px-5 py-2 text-xs font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : logs.length === 0 ? (
          <div className="py-16 text-center font-mono text-[#868A93] text-xs">
            No audit records match search criteria.
          </div>
        ) : (
          <div tabIndex={0} role="region" aria-labelledby="audit-logs-heading" className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F1EEE8]/85 text-[#5A5E67] font-mono uppercase text-[10px] font-semibold border-b border-[rgba(22,24,29,0.09)]">
                <tr>
                  <th className="py-3 px-2.5 xl:px-3 whitespace-nowrap">Timestamp</th>
                  <th className="py-3 px-2.5 xl:px-3 whitespace-nowrap">Transaction</th>
                  <th className="py-3 px-2.5 xl:px-3 whitespace-nowrap">Event Type</th>
                  <th className="py-3 px-2.5 xl:px-3 whitespace-nowrap">Actor</th>
                  <th className="py-3 px-2.5 xl:px-3 whitespace-nowrap">Score</th>
                  <th className="py-3 px-2.5 xl:px-3 whitespace-nowrap">Triggered Rules</th>
                  <th className="py-3 px-2.5 xl:px-3 whitespace-nowrap">AI Rec</th>
                  <th className="py-3 px-2.5 xl:px-3 whitespace-nowrap">Decision</th>
                  <th className="py-3 px-2.5 xl:px-3 whitespace-nowrap">Version</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(22,24,29,0.06)]">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F6F4F0] transition-colors">
                    <td className="py-2.5 px-2.5 xl:px-3 font-mono text-[#868A93] text-[10px] whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString(undefined, { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td
                      onClick={() => navigate(`/investigation/${log.transaction_id}`)}
                      className="py-2.5 px-2.5 xl:px-3 font-mono font-semibold text-[#23479E] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      {log.transaction_id}
                    </td>
                    <td className="py-2.5 px-2.5 xl:px-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full font-mono text-[9px] font-semibold ${
                          log.event_type === 'MANUAL_REVIEW_DECISION'
                            ? 'bg-[#23479E]/12 text-[#23479E]'
                            : 'bg-[#F1EEE8] text-[#5A5E67]'
                        }`}
                      >
                        {log.event_type === 'TRANSACTION_ANALYZED' ? 'ANALYZED' : 'MANUAL_DECISION'}
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5 xl:px-3 font-mono text-[#5A5E67] text-[11px] truncate max-w-[125px]">{log.actor}</td>
                    <td className="py-2.5 px-2.5 xl:px-3 font-mono font-semibold text-[#16181D] whitespace-nowrap">
                      {log.risk_score}/100
                    </td>
                    <td className="py-2.5 px-2.5 xl:px-3 text-[#5A5E67] truncate max-w-[130px]">
                      {log.triggered_rules_summary || 'None'}
                    </td>
                    <td className="py-2.5 px-2.5 xl:px-3 font-mono text-[#5A5E67] font-semibold text-[11px] whitespace-nowrap">
                      {log.ai_decision || 'N/A'}
                    </td>
                    <td className="py-2.5 px-2.5 xl:px-3 whitespace-nowrap">
                      <DecisionBadge decision={log.final_decision} />
                    </td>
                    <td className="py-2.5 px-2.5 xl:px-3 font-mono text-[#868A93] text-[10px] whitespace-nowrap">
                      {log.system_version}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="px-5 py-3.5 bg-[#F1EEE8]/75 border-t border-[rgba(22,24,29,0.08)] flex items-center justify-between font-mono text-xs text-[#5A5E67]">
          <span>
            Page <strong className="text-[#16181D]">{page}</strong> of{' '}
            <strong className="text-[#16181D]">{totalPages}</strong> ({totalCount.toLocaleString()} records)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous page"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="w-8 h-8 rounded-full bg-white border border-[rgba(22,24,29,0.14)] flex items-center justify-center text-[#16181D] hover:border-[#16181D] disabled:opacity-35 cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next page"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="w-8 h-8 rounded-full bg-white border border-[rgba(22,24,29,0.14)] flex items-center justify-center text-[#16181D] hover:border-[#16181D] disabled:opacity-35 cursor-pointer transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
