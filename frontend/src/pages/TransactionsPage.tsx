import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Filter, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';
import gsap from 'gsap';
import type { Transaction } from '../types';
import { RiskLevelBadge, DecisionBadge } from '../components/common/RiskBadge';
import { getApiUrl } from '../config/api';

export const TransactionsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const containerRef = useRef<HTMLDivElement>(null);

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters state from URL query
  const search = searchParams.get('search') || '';
  const decision = searchParams.get('decision') || 'ALL';
  const riskLevel = searchParams.get('risk_level') || 'ALL';
  const page = parseInt(searchParams.get('page') || '1', 10);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);

  const fetchTransactions = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (decision !== 'ALL') params.set('decision', decision);
    if (riskLevel !== 'ALL') params.set('risk_level', riskLevel);
    params.set('page', page.toString());
    params.set('limit', '15');

    fetch(getApiUrl(`/api/transactions?${params.toString()}`))
      .then((res) => res.json())
      .then((data) => {
        setTransactions(data.items || []);
        setTotalPages(data.total_pages || 1);
        setTotalCount(data.total || 0);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to fetch transactions:', err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchTransactions();
  }, [searchParams]);

  useEffect(() => {
    if (!loading && containerRef.current) {
      gsap.fromTo(
        containerRef.current.querySelectorAll('.gsap-fade-up'),
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.35, stagger: 0.04, ease: 'power2.out' }
      );
    }
  }, [loading, transactions]);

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

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      const newParams = new URLSearchParams(searchParams);
      newParams.set('page', newPage.toString());
      setSearchParams(newParams);
    }
  };

  return (
    <div ref={containerRef} className="space-y-6 pb-12">
      {/* Technical Header */}
      <div className="gsap-fade-up border-b border-[#2E2E2E] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#8B3A2A]">
            [ STREAM // TRANSACTIONS ]
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#F0ECE1] font-sans mt-0.5">
            TRANSACTION DATA TERMINAL
          </h1>
          <p className="text-xs text-[#8A857C] mt-1 font-sans">
            Real-time payment telemetry monitoring ({totalCount.toLocaleString()} total records).
          </p>
        </div>

        <button
          onClick={fetchTransactions}
          className="inline-flex items-center space-x-2 px-3 py-1.5 font-mono text-xs text-[#C8C4BC] bg-[#242424] hover:bg-[#2A2A2A] border border-[#3A3A3A] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>REFRESH DATA</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="gsap-fade-up bg-[#202020] p-3 border border-[#2E2E2E] flex flex-col md:flex-row gap-3 font-mono text-xs">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#706B63] absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search TX-ID, Customer, Merchant, City, Device..."
            value={search}
            onChange={(e) => updateFilter('search', e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-[#141414] border border-[#2E2E2E] text-xs text-[#C8C4BC] placeholder-[#706B63] focus:outline-none focus:border-[#8B3A2A]"
          />
        </div>

        {/* Filter Decision */}
        <div className="flex items-center space-x-2">
          <span className="text-[#706B63] text-[10px] uppercase font-bold flex items-center gap-1">
            <Filter className="w-3 h-3" /> DECISION:
          </span>
          <select
            value={decision}
            onChange={(e) => updateFilter('decision', e.target.value)}
            className="bg-[#141414] border border-[#2E2E2E] text-xs py-1.5 px-2.5 text-[#C8C4BC] focus:outline-none focus:border-[#8B3A2A] cursor-pointer"
          >
            <option value="ALL">ALL DECISIONS</option>
            <option value="APPROVE">APPROVE</option>
            <option value="REVIEW">REVIEW</option>
            <option value="BLOCK">BLOCK</option>
          </select>
        </div>

        {/* Filter Risk Level */}
        <div className="flex items-center space-x-2">
          <span className="text-[#706B63] text-[10px] uppercase font-bold">RISK LEVEL:</span>
          <select
            value={riskLevel}
            onChange={(e) => updateFilter('risk_level', e.target.value)}
            className="bg-[#141414] border border-[#2E2E2E] text-xs py-1.5 px-2.5 text-[#C8C4BC] focus:outline-none focus:border-[#8B3A2A] cursor-pointer"
          >
            <option value="ALL">ALL LEVELS</option>
            <option value="LOW">LOW</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HIGH">HIGH</option>
            <option value="CRITICAL">CRITICAL</option>
          </select>
        </div>
      </div>

      {/* Transactions Data Terminal Table */}
      <div className="gsap-fade-up bg-[#202020] border border-[#2E2E2E]">
        {loading ? (
          <div className="py-20 text-center font-mono text-[#8A857C] text-xs flex items-center justify-center space-x-2">
            <RefreshCw className="w-4 h-4 animate-spin text-[#8B3A2A]" />
            <span>[ FETCHING TELEMETRY RECORDS... ]</span>
          </div>
        ) : transactions.length === 0 ? (
          <div className="py-16 text-center font-mono text-[#706B63] text-xs">
            No transaction telemetry records match filter criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-[#141414] text-[#706B63] uppercase text-[10px] font-semibold border-b border-[#2E2E2E]">
                <tr>
                  <th className="py-2.5 px-3">TX-ID</th>
                  <th className="py-2.5 px-3">TIMESTAMP</th>
                  <th className="py-2.5 px-3">AMOUNT</th>
                  <th className="py-2.5 px-3">CUSTOMER</th>
                  <th className="py-2.5 px-3">MERCHANT</th>
                  <th className="py-2.5 px-3">METHOD</th>
                  <th className="py-2.5 px-3">LOCATION</th>
                  <th className="py-2.5 px-3">SCORE</th>
                  <th className="py-2.5 px-3">LEVEL</th>
                  <th className="py-2.5 px-3">DECISION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2E2E2E]/60">
                {transactions.map((tx) => (
                  <tr
                    key={tx.id}
                    onClick={() => navigate(`/investigation/${tx.transaction_id}`)}
                    className="hover:bg-[#2A2A2A] cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-3 font-bold text-[#C8C4BC] flex items-center space-x-1">
                      <span>{tx.transaction_id}</span>
                      {tx.is_simulated && (
                        <span className="px-1 py-0.2 text-[9px] font-bold bg-[#8B3A2A]/20 text-[#8B3A2A] border border-[#8B3A2A]/40">
                          SIM
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-[#706B63] text-[10px]">
                      {new Date(tx.timestamp).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-[#F0ECE1]">
                      ${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 px-3 text-[#8A857C]">{tx.customer_id}</td>
                    <td className="py-2.5 px-3 text-[#8A857C] truncate max-w-[120px] font-sans">{tx.merchant_name}</td>
                    <td className="py-2.5 px-3 text-[#706B63] text-[10px]">{tx.payment_method}</td>
                    <td className="py-2.5 px-3 text-[#8A857C]">
                      {tx.location_city}, {tx.location_country}
                    </td>
                    <td className="py-2.5 px-3 font-bold">
                      <span className={tx.risk_score >= 80 ? 'text-[#D94132]' : tx.risk_score >= 60 ? 'text-[#C28E38]' : 'text-[#4E8752]'}>
                        {tx.risk_score}/100
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <RiskLevelBadge level={tx.risk_level} />
                    </td>
                    <td className="py-2.5 px-3">
                      <DecisionBadge decision={tx.decision} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="p-3 bg-[#141414] border-t border-[#2E2E2E] flex items-center justify-between font-mono text-xs text-[#706B63]">
          <span>
            PAGE <span className="font-bold text-[#C8C4BC]">{page}</span> OF <span className="font-bold text-[#C8C4BC]">{totalPages}</span> ({totalCount} ITEMS)
          </span>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => handlePageChange(page - 1)}
              disabled={page <= 1}
              className="p-1 border border-[#2E2E2E] bg-[#1A1A1A] hover:bg-[#2A2A2A] text-[#C8C4BC] disabled:opacity-30 cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => handlePageChange(page + 1)}
              disabled={page >= totalPages}
              className="p-1 border border-[#2E2E2E] bg-[#1A1A1A] hover:bg-[#2A2A2A] text-[#C8C4BC] disabled:opacity-30 cursor-pointer transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
