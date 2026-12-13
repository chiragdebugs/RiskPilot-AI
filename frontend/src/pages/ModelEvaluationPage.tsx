import React, { useCallback, useEffect, useState } from 'react';
import { FileText, Info, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { motion } from 'framer-motion';
import type { ModelEvaluationData } from '../types';
import { PageHeader } from '../components/common/PageHeader';
import { apiRequest } from '../config/api';

export const ModelEvaluationPage: React.FC = () => {
  const [data, setData] = useState<ModelEvaluationData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedThreshold, setSelectedThreshold] = useState<number>(0.50);

  const loadEvaluation = useCallback(async (signal?: AbortSignal, showSpinner = false) => {
    if (showSpinner) setLoading(true);
    setError(null);
    try {
      const { data: resData } = await apiRequest<ModelEvaluationData>('/api/model/evaluation', { signal });
      if (!signal?.aborted) {
        setData(resData);
        setLoading(false);
      }
    } catch (err) {
      if (signal?.aborted) return;
      console.error('Failed to load model evaluation:', err);
      setError(err instanceof Error ? err.message : 'Failed to load model evaluation payload.');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadEvaluation(controller.signal, false);
    return () => controller.abort();
  }, [loadEvaluation]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-full bg-white/85 border border-[rgba(22,24,29,0.09)] font-mono text-xs text-[#5A5E67] shadow-xs">
          <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#23479E]" />
          <span>Loading Held-Out Evaluation Metrics…</span>
        </div>
      </div>
    );
  }

  if (error || !data || !data.held_out_metrics) {
    return (
      <div className="p-8 text-center rp-surface-elevated space-y-4">
        <p className="font-mono text-xs text-[#C63636] font-semibold">
          {error || 'Failed to load model evaluation payload.'}
        </p>
        <button
          type="button"
          onClick={() => void loadEvaluation(undefined, true)}
          className="rp-pill-primary px-5 py-2 text-xs font-semibold cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const {
    model_version,
    dataset_name,
    is_synthetic_benchmark,
    split_policy,
    held_out_metrics: m,
    threshold_curve = [],
    model_limitations = [],
  } = data;

  const selectedCurvePoint = threshold_curve.find((pt) => Math.abs(pt.threshold - selectedThreshold) < 0.05);

  const totalSamples = m.sample_counts?.total ?? 0;
  const activePrecision = selectedCurvePoint ? selectedCurvePoint.precision : m.precision;
  const activeRecall = selectedCurvePoint ? selectedCurvePoint.recall : m.recall;
  const activeF1 = selectedCurvePoint ? selectedCurvePoint.f1_score : m.f1_score;
  const activeFP = selectedCurvePoint ? selectedCurvePoint.false_positives : m.confusion_matrix.fp;
  const activeFN = selectedCurvePoint ? selectedCurvePoint.false_negatives : m.confusion_matrix.fn;
  const activeTP = selectedCurvePoint?.true_positives ?? (m.sample_counts.fraud_count - activeFN);
  const activeTN = selectedCurvePoint?.true_negatives ?? (m.sample_counts.legitimate_count - activeFP);
  const activeAccuracy =
    selectedCurvePoint?.accuracy ??
    (totalSamples > 0 ? Math.round(((activeTP + activeTN) / totalSamples) * 10000) / 100 : m.accuracy);
  const activeFPR =
    selectedCurvePoint?.false_positive_rate ??
    (activeFP + activeTN > 0 ? Math.round((activeFP / (activeFP + activeTN)) * 10000) / 100 : m.false_positive_rate);
  const activeFNR =
    selectedCurvePoint?.false_negative_rate ??
    (activeFN + activeTP > 0 ? Math.round((activeFN / (activeFN + activeTP)) * 10000) / 100 : m.false_negative_rate);

  const activeFpCost = selectedCurvePoint ? selectedCurvePoint.estimated_fp_cost : m.business_costs.estimated_fp_cost;
  const activeFnLoss = selectedCurvePoint ? selectedCurvePoint.estimated_fn_loss : m.business_costs.estimated_fn_loss;
  const activePrevented =
    selectedCurvePoint?.prevented_fraud_capital ??
    Math.max(0, Math.round(((activeTP / Math.max(m.confusion_matrix.tp, 1)) * m.business_costs.prevented_fraud_capital) * 100) / 100);
  const activeNetSaved =
    selectedCurvePoint?.net_saved_capital ?? Math.round((activePrevented - activeFpCost) * 100) / 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-8 pb-12"
    >
      <PageHeader
        eyebrow="Model Intelligence // Held-Out Benchmark"
        eyebrowTone="cobalt"
        title="Model Evaluation & Thresholds"
        description={`Programmatic held-out evaluation on an untouched 15% synthetic split (${totalSamples.toLocaleString()} samples) at threshold ${selectedThreshold.toFixed(2)}.`}
        actions={
          <>
            <span className="px-3.5 py-2 rounded-full bg-white/85 border border-[rgba(22,24,29,0.09)] font-mono text-[11px] text-[#5A5E67]">
              Ver: <strong className="text-[#16181D]">{model_version}</strong> · {split_policy}
            </span>
            <button
              type="button"
              onClick={() => void loadEvaluation(undefined, true)}
              className="rp-pill-secondary px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reload Metrics</span>
            </button>
          </>
        }
      />

      {/* Synthetic Benchmark Disclosure Bar */}
      <div className="rp-surface px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 font-mono text-xs">
        <div className="flex flex-wrap items-center gap-2.5 text-[#5A5E67]">
          <FileText className="w-4 h-4 text-[#23479E]" />
          <span>
            Dataset: <strong className="text-[#16181D]">{dataset_name}</strong>
          </span>
          {is_synthetic_benchmark !== false && (
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#B46914]/12 text-[#8E510C] border border-[#B46914]/25">
              Synthetic Benchmark (Demo Only)
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 text-[#5A5E67]">
          <ShieldCheck className="w-4 h-4 text-[#157A57]" />
          <span>
            Evaluation Set: <strong className="text-[#16181D]">{totalSamples}</strong> ({m.sample_counts.fraud_count} Fraud /{' '}
            {m.sample_counts.legitimate_count} Legitimate)
          </span>
        </div>
      </div>

      {/* Obsidian Threshold Calibration Chamber + Asymmetric Metric Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 rp-surface-obsidian p-6 sm:p-7 flex flex-col justify-between space-y-6">
          <div className="space-y-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E8A964] block">
              Active Inspection Threshold
            </span>
            <h2 className="font-display text-2xl font-semibold text-[#F6F4F0]">
              Decision Boundary Calibration
            </h2>
            <p className="text-xs text-[#A1A5AE] leading-relaxed">
              Select a probability threshold to recalculate Precision, Recall, Confusion Matrix, and Financial Impact live.
            </p>
          </div>

          <label htmlFor="model-threshold-select" className="block space-y-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#868A93] block">
              Classification Cutoff
            </span>
            <select
              id="model-threshold-select"
              name="threshold"
              value={selectedThreshold}
              onChange={(e) => setSelectedThreshold(parseFloat(e.target.value))}
              className="w-full rounded-full bg-white/10 border border-white/20 text-sm py-3 px-5 text-[#F6F4F0] font-mono font-semibold cursor-pointer focus:outline-none focus:border-[#88A9F2]"
            >
              {threshold_curve.map((pt) => (
                <option key={pt.threshold} value={pt.threshold} className="bg-[#16181D] text-[#F6F4F0]">
                  Threshold {pt.threshold.toFixed(2)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="lg:col-span-7 rp-surface-elevated p-6 sm:p-7 grid grid-cols-2 sm:grid-cols-4 gap-5 items-center">
          <div className="space-y-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#868A93] block">
              Precision @ {selectedThreshold.toFixed(2)}
            </span>
            <div className="font-display text-3xl sm:text-4xl font-semibold text-[#16181D]">
              {activePrecision}%
            </div>
            <p className="text-[11px] text-[#5A5E67]">True fraud share</p>
          </div>

          <div className="space-y-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#868A93] block">
              Recall @ {selectedThreshold.toFixed(2)}
            </span>
            <div className="font-display text-3xl sm:text-4xl font-semibold text-[#157A57]">
              {activeRecall}%
            </div>
            <p className="text-[11px] text-[#5A5E67]">Fraud capture ratio</p>
          </div>

          <div className="space-y-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#868A93] block">
              F1 Score @ {selectedThreshold.toFixed(2)}
            </span>
            <div className="font-display text-3xl sm:text-4xl font-semibold text-[#23479E]">
              {activeF1}%
            </div>
            <p className="text-[11px] text-[#5A5E67]">Harmonic balance</p>
          </div>

          <div className="space-y-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#868A93] block">
              Accuracy
            </span>
            <div className="font-display text-3xl sm:text-4xl font-semibold text-[#16181D]">
              {activeAccuracy}%
            </div>
            <p className="font-mono text-[10px] text-[#5A5E67]">
              FPR {activeFPR}% · FNR {activeFNR}%
            </p>
          </div>
        </div>
      </div>

      {/* Confusion Matrix & Illustrative Cost Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rp-surface-elevated p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[rgba(22,24,29,0.08)] pb-3">
            <div>
              <span className="font-mono text-[10px] text-[#23479E] uppercase font-semibold tracking-wider block">
                Confusion Matrix
              </span>
              <h2 className="font-display text-2xl font-semibold text-[#16181D] mt-0.5">
                2x2 Evaluation Matrix
              </h2>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#F1EEE8] font-mono text-[11px] font-semibold text-[#16181D]">
              t = {selectedThreshold.toFixed(2)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3.5 font-mono">
            <div className="p-4 rounded-2xl bg-[#157A57]/8 border border-[#157A57]/20 space-y-1">
              <div className="text-[#116346] font-semibold text-[10px] uppercase">True Positive</div>
              <div className="font-display text-3xl font-semibold text-[#16181D]">{activeTP}</div>
              <p className="text-[11px] text-[#5A5E67] font-sans">Fraud correctly caught.</p>
            </div>

            <div className="p-4 rounded-2xl bg-[#B46914]/8 border border-[#B46914]/20 space-y-1">
              <div className="text-[#8E510C] font-semibold text-[10px] uppercase">False Positive</div>
              <div className="font-display text-3xl font-semibold text-[#16181D]">{activeFP}</div>
              <p className="text-[11px] text-[#5A5E67] font-sans">Legitimate payments flagged.</p>
            </div>

            <div className="p-4 rounded-2xl bg-[#C63636]/8 border border-[#C63636]/20 space-y-1">
              <div className="text-[#A82828] font-semibold text-[10px] uppercase">False Negative</div>
              <div className="font-display text-3xl font-semibold text-[#16181D]">{activeFN}</div>
              <p className="text-[11px] text-[#5A5E67] font-sans">Missed fraud cases.</p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F1EEE8] border border-[rgba(22,24,29,0.08)] space-y-1">
              <div className="text-[#5A5E67] font-semibold text-[10px] uppercase">True Negative</div>
              <div className="font-display text-3xl font-semibold text-[#16181D]">{activeTN}</div>
              <p className="text-[11px] text-[#5A5E67] font-sans">Legitimate payments cleared.</p>
            </div>
          </div>
        </div>

        <div className="rp-surface-elevated p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[rgba(22,24,29,0.08)] pb-3">
            <div>
              <span className="font-mono text-[10px] text-[#157A57] uppercase font-semibold tracking-wider block">
                Financial Impact
              </span>
              <h2 className="font-display text-2xl font-semibold text-[#16181D] mt-0.5">
                Illustrative Synthetic Cost Analysis
              </h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#B46914]/12 text-[#8E510C] font-mono text-[10px] font-semibold">
              Synthetic Split
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-4 rounded-2xl bg-[#F6F4F0] border border-[rgba(22,24,29,0.08)] space-y-1">
              <div className="flex justify-between font-mono font-semibold text-[#8E510C]">
                <span>Estimated False-Positive Friction</span>
                <span>${activeFpCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              <p className="text-[11px] text-[#5A5E67]">
                {activeFP} FP(s) × avg legitimate value ${m.business_costs.avg_legitimate_amount}.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F6F4F0] border border-[rgba(22,24,29,0.08)] space-y-1">
              <div className="flex justify-between font-mono font-semibold text-[#A82828]">
                <span>Estimated Uncaught Fraud Loss</span>
                <span>${activeFnLoss.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              <p className="text-[11px] text-[#5A5E67]">
                {activeFN} FN(s) on synthetic test split (avg fraud ${m.business_costs.avg_fraud_amount}).
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#157A57]/10 border border-[#157A57]/25 space-y-1">
              <div className="flex justify-between font-mono font-semibold text-[#0F5D42] text-sm">
                <span>Net Saved Synthetic Capital</span>
                <span>${activeNetSaved.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              <p className="text-[11px] text-[#5A5E67]">
                Fraud prevented (${activePrevented.toLocaleString(undefined, { minimumFractionDigits: 2 })}) minus FP friction.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Decision Threshold Tradeoff Chart */}
      <div className="rp-surface-elevated p-6 space-y-4">
        <div className="border-b border-[rgba(22,24,29,0.08)] pb-3">
          <span className="font-mono text-[10px] text-[#23479E] uppercase font-semibold tracking-wider block">
            Threshold Sweep
          </span>
          <h2 className="font-display text-2xl font-semibold text-[#16181D] mt-0.5">
            Decision Threshold Tradeoff Curve
          </h2>
        </div>

        <div className="h-64 pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={threshold_curve}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(22,24,29,0.08)" />
              <XAxis dataKey="threshold" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#868A93', fontFamily: 'IBM Plex Mono' }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#868A93', fontFamily: 'IBM Plex Mono' }} domain={[0, 100]} />
              <Tooltip contentStyle={{ backgroundColor: '#16181D', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.12)', color: '#F6F4F0', fontSize: '11px', fontFamily: 'IBM Plex Mono' }} />
              <Legend verticalAlign="top" height={36} />
              <Line isAnimationActive={false} type="monotone" dataKey="precision" stroke="#C63636" strokeWidth={2.2} name="Precision (%)" />
              <Line isAnimationActive={false} type="monotone" dataKey="recall" stroke="#157A57" strokeWidth={2.2} name="Recall (%)" />
              <Line isAnimationActive={false} type="monotone" dataKey="f1_score" stroke="#23479E" strokeWidth={2.2} name="F1 Score (%)" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Disclosures */}
      <div className="rp-surface p-6 space-y-3">
        <h2 className="font-mono text-xs font-semibold flex items-center gap-2 text-[#16181D] uppercase tracking-wider">
          <Info className="w-4 h-4 text-[#23479E]" />
          <span>Model Scope &amp; Synthetic Data Disclosures</span>
        </h2>
        <ul className="space-y-1.5 text-xs text-[#5A5E67] list-disc list-inside leading-relaxed">
          {model_limitations.map((lim, idx) => (
            <li key={idx}>{lim}</li>
          ))}
        </ul>
      </div>
    </motion.div>
  );
};
