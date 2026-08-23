import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, CheckCircle, XCircle, HelpCircle } from 'lucide-react';
import gsap from 'gsap';
import type { ReviewQueueItem } from '../types';
import { DecisionBadge } from '../components/common/RiskBadge';
import { getApiUrl } from '../config/api';

export const ReviewQueuePage: React.FC = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<ReviewQueueItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedItem, setSelectedItem] = useState<ReviewQueueItem | null>(null);
  const [reviewerDecision, setReviewerDecision] = useState<'APPROVED' | 'BLOCKED' | 'VERIFICATION_REQUESTED'>('APPROVED');
  const [reviewerNotes, setReviewerNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchQueue = () => {
    setLoading(true);
    fetch(getApiUrl('/api/review-queue'))
      .then((res) => res.json())
      .then((data) => {
        setItems(data || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load review queue:', err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchQueue();
  }, []);

  useEffect(() => {
    if (!loading && containerRef.current) {
      gsap.fromTo(
        containerRef.current.querySelectorAll('.gsap-fade-up'),
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.35, stagger: 0.04, ease: 'power2.out' }
      );
    }
  }, [loading, items]);

  const handleSubmitDecision = () => {
    if (!selectedItem) return;
    setSubmitting(true);
    setSubmitError(null);
    fetch(getApiUrl(`/api/review-queue/${selectedItem.transaction_id}/decision`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        decision: reviewerDecision,
        notes: reviewerNotes || `Analyst action submitted: ${reviewerDecision}`,
        reviewer_name: 'Risk Ops Specialist'
      }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.detail || `Request failed with status ${res.status}`);
        }
        return res.json();
      })
      .then(() => {
        setSubmitting(false);
        setSelectedItem(null);
        setReviewerNotes('');
        setSubmitError(null);
        fetchQueue();
      })
      .catch((err) => {
        console.error('Failed to submit review decision:', err);
        setSubmitting(false);
        setSubmitError(err.message || 'Failed to submit review decision');
      });
  };

  return (
    <div ref={containerRef} className="space-y-6 pb-12 font-mono">
      {/* Header */}
      <div className="gsap-fade-up border-b border-[#2E2E2E] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#8B3A2A] block">
            REVIEW QUEUE // ACTIVE CASES
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#F0ECE1] font-sans mt-0.5">
            FRAUD ANALYST WORKSPACE
          </h1>
          <p className="text-xs text-[#8A857C] font-sans mt-1">
            Manual override queue for flagged risk vectors and confidence anomalies.
          </p>
        </div>

        <button
          onClick={fetchQueue}
          className="inline-flex items-center space-x-2 px-3 py-1.5 text-xs text-[#C8C4BC] bg-[#242424] hover:bg-[#2A2A2A] border border-[#3A3A3A] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>REFRESH QUEUE</span>
        </button>
      </div>

      {/* Queue Data Terminal Table */}
      <div className="gsap-fade-up bg-[#202020] border border-[#2E2E2E]">
        {loading ? (
          <div className="py-20 text-center text-[#8A857C] text-xs flex items-center justify-center space-x-2">
            <RefreshCw className="w-4 h-4 animate-spin text-[#8B3A2A]" />
            <span>[ LOADING PENDING REVIEW CASES... ]</span>
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center text-[#706B63] text-xs">
            Review queue is clear. No cases currently pending analyst action.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#141414] text-[#706B63] uppercase text-[10px] font-semibold border-b border-[#2E2E2E]">
                <tr>
                  <th className="py-2.5 px-3">CASE ID</th>
                  <th className="py-2.5 px-3">RISK</th>
                  <th className="py-2.5 px-3">AMOUNT</th>
                  <th className="py-2.5 px-3">CUSTOMER</th>
                  <th className="py-2.5 px-3">SYSTEM DECISION</th>
                  <th className="py-2.5 px-3">STATUS</th>
                  <th className="py-2.5 px-3">ASSIGNED ANALYST</th>
                  <th className="py-2.5 px-3 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2E2E2E]/60">
                {items.map((item) => {
                  const tx = item.transaction;
                  return (
                    <tr key={item.id} className="hover:bg-[#2A2A2A] transition-colors">
                      <td
                        onClick={() => navigate(`/investigation/${item.transaction_id}`)}
                        className="py-2.5 px-3 font-bold text-[#C8C4BC] hover:text-white cursor-pointer"
                      >
                        {item.transaction_id}
                      </td>
                      <td className="py-2.5 px-3 font-bold">
                        <span className={(tx?.risk_score || 0) >= 80 ? 'text-[#D94132]' : 'text-[#C28E38]'}>
                          {tx?.risk_score || 0}/100
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-bold text-[#F0ECE1]">
                        ${tx?.amount ? tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 }) : '0.00'}
                      </td>
                      <td className="py-2.5 px-3 text-[#8A857C]">{tx?.customer_id || 'N/A'}</td>
                      <td className="py-2.5 px-3">
                        <DecisionBadge decision={tx?.decision || 'REVIEW'} />
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`inline-flex items-center px-1.5 py-0.2 text-[9px] font-bold ${
                          item.status === 'PENDING' ? 'bg-[#C28E38]/20 text-[#E0A84D] border border-[#C28E38]/30' : 'bg-[#141414] text-[#8A857C] border border-[#2E2E2E]'
                        }`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-[#706B63] text-[11px]">{item.assigned_to}</td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => { setSelectedItem(item); setSubmitError(null); }}
                          className="px-3 py-1 bg-[#8B3A2A] hover:bg-[#A34533] text-white text-[11px] font-bold uppercase transition-colors cursor-pointer"
                        >
                          Review & Decide
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Decision Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-[#141414]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#202020] border border-[#2E2E2E] max-w-lg w-full p-5 space-y-4 font-mono shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#2E2E2E] pb-3">
              <h3 className="font-bold text-[#F0ECE1] text-xs">
                ANALYST DECISION: {selectedItem.transaction_id}
              </h3>
              <button onClick={() => { setSelectedItem(null); setSubmitError(null); }} className="text-[#706B63] hover:text-[#C8C4BC]">✕</button>
            </div>

            {submitError && (
              <div className="p-2.5 bg-[#A84332]/20 border border-[#A84332]/50 text-[#C95340] text-xs font-bold">
                {submitError}
              </div>
            )}

            <div className="p-3 bg-[#141414] border border-[#2E2E2E] text-xs space-y-1">
              <p><span className="text-[#706B63]">Amount:</span> <span className="font-bold text-[#F0ECE1]">${selectedItem.transaction?.amount}</span></p>
              <p><span className="text-[#706B63]">Customer:</span> <span className="text-[#C8C4BC]">{selectedItem.transaction?.customer_id}</span></p>
              <p><span className="text-[#706B63]">Risk Score:</span> <span className="font-bold text-[#D94132]">{selectedItem.transaction?.risk_score}/100</span></p>
            </div>

            {/* Action Select */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-[#706B63]">SELECT OVERRIDE ACTION</label>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setReviewerDecision('APPROVED')}
                  className={`p-2.5 border flex flex-col items-center justify-center gap-1 font-bold cursor-pointer transition-colors ${
                    reviewerDecision === 'APPROVED' ? 'bg-[#4E8752]/20 border-[#4E8752] text-[#62A867]' : 'bg-[#141414] border-[#2E2E2E] text-[#8A857C]'
                  }`}
                >
                  <CheckCircle className="w-4 h-4 text-[#4E8752]" />
                  <span>APPROVE</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReviewerDecision('BLOCKED')}
                  className={`p-2.5 border flex flex-col items-center justify-center gap-1 font-bold cursor-pointer transition-colors ${
                    reviewerDecision === 'BLOCKED' ? 'bg-[#A84332]/20 border-[#A84332] text-[#C95340]' : 'bg-[#141414] border-[#2E2E2E] text-[#8A857C]'
                  }`}
                >
                  <XCircle className="w-4 h-4 text-[#A84332]" />
                  <span>BLOCK</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReviewerDecision('VERIFICATION_REQUESTED')}
                  className={`p-2.5 border flex flex-col items-center justify-center gap-1 font-bold cursor-pointer transition-colors ${
                    reviewerDecision === 'VERIFICATION_REQUESTED' ? 'bg-[#C28E38]/20 border-[#C28E38] text-[#E0A84D]' : 'bg-[#141414] border-[#2E2E2E] text-[#8A857C]'
                  }`}
                >
                  <HelpCircle className="w-4 h-4 text-[#C28E38]" />
                  <span>VERIFY MFA</span>
                </button>
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#8A857C]">COMPLIANCE AUDIT REASON</label>
              <textarea
                rows={3}
                placeholder="Enter justification notes..."
                value={reviewerNotes}
                onChange={(e) => setReviewerNotes(e.target.value)}
                className="w-full bg-[#141414] border border-[#2E2E2E] p-2.5 text-xs text-[#C8C4BC] placeholder-[#706B63] focus:outline-none focus:border-[#8B3A2A]"
              />
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-[#2E2E2E] text-xs">
              <button
                onClick={() => setSelectedItem(null)}
                className="px-3 py-1.5 text-[#706B63] hover:text-[#C8C4BC]"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitDecision}
                disabled={submitting}
                className="px-4 py-1.5 font-bold text-white bg-[#8B3A2A] hover:bg-[#A34533] disabled:opacity-40"
              >
                {submitting ? 'SUBMITTING...' : 'CONFIRM & LOG AUDIT'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
