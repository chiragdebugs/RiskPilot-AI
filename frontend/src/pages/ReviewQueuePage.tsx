import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, HelpCircle, RefreshCw, X, XCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { ReviewQueueItem } from '../types';
import { DecisionBadge } from '../components/common/RiskBadge';
import { PageHeader } from '../components/common/PageHeader';
import { apiRequest } from '../config/api';

export const ReviewQueuePage: React.FC = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<ReviewQueueItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<ReviewQueueItem | null>(null);
  const [reviewerDecision, setReviewerDecision] = useState<'APPROVED' | 'BLOCKED' | 'VERIFICATION_REQUESTED'>('APPROVED');
  const [reviewerNotes, setReviewerNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadQueue = useCallback(
    async (signal?: AbortSignal, showSpinner = false) => {
      if (showSpinner) setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') {
        params.set('status', statusFilter);
      }
      const qs = params.toString();
      try {
        const { data } = await apiRequest<ReviewQueueItem[]>(
          `/api/review-queue${qs ? `?${qs}` : ''}`,
          { signal }
        );
        if (!signal?.aborted) {
          setItems(Array.isArray(data) ? data : []);
          setLoading(false);
        }
      } catch (err) {
        if (signal?.aborted) return;
        console.error('Failed to load review queue:', err);
        setError(err instanceof Error ? err.message : 'Failed to load review queue.');
        setLoading(false);
      }
    },
    [statusFilter]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadQueue(controller.signal, false);
    return () => controller.abort();
  }, [loadQueue]);

  useEffect(() => {
    if (!selectedItem) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedItem(null);
        setSubmitError(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedItem]);

  const openDecisionModal = (item: ReviewQueueItem) => {
    setSelectedItem(item);
    setSubmitError(null);
    setReviewerNotes(item.reviewer_notes || '');
    if (item.status === 'BLOCKED') {
      setReviewerDecision('BLOCKED');
    } else if (item.status === 'VERIFICATION_REQUESTED') {
      setReviewerDecision('VERIFICATION_REQUESTED');
    } else {
      setReviewerDecision('APPROVED');
    }
  };

  const handleSubmitDecision = async () => {
    if (!selectedItem || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await apiRequest(`/api/review-queue/${encodeURIComponent(selectedItem.transaction_id)}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision: reviewerDecision,
          notes: reviewerNotes || `Analyst action submitted: ${reviewerDecision}`,
          reviewer_name: 'Risk Ops Specialist',
        }),
      });
      setSelectedItem(null);
      setReviewerNotes('');
      setSubmitError(null);
      void loadQueue(undefined, false);
    } catch (err) {
      console.error('Failed to submit review decision:', err);
      setSubmitError(err instanceof Error ? err.message : 'Failed to submit review decision');
    } finally {
      setSubmitting(false);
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
        eyebrow="Review Queue // Human-in-the-Loop"
        eyebrowTone="amber"
        headingId="review-queue-heading"
        title="Manual Review Queue"
        description="Human-in-the-loop analyst decision override workspace for escalated, verification-pending, and high-risk transactions."
        actions={
          <button
            type="button"
            onClick={() => void loadQueue(undefined, true)}
            className="rp-pill-secondary px-4 py-2.5 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Queue</span>
          </button>
        }
      />

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2 font-mono text-[11px]">
        {['ALL', 'PENDING', 'APPROVED', 'BLOCKED', 'VERIFICATION_REQUESTED'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => {
              setStatusFilter(st);
              setLoading(true);
            }}
            className={`px-4 py-1.5 rounded-full border font-semibold uppercase cursor-pointer transition-colors ${
              statusFilter === st
                ? 'bg-[#16181D] text-[#F6F4F0] border-[#16181D]'
                : 'bg-white/80 text-[#5A5E67] border-[rgba(22,24,29,0.12)] hover:text-[#16181D] hover:border-[rgba(22,24,29,0.28)]'
            }`}
          >
            {st.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Queue Container */}
      <div className="rp-surface-elevated overflow-hidden">
        {loading ? (
          <div className="py-20 text-center font-mono text-[#5A5E67] text-xs flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-[#23479E]" />
            <span>Loading review cases…</span>
          </div>
        ) : error ? (
          <div className="py-16 text-center space-y-3">
            <p className="font-mono text-xs text-[#C63636] font-semibold">{error}</p>
            <button
              type="button"
              onClick={() => void loadQueue(undefined, true)}
              className="rp-pill-primary px-5 py-2 text-xs font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center font-mono text-[#868A93] text-xs">
            No review queue cases match the selected status.
          </div>
        ) : (
          <div tabIndex={0} role="region" aria-labelledby="review-queue-heading" className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F1EEE8]/85 text-[#5A5E67] font-mono uppercase text-[10px] font-semibold border-b border-[rgba(22,24,29,0.09)]">
                <tr>
                  <th className="py-3.5 px-4 whitespace-nowrap">Case ID</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Risk Score</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Amount</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Customer</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">System Decision</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Queue Status</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Assigned Analyst</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(22,24,29,0.06)]">
                {items.map((item) => {
                  const tx = item.transaction;
                  const isPending = item.status === 'PENDING';
                  return (
                    <tr key={item.id} className="hover:bg-[#F6F4F0] transition-colors">
                      <td
                        onClick={() => navigate(`/investigation/${item.transaction_id}`)}
                        className="py-3 px-4 font-mono font-semibold text-[#23479E] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        {item.transaction_id}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold whitespace-nowrap">
                        <span className={(tx?.risk_score || 0) >= 80 ? 'text-[#C63636]' : 'text-[#B46914]'}>
                          {tx?.risk_score ?? 0}/100
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-[#16181D] whitespace-nowrap">
                        ${tx?.amount ? tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 }) : '0.00'}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#5A5E67] whitespace-nowrap">{tx?.customer_id || 'N/A'}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <DecisionBadge decision={tx?.decision || 'REVIEW'} />
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-mono text-[10px] font-semibold ${
                            isPending
                              ? 'bg-[#B46914]/14 text-[#8E510C] border border-[#B46914]/30'
                              : 'bg-[#F1EEE8] text-[#5A5E67] border border-[rgba(22,24,29,0.1)]'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#5A5E67] whitespace-nowrap">{item.assigned_to}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openDecisionModal(item)}
                          className={
                            isPending
                              ? 'rp-pill-primary px-4 py-1.5 text-[11px] font-semibold cursor-pointer'
                              : 'rp-pill-secondary px-4 py-1.5 text-[11px] font-semibold cursor-pointer'
                          }
                        >
                          {isPending ? 'Review & Decide' : 'Update Decision'}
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

      {/* Framer Motion Accessible Analyst Decision Modal */}
      <AnimatePresence>
        {selectedItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => {
                setSelectedItem(null);
                setSubmitError(null);
              }}
              className="fixed inset-0 bg-[#16181D]/40 backdrop-blur-md"
              aria-hidden="true"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="review-modal-title"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="relative z-10 w-full max-w-lg rp-surface-elevated p-6 sm:p-7 space-y-5 text-[#16181D]"
            >
              <div className="flex items-center justify-between border-b border-[rgba(22,24,29,0.09)] pb-4">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#23479E] block">
                    Analyst Override
                  </span>
                  <h2 id="review-modal-title" className="font-display font-semibold text-[#16181D] text-xl">
                    Decision: {selectedItem.transaction_id}
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Close modal"
                  onClick={() => {
                    setSelectedItem(null);
                    setSubmitError(null);
                  }}
                  className="w-9 h-9 rounded-full bg-[#F1EEE8] border border-[rgba(22,24,29,0.12)] flex items-center justify-center text-[#16181D] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {submitError && (
                <div className="p-3 rounded-xl bg-[#C63636]/10 border border-[#C63636]/25 text-[#C63636] font-mono text-xs font-semibold">
                  {submitError}
                </div>
              )}

              <div className="p-4 rounded-2xl bg-[#F1EEE8] border border-[rgba(22,24,29,0.08)] font-mono text-xs space-y-1.5">
                <p>
                  <span className="text-[#868A93]">Amount:</span>{' '}
                  <strong className="text-[#16181D]">${selectedItem.transaction?.amount ?? 0}</strong>
                </p>
                <p>
                  <span className="text-[#868A93]">Customer:</span>{' '}
                  <span className="text-[#16181D]">{selectedItem.transaction?.customer_id || 'N/A'}</span>
                </p>
                <p>
                  <span className="text-[#868A93]">Risk Score:</span>{' '}
                  <strong className="text-[#C63636]">{selectedItem.transaction?.risk_score ?? 0}/100</strong>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const txId = selectedItem.transaction_id;
                    setSelectedItem(null);
                    navigate(`/investigation/${txId}`);
                  }}
                  className="text-[11px] text-[#23479E] hover:underline pt-1 cursor-pointer font-semibold block"
                >
                  Inspect Full Investigation Dossier →
                </button>
              </div>

              <div className="space-y-2.5">
                <span className="font-mono text-[10px] font-semibold uppercase text-[#5A5E67] block">
                  Select Override Action
                </span>
                <div className="grid grid-cols-3 gap-2.5 font-mono text-xs">
                  <button
                    type="button"
                    onClick={() => setReviewerDecision('APPROVED')}
                    className={`p-3.5 rounded-2xl border flex flex-col items-center justify-center gap-1.5 font-semibold cursor-pointer transition-colors ${
                      reviewerDecision === 'APPROVED'
                        ? 'bg-[#157A57]/12 border-[#157A57] text-[#0F5D42]'
                        : 'bg-[#F6F4F0] border-[rgba(22,24,29,0.1)] text-[#5A5E67]'
                    }`}
                  >
                    <CheckCircle className="w-4 h-4 text-[#157A57]" />
                    <span>Approve</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewerDecision('BLOCKED')}
                    className={`p-3.5 rounded-2xl border flex flex-col items-center justify-center gap-1.5 font-semibold cursor-pointer transition-colors ${
                      reviewerDecision === 'BLOCKED'
                        ? 'bg-[#C63636]/12 border-[#C63636] text-[#A82828]'
                        : 'bg-[#F6F4F0] border-[rgba(22,24,29,0.1)] text-[#5A5E67]'
                    }`}
                  >
                    <XCircle className="w-4 h-4 text-[#C63636]" />
                    <span>Block</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewerDecision('VERIFICATION_REQUESTED')}
                    className={`p-3.5 rounded-2xl border flex flex-col items-center justify-center gap-1.5 font-semibold cursor-pointer transition-colors ${
                      reviewerDecision === 'VERIFICATION_REQUESTED'
                        ? 'bg-[#B46914]/15 border-[#B46914] text-[#8E510C]'
                        : 'bg-[#F6F4F0] border-[rgba(22,24,29,0.1)] text-[#5A5E67]'
                    }`}
                  >
                    <HelpCircle className="w-4 h-4 text-[#B46914]" />
                    <span>Verify MFA</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reviewer-notes-input" className="font-mono text-[10px] font-semibold uppercase text-[#5A5E67] block">
                  Compliance Audit Reason
                </label>
                <textarea
                  id="reviewer-notes-input"
                  name="reviewer_notes"
                  autoFocus
                  rows={3}
                  placeholder="Enter justification notes…"
                  value={reviewerNotes}
                  onChange={(e) => setReviewerNotes(e.target.value)}
                  className="w-full rounded-2xl bg-[#F6F4F0] border border-[rgba(22,24,29,0.14)] p-3.5 text-xs text-[#16181D] placeholder-[#868A93] focus:outline-none focus:border-[#23479E]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[rgba(22,24,29,0.09)] text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="rp-pill-secondary px-4 py-2 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleSubmitDecision()}
                  disabled={submitting}
                  className="rp-pill-primary px-5 py-2 disabled:opacity-45 cursor-pointer"
                >
                  {submitting ? 'Submitting…' : 'Confirm & Log Audit'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
