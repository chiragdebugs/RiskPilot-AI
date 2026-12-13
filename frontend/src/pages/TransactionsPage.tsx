import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Filter, RefreshCw, Search } from 'lucide-react';
import { motion } from 'framer-motion';
import type { Transaction } from '../types';
import { DecisionBadge, RiskLevelBadge } from '../components/common/RiskBadge';
import { PageHeader } from '../components/common/PageHeader';
import { apiRequest } from '../config/api';

interface TransactionsApiResponse {
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  items: Transaction[];
}

export const TransactionsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const searchParam = searchParams.get('search') || '';
  const decision = searchParams.get('decision') || 'ALL';
  const riskLevel = searchParams.get('risk_level') || 'ALL';
  const sortBy = searchParams.get('sort_by') || 'timestamp';
  const sortOrder = searchParams.get('sort_order') || 'desc';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const [searchInput, setSearchInput] = useState<string>(searchParam);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);

  useEffect(() => {
    if (searchInput === searchParam) return;
    const timer = window.setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (searchInput.trim()) {
        next.set('search', searchInput);
      } else {
        next.delete('search');
      }
      next.set('page', '1');
      setSearchParams(next);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, searchParam, searchParams, setSearchParams]);

  const loadTransactions = useCallback(
    async (signal?: AbortSignal, showSpinner = false) => {
      if (showSpinner) setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (searchParam) params.set('search', searchParam);
      if (decision !== 'ALL') params.set('decision', decision);
      if (riskLevel !== 'ALL') params.set('risk_level', riskLevel);
      params.set('sort_by', sortBy);
      params.set('sort_order', sortOrder);
      params.set('page', page.toString());
      params.set('limit', '15');

      try {
        const { data } = await apiRequest<TransactionsApiResponse>(
          `/api/transactions?${params.toString()}`,
          { signal }
        );
        if (!signal?.aborted) {
          setTransactions(data.items || []);
          setTotalPages(Math.max(1, data.total_pages || 1));
          setTotalCount(data.total || 0);
          setLoading(false);
        }
      } catch (err) {
        if (signal?.aborted) return;
        console.error('Failed to fetch transactions:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch transactions.');
        setLoading(false);
      }
    },
    [searchParam, decision, riskLevel, sortBy, sortOrder, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadTransactions(controller.signal, false);
    return () => controller.abort();
  }, [loadTransactions]);

  const updateFilter = (key: string, value: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (value && value !== 'ALL') {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    newParams.set('page', '1');
    setSearchParams(newParams);
  };

  const handleSortChange = (val: string) => {
    const [col, ord] = val.split(':');
    const newParams = new URLSearchParams(searchParams);
    newParams.set('sort_by', col);
    newParams.set('sort_order', ord);
    newParams.set('page', '1');
    setSearchParams(newParams);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      const newParams = new URLSearchParams(searchParams);
      newParams.set('page', newPage.toString());
      setSearchParams(newParams);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6 pb-12"
    >
      <PageHeader
        eyebrow="Ledger // Payment Activity"
        eyebrowTone="cobalt"
        headingId="transactions-table-heading"
        title="Transaction Telemetry Ledger"
        description={`Evaluated payment records (${totalCount.toLocaleString()} matching records). Select any transaction to inspect full signal, ML, and rule attribution.`}
        actions={
          <button
            type="button"
            onClick={() => void loadTransactions(undefined, true)}
            className="rp-pill-secondary px-4 py-2.5 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        }
      />

      {/* Unified Studio Filter Bar */}
      <div className="rp-surface-elevated p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#868A93] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            id="tx-search-input"
            name="search"
            type="search"
            aria-label="Search transactions"
            placeholder="Search TX-ID, Customer, Merchant, City, Device…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#F1EEE8] border border-[rgba(22,24,29,0.1)] text-xs font-mono text-[#16181D] placeholder-[#868A93] focus:outline-none focus:border-[#23479E]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs">
          <label htmlFor="tx-decision-select" className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F1EEE8] border border-[rgba(22,24,29,0.1)]">
            <Filter className="w-3 h-3 text-[#868A93]" />
            <span className="text-[10px] uppercase text-[#5A5E67] font-semibold">Decision:</span>
            <select
              id="tx-decision-select"
              name="decision"
              value={decision}
              onChange={(e) => updateFilter('decision', e.target.value)}
              className="bg-transparent text-xs text-[#16181D] font-semibold focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Decisions</option>
              <option value="APPROVE">Approve</option>
              <option value="REVIEW">Review</option>
              <option value="BLOCK">Block</option>
              <option value="REVIEW,BLOCK">Flagged Only</option>
            </select>
          </label>

          <label htmlFor="tx-level-select" className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F1EEE8] border border-[rgba(22,24,29,0.1)]">
            <span className="text-[10px] uppercase text-[#5A5E67] font-semibold">Level:</span>
            <select
              id="tx-level-select"
              name="risk_level"
              value={riskLevel}
              onChange={(e) => updateFilter('risk_level', e.target.value)}
              className="bg-transparent text-xs text-[#16181D] font-semibold focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Levels</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </label>

          <label htmlFor="tx-sort-select" className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F1EEE8] border border-[rgba(22,24,29,0.1)]">
            <span className="text-[10px] uppercase text-[#5A5E67] font-semibold">Sort:</span>
            <select
              id="tx-sort-select"
              name="sort"
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => handleSortChange(e.target.value)}
              className="bg-transparent text-xs text-[#16181D] font-semibold focus:outline-none cursor-pointer"
            >
              <option value="timestamp:desc">Newest First</option>
              <option value="timestamp:asc">Oldest First</option>
              <option value="risk_score:desc">Highest Risk</option>
              <option value="amount:desc">Highest Amount</option>
            </select>
          </label>
        </div>
      </div>

      {/* Elevated Ledger Table Container */}
      <div className="rp-surface-elevated overflow-hidden">
        {loading ? (
          <div className="py-20 text-center font-mono text-[#5A5E67] text-xs flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-[#23479E]" />
            <span>Fetching telemetry records…</span>
          </div>
        ) : error ? (
          <div className="py-16 text-center space-y-3">
            <p className="font-mono text-xs text-[#C63636] font-semibold">{error}</p>
            <button
              type="button"
              onClick={() => void loadTransactions(undefined, true)}
              className="rp-pill-primary px-5 py-2 text-xs font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : transactions.length === 0 ? (
          <div className="py-16 text-center space-y-4">
            <p className="font-mono text-xs text-[#868A93]">
              No transaction telemetry records match the active filter criteria.
            </p>
            <button
              type="button"
              onClick={() => navigate('/simulator')}
              className="rp-pill-primary px-5 py-2 text-xs font-semibold cursor-pointer"
            >
              Simulate Transaction
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Stacked Cards (< sm) */}
            <div className="sm:hidden divide-y divide-[rgba(22,24,29,0.08)]">
              {transactions.map((tx) => (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => navigate(`/investigation/${tx.transaction_id}`)}
                  className="w-full text-left p-4 hover:bg-[#F6F4F0] transition-colors space-y-2 cursor-pointer"
                >
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="font-semibold text-[#16181D] flex items-center gap-1.5">
                      {tx.transaction_id}
                      {tx.is_simulated && (
                        <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-[#23479E]/10 text-[#23479E] font-semibold">
                          SIM
                        </span>
                      )}
                    </span>
                    <span className="font-semibold text-[#16181D]">
                      ${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#5A5E67]">
                    <span className="truncate">{tx.merchant_name}</span>
                    <span className="font-mono text-[10px] text-[#868A93]">
                      {tx.location_city}, {tx.location_country}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-mono text-xs font-semibold text-[#16181D]">
                      Score: {tx.risk_score}/100
                    </span>
                    <DecisionBadge decision={tx.decision} />
                  </div>
                </button>
              ))}
            </div>

            {/* Desktop / Tablet Data Table (>= sm) */}
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="transactions-table-heading"
              className="hidden sm:block overflow-x-auto"
            >
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F1EEE8]/85 text-[#5A5E67] font-mono uppercase text-[10px] font-semibold border-b border-[rgba(22,24,29,0.09)]">
                  <tr>
                    <th className="py-3 px-2.5 xl:px-3 whitespace-nowrap">Transaction</th>
                    <th className="py-3 px-2.5 xl:px-3 whitespace-nowrap">Timestamp</th>
                    <th className="py-3 px-2.5 xl:px-3 whitespace-nowrap">Amount</th>
                    <th className="py-3 px-2.5 xl:px-3 whitespace-nowrap">Customer</th>
                    <th className="py-3 px-2.5 xl:px-3 whitespace-nowrap">Merchant</th>
                    <th className="py-3 px-2.5 xl:px-3 whitespace-nowrap">Method</th>
                    <th className="py-3 px-2.5 xl:px-3 whitespace-nowrap">Location</th>
                    <th className="py-3 px-2.5 xl:px-3 whitespace-nowrap">Score</th>
                    <th className="py-3 px-2.5 xl:px-3 whitespace-nowrap">Level</th>
                    <th className="py-3 px-2.5 xl:px-3 whitespace-nowrap">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(22,24,29,0.06)]">
                  {transactions.map((tx) => (
                    <tr
                      key={tx.id}
                      onClick={() => navigate(`/investigation/${tx.transaction_id}`)}
                      className="hover:bg-[#F6F4F0] cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-2.5 xl:px-3 font-mono font-semibold text-[#16181D] whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span>{tx.transaction_id}</span>
                          {tx.is_simulated && (
                            <span className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-[#23479E]/10 text-[#23479E]">
                              SIM
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-2.5 xl:px-3 font-mono text-[#868A93] text-[10px] whitespace-nowrap">
                        {new Date(tx.timestamp).toLocaleString(undefined, { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-2.5 px-2.5 xl:px-3 font-mono font-semibold text-[#16181D] whitespace-nowrap">
                        ${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-2.5 xl:px-3 font-mono text-[#5A5E67] text-[11px] whitespace-nowrap">{tx.customer_id}</td>
                      <td className="py-2.5 px-2.5 xl:px-3 text-[#16181D] truncate max-w-[125px]">{tx.merchant_name}</td>
                      <td className="py-2.5 px-2.5 xl:px-3 font-mono text-[#868A93] text-[10px] whitespace-nowrap">
                        {tx.payment_method.replace('_CARD', '').replace('CORPORATE_', '')}
                      </td>
                      <td className="py-2.5 px-2.5 xl:px-3 text-[#5A5E67] truncate max-w-[115px]">
                        {tx.location_city}, {tx.location_country}
                      </td>
                      <td className="py-2.5 px-2.5 xl:px-3 font-mono font-semibold whitespace-nowrap">
                        <span
                          className={
                            tx.risk_score >= 80
                              ? 'text-[#C63636]'
                              : tx.risk_score >= 60
                              ? 'text-[#B46914]'
                              : 'text-[#157A57]'
                          }
                        >
                          {tx.risk_score}/100
                        </span>
                      </td>
                      <td className="py-2.5 px-2.5 xl:px-3 whitespace-nowrap">
                        <RiskLevelBadge level={tx.risk_level} />
                      </td>
                      <td className="py-2.5 px-2.5 xl:px-3 whitespace-nowrap">
                        <DecisionBadge decision={tx.decision} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Pagination Footer */}
        <div className="px-5 py-3.5 bg-[#F1EEE8]/75 border-t border-[rgba(22,24,29,0.08)] flex items-center justify-between font-mono text-xs text-[#5A5E67]">
          <span>
            Page <strong className="text-[#16181D]">{page}</strong> of{' '}
            <strong className="text-[#16181D]">{totalPages}</strong> ({totalCount.toLocaleString()} items)
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous page"
              onClick={() => handlePageChange(page - 1)}
              disabled={page <= 1}
              className="w-8 h-8 rounded-full bg-white border border-[rgba(22,24,29,0.14)] flex items-center justify-center text-[#16181D] hover:border-[#16181D] disabled:opacity-35 cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next page"
              onClick={() => handlePageChange(page + 1)}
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
