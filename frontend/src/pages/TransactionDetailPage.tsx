import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, MessageSquare, Send, RefreshCw, Terminal
} from 'lucide-react';
import gsap from 'gsap';
import type { DetailedInvestigationResponse } from '../types';
import { RiskLevelBadge, DecisionBadge } from '../components/common/RiskBadge';
import { getApiUrl } from '../config/api';

export const TransactionDetailPage: React.FC = () => {
  const { transactionId } = useParams<{ transactionId: string }>();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);

  const [data, setData] = useState<DetailedInvestigationResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // AI Assistant Chat Drawer State
  const [chatOpen, setChatOpen] = useState<boolean>(false);
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'assistant'; text: string; sources?: string[] }>>([]);
  const [inputQuestion, setInputQuestion] = useState<string>('');
  const [chatLoading, setChatLoading] = useState<boolean>(false);

  useEffect(() => {
    if (!transactionId) return;
    setLoading(true);
    fetch(getApiUrl(`/api/investigations/${transactionId}`))
      .then((res) => res.json())
      .then((resData) => {
        setData(resData);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load investigation details:', err);
        setLoading(false);
      });
  }, [transactionId]);

  useEffect(() => {
    if (!loading && data && containerRef.current) {
      gsap.fromTo(
        containerRef.current.querySelectorAll('.gsap-fade-up'),
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.35, stagger: 0.04, ease: 'power2.out' }
      );
    }
  }, [loading, data]);

  const handleSendChat = () => {
    if (!inputQuestion.trim() || !transactionId) return;
    const q = inputQuestion.trim();
    setInputQuestion('');
    setMessages((prev) => [...prev, { sender: 'user', text: q }]);
    setChatLoading(true);

    fetch(getApiUrl(`/api/investigations/${transactionId}/chat`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transaction_id: transactionId, question: q }),
    })
      .then((res) => res.json())
      .then((resData) => {
        setMessages((prev) => [
          ...prev,
          { sender: 'assistant', text: resData.answer, sources: resData.source_context_used },
        ]);
        setChatLoading(false);
      })
      .catch(() => {
        setMessages((prev) => [
          ...prev,
          { sender: 'assistant', text: 'Error executing investigation query. Please try again.' },
        ]);
        setChatLoading(false);
      });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex items-center space-x-3 text-[#8A857C] font-mono text-xs">
          <RefreshCw className="w-4 h-4 animate-spin text-[#8B3A2A]" />
          <span>[ RETRIEVING INVESTIGATION DOSSIER... ]</span>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-8 text-center font-mono text-xs text-[#8A857C]">
        <p>Transaction payload not found in system database.</p>
        <button onClick={() => navigate('/transactions')} className="mt-4 px-3 py-1.5 font-mono text-xs text-[#C8C4BC] bg-[#242424] border border-[#3A3A3A]">
          RETURN TO TRANSACTIONS
        </button>
      </div>
    );
  }

  const { transaction: tx, risk_score, risk_level, decision, confidence, ml_anomaly_score, ml_feature_importances, signals, rules, investigation: inv } = data;

  return (
    <div ref={containerRef} className="space-y-8 pb-12">
      {/* Navigation Header */}
      <div className="gsap-fade-up border-b border-[#2E2E2E] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-mono">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => navigate('/transactions')}
            className="p-1.5 bg-[#202020] border border-[#2E2E2E] hover:bg-[#2A2A2A] transition-colors cursor-pointer text-[#C8C4BC]"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <span className="text-[10px] text-[#8B3A2A] uppercase font-bold block">[ AI INVESTIGATOR // ANALYSIS ]</span>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-[#F0ECE1]">{tx.transaction_id}</h1>
              {tx.is_simulated && (
                <span className="px-1.5 py-0.2 text-[9px] font-bold bg-[#8B3A2A]/20 text-[#8B3A2A] border border-[#8B3A2A]/40">
                  SANDBOX
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          onClick={() => setChatOpen(true)}
          className="inline-flex items-center space-x-2 px-3.5 py-1.5 bg-[#8B3A2A] hover:bg-[#A34533] text-white text-xs font-semibold tracking-wider transition-colors cursor-pointer border border-[#A34533]/40 self-start sm:self-auto"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>ASK AI ASSISTANT</span>
        </button>
      </div>

      {/* Main Score Banner — Technical Poster Readouts */}
      <div className="gsap-fade-up bg-[#202020] p-6 border border-[#2E2E2E] grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 items-center font-mono">
        <div className="space-y-1">
          <span className="text-[10px] font-bold text-[#706B63] uppercase tracking-widest block">TRANSACTION</span>
          <div className="text-xl font-extrabold text-[#F0ECE1]">{tx.transaction_id}</div>
          <div className="text-[10px] text-[#706B63] pt-0.5">Val: ${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} {tx.currency}</div>
        </div>

        <div className="space-y-1 sm:border-l border-[#2E2E2E] sm:pl-6">
          <span className="text-[10px] font-bold text-[#706B63] uppercase tracking-widest block">RISK SCORE</span>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-extrabold text-[#F0ECE1]">{risk_score}<span className="text-sm text-[#706B63]">/100</span></span>
            <RiskLevelBadge level={risk_level} />
          </div>
        </div>

        <div className="space-y-1 md:border-l border-[#2E2E2E] md:pl-6">
          <span className="text-[10px] font-bold text-[#706B63] uppercase tracking-widest block">ML FRAUD PROBABILITY</span>
          <div className="text-3xl font-extrabold text-[#8B3A2A]">
            {ml_anomaly_score}%
          </div>
        </div>

        <div className="space-y-1 sm:text-right md:border-l border-[#2E2E2E] md:pl-6">
          <span className="text-[10px] font-bold text-[#706B63] uppercase tracking-widest block">SYSTEM CONFIDENCE / DECISION</span>
          <div className="text-lg font-bold text-[#C8C4BC] mb-1">{confidence}% CONFIDENCE</div>
          <div>
            <DecisionBadge decision={decision} />
          </div>
        </div>
      </div>

      {/* Intelligence Report Summary Box */}
      <div className="gsap-fade-up bg-[#202020] p-6 border border-[#2E2E2E] space-y-4">
        <div className="flex items-center justify-between border-b border-[#2A2A2A] pb-3 font-mono">
          <div>
            <span className="text-[10px] text-[#8B3A2A] uppercase font-bold block">[ INTELLIGENCE // REPORT ]</span>
            <h3 className="font-bold text-[#F0ECE1] text-sm font-sans mt-0.5">AI Investigator Contextual Rationale</h3>
          </div>

          {inv.is_fallback ? (
            <span className="text-[10px] font-bold text-[#C28E38] border border-[#C28E38]/30 px-2 py-0.5">
              DETERMINISTIC FALLBACK
            </span>
          ) : (
            <span className="text-[10px] font-bold text-[#4E8752] border border-[#4E8752]/30 px-2 py-0.5">
              GEMINI AI VERIFIED
            </span>
          )}
        </div>

        <div className="space-y-4">
          <div className="p-4 bg-[#141414] border-l-2 border-[#8B3A2A] text-xs font-sans text-[#E2DEC5] leading-relaxed">
            "{inv.summary}"
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 font-mono text-xs">
            {/* Primary Evidence */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold uppercase text-[#706B63] tracking-widest block">PRIMARY ANOMALY EVIDENCE</span>
              <ul className="space-y-2 text-[#C8C4BC]">
                {inv.evidence.map((ev, idx) => (
                  <li key={idx} className="flex items-start space-x-2 bg-[#141414] p-2.5 border border-[#2E2E2E]">
                    <span className="w-1.5 h-1.5 bg-[#8B3A2A] mt-1.5 shrink-0" />
                    <span className="leading-relaxed text-[11px]">{ev}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Recommended Next Step */}
            <div className="space-y-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-[#706B63] tracking-widest block mb-1.5">RECOMMENDED ACTION STEP</span>
                <div className="p-3 bg-[#141414] border-l-2 border-[#C28E38] text-xs font-sans text-[#E0A84D] leading-relaxed">
                  {inv.recommended_next_step}
                </div>
              </div>

              {inv.limitations && inv.limitations.length > 0 && (
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#706B63] tracking-widest block mb-1">SYSTEM SCOPE & LIMITATIONS</span>
                  <ul className="text-[10px] text-[#706B63] list-disc list-inside space-y-0.5">
                    {inv.limitations.map((lim, idx) => (
                      <li key={idx}>{lim}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Telemetry & Signals Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Telemetry Data */}
        <div className="gsap-fade-up bg-[#202020] p-5 border border-[#2E2E2E] space-y-4">
          <div className="border-b border-[#2A2A2A] pb-3 font-mono">
            <span className="text-[10px] text-[#8B3A2A] uppercase font-bold block">[ VECTOR // TELEMETRY ]</span>
            <h3 className="font-bold text-[#F0ECE1] text-sm font-sans mt-0.5">Transaction Parameters</h3>
          </div>

          <div className="space-y-2.5 text-xs font-mono">
            <div className="flex justify-between py-1 border-b border-[#2E2E2E]/60">
              <span className="text-[#706B63]">Merchant</span>
              <span className="font-bold text-[#C8C4BC] font-sans">{tx.merchant_name}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#2E2E2E]/60">
              <span className="text-[#706B63]">Payment Method</span>
              <span className="text-[#C8C4BC]">{tx.payment_method}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#2E2E2E]/60">
              <span className="text-[#706B63]">Device ID</span>
              <span className="text-[#8A857C]">{tx.device_id}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#2E2E2E]/60">
              <span className="text-[#706B63]">IP Address</span>
              <span className="text-[#8A857C]">{tx.ip_address}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#2E2E2E]/60">
              <span className="text-[#706B63]">Location</span>
              <span className="text-[#C8C4BC]">{tx.location_city}, {tx.location_country}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#2E2E2E]/60">
              <span className="text-[#706B63]">24h Velocity</span>
              <span className="font-bold text-[#F0ECE1]">{tx.velocity_last_24h} txns</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[#706B63]">24h Failed Attempts</span>
              <span className={`font-bold ${tx.failed_attempts_24h > 0 ? 'text-[#A84332]' : 'text-[#C8C4BC]'}`}>
                {tx.failed_attempts_24h} attempts
              </span>
            </div>
          </div>
        </div>

        {/* Right: Evaluated Risk Signals */}
        <div className="gsap-fade-up lg:col-span-2 bg-[#202020] p-5 border border-[#2E2E2E] space-y-4">
          <div className="border-b border-[#2A2A2A] pb-3 font-mono flex items-center justify-between">
            <div>
              <span className="text-[10px] text-[#8B3A2A] uppercase font-bold block">[ SIGNALS // EVALUATED ]</span>
              <h3 className="font-bold text-[#F0ECE1] text-sm font-sans mt-0.5">Weighted Risk Signal Breakdown</h3>
            </div>
            <span className="text-[10px] text-[#706B63]">8 TELEMETRY VECTORS</span>
          </div>

          <div className="space-y-2.5">
            {signals.map((sig, idx) => (
              <div key={idx} className="p-3 bg-[#141414] border border-[#2E2E2E] space-y-1">
                <div className="flex items-center justify-between font-mono">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-xs text-[#F0ECE1]">{sig.signal_name}</span>
                    <span className="px-1.5 py-0.2 text-[9px] font-bold uppercase bg-[#242424] text-[#8A857C] border border-[#3A3A3A]">
                      {sig.category}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-[#C8C4BC]">+{sig.contribution_score} pts</span>
                    <RiskLevelBadge level={sig.severity} />
                  </div>
                </div>
                <p className="text-[11px] text-[#8A857C] font-sans leading-relaxed">{sig.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Grid: Rules & ML Model Feature Importance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Deterministic Rule Engine */}
        <div className="gsap-fade-up bg-[#202020] p-5 border border-[#2E2E2E] space-y-4 font-mono">
          <div className="border-b border-[#2A2A2A] pb-3">
            <span className="text-[10px] text-[#8B3A2A] uppercase font-bold block">[ RULES // DETERMINISTIC ]</span>
            <h3 className="font-bold text-[#F0ECE1] text-sm font-sans mt-0.5">Rule Engine Executions</h3>
          </div>

          <div className="space-y-2">
            {rules.map((rule, idx) => (
              <div
                key={idx}
                className={`p-2.5 border text-xs flex items-start space-x-2.5 ${
                  rule.triggered
                    ? 'bg-[#A84332]/10 border-[#A84332]/40 text-[#A84332]'
                    : 'bg-[#141414] border-[#2E2E2E] text-[#706B63] opacity-60'
                }`}
              >
                <div className="space-y-0.5 flex-1">
                  <div className="flex items-center justify-between font-bold">
                    <span>{rule.rule_name}</span>
                    <span className="text-[9px]">{rule.rule_code}</span>
                  </div>
                  <p className="text-[10px] font-sans leading-relaxed text-[#8A857C]">{rule.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Scikit-Learn Feature Contributions */}
        <div className="gsap-fade-up bg-[#202020] p-5 border border-[#2E2E2E] space-y-4 font-mono">
          <div className="border-b border-[#2A2A2A] pb-3 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-[#8B3A2A] uppercase font-bold block">[ ML // FEATURE IMPORTANCE ]</span>
              <h3 className="font-bold text-[#F0ECE1] text-sm font-sans mt-0.5">Classifier Contribution Scores</h3>
            </div>
            <span className="text-xs font-bold text-[#8B3A2A]">
              ML SCORE: {ml_anomaly_score}%
            </span>
          </div>

          <div className="space-y-3 text-xs">
            {Object.entries(ml_feature_importances).map(([feat, pct]) => (
              <div key={feat} className="space-y-1">
                <div className="flex justify-between text-[#8A857C] font-medium capitalize text-[11px]">
                  <span>{feat.replace(/_/g, ' ')}</span>
                  <span className="font-bold text-[#C8C4BC]">{pct}%</span>
                </div>
                <div className="w-full h-1.5 bg-[#141414] border border-[#2E2E2E]">
                  <div
                    className="h-full bg-[#8B3A2A] transition-all"
                    style={{ width: `${Math.min(pct, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive AI Assistant Drawer */}
      {chatOpen && (
        <div className="fixed inset-0 z-50 bg-[#141414]/80 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-md bg-[#202020] border-l border-[#2E2E2E] h-full shadow-2xl flex flex-col justify-between p-4 font-mono">
            <div className="flex items-center justify-between border-b border-[#2E2E2E] pb-3">
              <div className="flex items-center space-x-2">
                <Terminal className="w-4 h-4 text-[#8B3A2A]" />
                <div>
                  <h3 className="font-bold text-[#F0ECE1] text-xs">RISKPILOT AI ASSISTANT</h3>
                  <p className="text-[9px] text-[#706B63]">Contextual Telemetry Q&A</p>
                </div>
              </div>
              <button
                onClick={() => setChatOpen(false)}
                className="p-1 text-[#706B63] hover:text-[#C8C4BC] cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Quick Prompt Chips */}
            <div className="py-2.5 flex flex-wrap gap-1 border-b border-[#2E2E2E] text-[10px]">
              {[
                "Why was this flagged?",
                "What changed vs normal?",
                "What are the strongest signals?",
                "What should I verify?"
              ].map((chip) => (
                <button
                  key={chip}
                  onClick={() => setInputQuestion(chip)}
                  className="px-2 py-1 bg-[#141414] hover:bg-[#2A2A2A] text-[#8A857C] hover:text-[#C8C4BC] border border-[#2E2E2E] cursor-pointer transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto py-3 space-y-3 text-xs">
              {messages.length === 0 ? (
                <div className="text-center py-12 text-[#706B63] text-[11px] space-y-1">
                  <p className="font-bold text-[#8A857C]">Ask any investigation question.</p>
                  <p className="text-[10px]">Answers strictly grounded in payload data.</p>
                </div>
              ) : (
                messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] p-2.5 text-[11px] leading-relaxed border ${
                        m.sender === 'user'
                          ? 'bg-[#8B3A2A] text-white border-[#A34533]'
                          : 'bg-[#141414] text-[#C8C4BC] border-[#2E2E2E]'
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                ))
              )}
              {chatLoading && (
                <div className="flex items-center space-x-2 text-[10px] text-[#706B63] py-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#8B3A2A]" />
                  <span>[ QUERYING CONTEXT DATA... ]</span>
                </div>
              )}
            </div>

            {/* Input Footer */}
            <div className="pt-3 border-t border-[#2E2E2E] flex items-center space-x-2">
              <input
                type="text"
                placeholder="Ask AI Assistant..."
                value={inputQuestion}
                onChange={(e) => setInputQuestion(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                className="flex-1 bg-[#141414] border border-[#2E2E2E] px-3 py-1.5 text-xs text-[#C8C4BC] placeholder-[#706B63] focus:outline-none focus:border-[#8B3A2A]"
              />
              <button
                onClick={handleSendChat}
                disabled={!inputQuestion.trim() || chatLoading}
                className="p-2 bg-[#8B3A2A] hover:bg-[#A34533] text-white disabled:opacity-40 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
