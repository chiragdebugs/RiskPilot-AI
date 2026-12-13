import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MessageSquare, RefreshCw, Send, Terminal, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { DetailedInvestigationResponse } from '../types';
import { DecisionBadge, RiskLevelBadge } from '../components/common/RiskBadge';
import { apiRequest } from '../config/api';

export const TransactionDetailPage: React.FC = () => {
  const { transactionId } = useParams<{ transactionId: string }>();
  const navigate = useNavigate();

  const [data, setData] = useState<DetailedInvestigationResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [chatOpen, setChatOpen] = useState<boolean>(false);
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'assistant'; text: string; sources?: string[] }>>([]);
  const [inputQuestion, setInputQuestion] = useState<string>('');
  const [chatLoading, setChatLoading] = useState<boolean>(false);

  const loadInvestigation = useCallback(
    async (signal?: AbortSignal, showSpinner = false) => {
      if (!transactionId) return;
      if (showSpinner) setLoading(true);
      setError(null);
      try {
        const { data: resData } = await apiRequest<DetailedInvestigationResponse>(
          `/api/investigations/${encodeURIComponent(transactionId)}`,
          { signal }
        );
        if (!signal?.aborted) {
          setData(resData);
          setLoading(false);
        }
      } catch (err) {
        if (signal?.aborted) return;
        console.error('Failed to load investigation details:', err);
        setError(err instanceof Error ? err.message : 'Transaction payload could not be loaded.');
        setLoading(false);
      }
    },
    [transactionId]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadInvestigation(controller.signal, false);
    return () => controller.abort();
  }, [loadInvestigation]);

  useEffect(() => {
    if (!chatOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setChatOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [chatOpen]);

  const handleSendChat = async (overrideQuestion?: string) => {
    const raw = overrideQuestion ?? inputQuestion;
    if (!raw.trim() || !transactionId || chatLoading) return;
    const q = raw.trim();
    if (!overrideQuestion) setInputQuestion('');
    setMessages((prev) => [...prev, { sender: 'user', text: q }]);
    setChatLoading(true);

    try {
      const { data: resData } = await apiRequest<{ answer: string; source_context_used?: string[] }>(
        `/api/investigations/${encodeURIComponent(transactionId)}/chat`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transaction_id: transactionId, question: q }),
        }
      );
      setMessages((prev) => [
        ...prev,
        { sender: 'assistant', text: resData.answer, sources: resData.source_context_used || [] },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: err instanceof Error ? err.message : 'Error executing investigation query. Please try again.',
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-full bg-white/85 border border-[rgba(22,24,29,0.09)] font-mono text-xs text-[#5A5E67] shadow-xs">
          <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#23479E]" />
          <span>Retrieving Investigation Dossier…</span>
        </div>
      </div>
    );
  }

  if (error || !data || !data.transaction) {
    return (
      <div className="p-8 text-center rp-surface-elevated space-y-4">
        <p className="font-mono text-xs text-[#C63636] font-semibold">
          {error || 'Transaction payload not found in system database.'}
        </p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => void loadInvestigation(undefined, true)}
            className="rp-pill-primary px-5 py-2 text-xs font-semibold cursor-pointer"
          >
            Retry
          </button>
          <button
            type="button"
            onClick={() => navigate('/transactions')}
            className="rp-pill-secondary px-5 py-2 text-xs font-semibold cursor-pointer"
          >
            Return to Ledger
          </button>
        </div>
      </div>
    );
  }

  const {
    transaction: tx,
    risk_score,
    risk_level,
    decision,
    confidence,
    ml_anomaly_score,
    ml_feature_importances = {},
    score_breakdown,
    signals = [],
    rules = [],
    investigation: inv,
  } = data;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-8 pb-12"
    >
      {/* Dossier Header */}
      <div className="border-b border-[rgba(22,24,29,0.1)] pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            aria-label="Back to transactions ledger"
            onClick={() => navigate('/transactions')}
            className="w-10 h-10 rounded-full bg-white border border-[rgba(22,24,29,0.14)] flex items-center justify-center text-[#16181D] hover:border-[#16181D] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <span className="font-mono text-[10px] text-[#23479E] uppercase font-semibold tracking-[0.16em] block">
              Investigation Dossier
            </span>
            <div className="flex items-center gap-2.5 mt-0.5">
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#16181D] leading-none">
                {tx.transaction_id}
              </h1>
              {tx.is_simulated && (
                <span className="px-2.5 py-0.5 rounded-full font-mono text-[10px] font-semibold bg-[#23479E]/10 text-[#23479E]">
                  Sandbox
                </span>
              )}
            </div>
          </div>
        </div>

        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setChatOpen(true)}
          className="rp-pill-primary px-5 py-2.5 text-xs font-semibold cursor-pointer self-start sm:self-auto"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Ask AI Assistant</span>
        </motion.button>
      </div>

      {/* Obsidian Verdict Banner */}
      <div className="rp-surface-obsidian p-6 sm:p-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-center">
        <div className="space-y-1">
          <span className="font-mono text-[10px] text-[#868A93] uppercase tracking-widest block">
            Transaction Value
          </span>
          <div className="font-mono text-xl font-semibold text-[#F6F4F0]">{tx.transaction_id}</div>
          <div className="font-mono text-sm text-[#C8CBD2]">
            ${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} {tx.currency}
          </div>
        </div>

        <div className="space-y-1.5 sm:border-l sm:border-white/10 sm:pl-6">
          <span className="font-mono text-[10px] text-[#868A93] uppercase tracking-widest block">
            {score_breakdown?.is_legacy_scoring ? 'Persisted Score' : 'Composite Score'}
          </span>
          <div className="flex items-center gap-2.5">
            <span className="font-display text-4xl font-semibold text-[#F6F4F0]">
              {risk_score}
              <span className="font-mono text-sm text-[#868A93] font-normal">/100</span>
            </span>
            <RiskLevelBadge level={risk_level} />
          </div>
          {score_breakdown && (
            <div className="font-mono text-[10px] text-[#E8A964] leading-snug">
              {score_breakdown.is_legacy_scoring
                ? `Legacy signal-only score (${score_breakdown.final_score}/100)`
                : `Sig(${score_breakdown.signal_score}×${score_breakdown.signal_weight}) + ML(${score_breakdown.ml_score}×${score_breakdown.ml_weight}) + Rules(+${score_breakdown.rule_boost})${score_breakdown.policy_floor_applied ? ` · ${score_breakdown.policy_floor_applied}` : ''}`}
            </div>
          )}
        </div>

        <div className="space-y-1 lg:border-l lg:border-white/10 lg:pl-6">
          <span className="font-mono text-[10px] text-[#868A93] uppercase tracking-widest block">
            ML Anomaly Probability
          </span>
          <div className="font-display text-3xl font-semibold text-[#88A9F2]">{ml_anomaly_score}%</div>
          <div className="font-mono text-[10px] text-[#868A93]">
            {score_breakdown?.is_legacy_scoring ? 'Stored legacy ML score (0% blend)' : 'Synthetic RF (25% blend)'}
          </div>
        </div>

        <div className="space-y-2 sm:text-right lg:border-l lg:border-white/10 lg:pl-6">
          <span className="font-mono text-[10px] text-[#868A93] uppercase tracking-widest block">
            Verdict &amp; Confidence
          </span>
          <div className="font-mono text-sm font-semibold text-[#F6F4F0]">{confidence}% Confidence</div>
          <div>
            <DecisionBadge decision={decision} />
          </div>
        </div>
      </div>

      {/* Investigator Synthesis & Evidence */}
      <div className="rp-surface-elevated p-6 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(22,24,29,0.08)] pb-4">
          <div>
            <span className="font-mono text-[10px] text-[#23479E] uppercase font-semibold tracking-[0.14em] block">
              AI Synthesis &amp; Rationale
            </span>
            <h2 className="font-display text-2xl font-semibold text-[#16181D] mt-0.5">
              Investigator Synthesis &amp; Evidence
            </h2>
          </div>

          {inv?.is_fallback ? (
            <span className="px-3 py-1 rounded-full font-mono text-[10px] font-semibold bg-[#B46914]/12 text-[#8E510C] border border-[#B46914]/30">
              Deterministic Fallback
            </span>
          ) : (
            <span className="px-3 py-1 rounded-full font-mono text-[10px] font-semibold bg-[#157A57]/12 text-[#116346] border border-[#157A57]/25">
              Gemini AI Verified
            </span>
          )}
        </div>

        <blockquote className="p-5 rounded-2xl bg-[#F1EEE8] border-l-4 border-[#16181D] text-sm sm:text-[15px] text-[#16181D] leading-relaxed">
          "{inv?.summary || 'Investigation summary unavailable.'}"
        </blockquote>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <span className="font-mono text-[10px] font-semibold uppercase text-[#868A93] tracking-widest block">
              Primary Anomaly Evidence
            </span>
            <ul className="space-y-2.5">
              {(inv?.evidence || []).map((ev, idx) => (
                <li key={idx} className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#F6F4F0] border border-[rgba(22,24,29,0.08)]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C63636] mt-1.5 shrink-0" />
                  <span className="text-xs text-[#16181D] leading-relaxed">{ev}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-5">
            <div>
              <span className="font-mono text-[10px] font-semibold uppercase text-[#868A93] tracking-widest block mb-2.5">
                Recommended Next Step
              </span>
              <div className="p-4 rounded-xl bg-[#23479E]/6 border border-[#23479E]/20 text-xs sm:text-[13px] text-[#16181D] leading-relaxed">
                {inv?.recommended_next_step || 'Review transaction telemetry manually.'}
              </div>
            </div>

            {inv?.limitations && inv.limitations.length > 0 && (
              <div>
                <span className="font-mono text-[10px] font-semibold uppercase text-[#868A93] tracking-widest block mb-2">
                  System Scope &amp; Limitations
                </span>
                <ul className="text-xs text-[#5A5E67] list-disc list-inside space-y-1">
                  {inv.limitations.map((lim, idx) => (
                    <li key={idx}>{lim}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Telemetry Vectors & Weighted Signal Attribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rp-surface-elevated p-6 space-y-4">
          <div className="border-b border-[rgba(22,24,29,0.08)] pb-3">
            <span className="font-mono text-[10px] text-[#5A5E67] uppercase font-semibold tracking-wider block">
              Raw Payload
            </span>
            <h2 className="font-display text-2xl font-semibold text-[#16181D] mt-0.5">
              Transaction Parameters
            </h2>
          </div>

          <div className="divide-y divide-[rgba(22,24,29,0.06)] text-xs">
            {[
              ['Merchant', tx.merchant_name, false],
              ['Customer', tx.customer_id, true],
              ['Payment Method', tx.payment_method, true],
              ['Device ID', tx.device_id, true],
              ['IP Address', tx.ip_address, true],
              ['Location', `${tx.location_city}, ${tx.location_country}`, false],
              ['24h Velocity', `${tx.velocity_last_24h} txns`, true],
              ['24h Failed Attempts', `${tx.failed_attempts_24h} attempts`, true],
            ].map(([label, val, mono]) => (
              <div key={String(label)} className="flex justify-between py-2.5 gap-3">
                <span className="font-mono text-[#868A93]">{label}</span>
                <span className={`${mono ? 'font-mono' : ''} font-semibold text-[#16181D] text-right`}>
                  {val}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 rp-surface-elevated p-6 space-y-4">
          <div className="border-b border-[rgba(22,24,29,0.08)] pb-3 flex items-center justify-between">
            <div>
              <span className="font-mono text-[10px] text-[#23479E] uppercase font-semibold tracking-wider block">
                75% Behavioral Layer
              </span>
              <h2 className="font-display text-2xl font-semibold text-[#16181D] mt-0.5">
                Weighted Risk Signals
              </h2>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#F1EEE8] font-mono text-[10px] font-semibold text-[#5A5E67]">
              {signals.length} Vectors
            </span>
          </div>

          <div className="space-y-2.5">
            {signals.map((sig, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-[#F6F4F0] border border-[rgba(22,24,29,0.07)] space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-[#16181D]">{sig.signal_name}</span>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-medium uppercase bg-white border border-[rgba(22,24,29,0.08)] text-[#5A5E67]">
                      {sig.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#16181D]">+{sig.contribution_score} pts</span>
                    <RiskLevelBadge level={sig.severity} />
                  </div>
                </div>
                <p className="text-xs text-[#5A5E67] leading-relaxed">{sig.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Rules & Mapped PCA Shift Sensitivity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rp-surface-elevated p-6 space-y-4">
          <div className="border-b border-[rgba(22,24,29,0.08)] pb-3">
            <span className="font-mono text-[10px] text-[#C63636] uppercase font-semibold tracking-wider block">
              Deterministic Guardrails
            </span>
            <h2 className="font-display text-2xl font-semibold text-[#16181D] mt-0.5">
              Rule Engine Executions
            </h2>
          </div>

          <div className="space-y-2.5">
            {rules.map((rule, idx) => (
              <div
                key={idx}
                className={`p-3.5 rounded-xl border text-xs ${
                  rule.triggered
                    ? 'bg-[#C63636]/7 border-[#C63636]/25 text-[#16181D]'
                    : 'bg-[#F6F4F0]/75 border-[rgba(22,24,29,0.07)] text-[#868A93]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono font-semibold">
                  <span className={rule.triggered ? 'text-[#C63636]' : 'text-[#5A5E67]'}>
                    {rule.triggered ? '● ' : '○ '}
                    {rule.rule_name}
                  </span>
                  <span className="text-[10px] text-[#868A93]">{rule.rule_code}</span>
                </div>
                <p className="text-xs leading-relaxed text-[#5A5E67] mt-1">{rule.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rp-surface-elevated p-6 space-y-4">
          <div className="border-b border-[rgba(22,24,29,0.08)] pb-3 flex items-center justify-between">
            <div>
              <span className="font-mono text-[10px] text-[#23479E] uppercase font-semibold tracking-wider block">
                Synthetic RF Layer
              </span>
              <h2 className="font-display text-2xl font-semibold text-[#16181D] mt-0.5">
                Mapped PCA Shift Sensitivity
              </h2>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#23479E]/10 font-mono text-xs font-semibold text-[#23479E]">
              ML: {ml_anomaly_score}%
            </span>
          </div>

          <p className="text-xs text-[#5A5E67] leading-relaxed">
            Weighted by synthetic RandomForest feature importance multiplied by local transaction shift from legitimate baseline.
          </p>

          <div className="space-y-3 text-xs pt-1">
            {Object.entries(ml_feature_importances).map(([feat, pct]) => (
              <div key={feat} className="space-y-1.5">
                <div className="flex justify-between font-medium text-[11px] gap-2">
                  <span className="text-[#16181D]">{feat.replace(/_/g, ' ')}</span>
                  <span className="font-mono font-semibold text-[#23479E]">{pct}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#F1EEE8] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#23479E] transition-all"
                    style={{ width: `${Math.min(pct, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Framer Motion Accessible AI Assistant Sheet Drawer */}
      <AnimatePresence>
        {chatOpen && (
          <div className="fixed inset-0 z-50">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setChatOpen(false)}
              className="fixed inset-0 bg-[#16181D]/35 backdrop-blur-md"
              aria-hidden="true"
            />

            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-labelledby="chat-drawer-title"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-[#F6F4F0] border-l border-[rgba(22,24,29,0.1)] shadow-2xl flex flex-col justify-between p-6"
            >
              <div className="flex items-center justify-between border-b border-[rgba(22,24,29,0.1)] pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#16181D] text-[#F6F4F0] flex items-center justify-center">
                    <Terminal className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 id="chat-drawer-title" className="font-display font-semibold text-[#16181D] text-base">
                      RiskPilot AI Assistant
                    </h2>
                    <p className="font-mono text-[10px] text-[#868A93] uppercase tracking-wider">
                      Grounded Telemetry Q&amp;A
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close AI assistant"
                  onClick={() => setChatOpen(false)}
                  className="w-9 h-9 rounded-full bg-white border border-[rgba(22,24,29,0.14)] flex items-center justify-center text-[#16181D] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="py-3 flex flex-wrap gap-1.5 border-b border-[rgba(22,24,29,0.08)]">
                {[
                  'Why was this flagged?',
                  'What changed vs normal?',
                  'What are the strongest signals?',
                  'What should I verify?',
                ].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => void handleSendChat(chip)}
                    className="px-3 py-1 rounded-full bg-white hover:bg-[#16181D] text-[#16181D] hover:text-[#F6F4F0] border border-[rgba(22,24,29,0.12)] font-mono text-[10px] cursor-pointer transition-colors"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto py-4 space-y-3 text-xs">
                {messages.length === 0 ? (
                  <div className="text-center py-12 text-[#868A93] space-y-1.5">
                    <p className="font-semibold text-[#16181D] text-sm">Ask any investigation question.</p>
                    <p className="text-xs">Answers are grounded strictly in stored transaction telemetry.</p>
                  </div>
                ) : (
                  messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[88%] p-3.5 rounded-2xl text-xs leading-relaxed space-y-2 ${
                          m.sender === 'user'
                            ? 'bg-[#16181D] text-[#F6F4F0]'
                            : 'bg-white border border-[rgba(22,24,29,0.09)] text-[#16181D]'
                        }`}
                      >
                        <div>{m.text}</div>
                        {m.sources && m.sources.length > 0 && (
                          <div className="pt-1.5 border-t border-[rgba(22,24,29,0.09)] font-mono text-[10px] text-[#868A93]">
                            Context: {m.sources.join(' • ')}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
                {chatLoading && (
                  <div className="flex items-center gap-2 font-mono text-[11px] text-[#5A5E67] py-2">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#23479E]" />
                    <span>Querying context telemetry…</span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[rgba(22,24,29,0.1)] flex items-center gap-2">
                <input
                  id="investigation-chat-input"
                  name="question"
                  type="text"
                  autoFocus
                  aria-label="Ask AI Assistant"
                  placeholder="Ask AI Assistant…"
                  value={inputQuestion}
                  onChange={(e) => setInputQuestion(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && void handleSendChat()}
                  className="flex-1 bg-white border border-[rgba(22,24,29,0.14)] rounded-full px-4 py-2.5 text-xs text-[#16181D] placeholder-[#868A93] focus:outline-none focus:border-[#23479E]"
                />
                <button
                  type="button"
                  aria-label="Send question"
                  onClick={() => void handleSendChat()}
                  disabled={!inputQuestion.trim() || chatLoading}
                  className="w-10 h-10 rounded-full bg-[#16181D] hover:bg-[#272B33] text-[#F6F4F0] flex items-center justify-center disabled:opacity-40 cursor-pointer transition-colors shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
