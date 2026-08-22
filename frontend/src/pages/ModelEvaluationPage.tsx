import React, { useEffect, useState, useRef } from 'react';
import { RefreshCw, FileText, ShieldCheck, Info } from 'lucide-react';
import { 
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, 
  CartesianGrid, Legend 
} from 'recharts';
import gsap from 'gsap';
import type { ModelEvaluationData } from '../types';
import { getApiUrl } from '../config/api';

export const ModelEvaluationPage: React.FC = () => {
  const [data, setData] = useState<ModelEvaluationData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedThreshold, setSelectedThreshold] = useState<number>(0.50);
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchEvaluation = () => {
    setLoading(true);
    fetch(getApiUrl('/api/model/evaluation'))
      .then((res) => res.json())
      .then((resData) => {
        setData(resData);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load model evaluation:', err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchEvaluation();
  }, []);

  useEffect(() => {
    if (!loading && data && containerRef.current) {
      gsap.fromTo(
        containerRef.current.querySelectorAll('.gsap-fade-up'),
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.35, stagger: 0.04, ease: 'power2.out' }
      );
    }
  }, [loading, data]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex items-center space-x-3 font-mono text-xs text-[#8A857C]">
          <RefreshCw className="w-4 h-4 animate-spin text-[#8B3A2A]" />
          <span>[ LOADING HELD-OUT EVALUATION METRICS... ]</span>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-8 text-center font-mono text-xs text-[#8A857C]">
        <p>Failed to load model evaluation payload.</p>
        <button onClick={fetchEvaluation} className="mt-4 px-4 py-2 font-mono text-xs font-semibold text-white bg-[#8B3A2A]">
          RETRY
        </button>
      </div>
    );
  }

  const { model_version, dataset_name, split_policy, held_out_metrics: m, threshold_curve, model_limitations } = data;
  const selectedCurvePoint = threshold_curve.find((pt) => Math.abs(pt.threshold - selectedThreshold) < 0.05) || threshold_curve[4];

  return (
    <div ref={containerRef} className="space-y-8 pb-12">
      {/* Header — Technical ML Lab Format */}
      <div className="gsap-fade-up border-b border-[#2E2E2E] pb-6 space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#8B3A2A]">
            MODEL // EVALUATION
          </span>
          <div className="flex items-center space-x-3 font-mono text-[10px]">
            <span className="text-[#8A857C]">VER: <strong className="text-[#C8C4BC]">{model_version}</strong></span>
            <button
              onClick={fetchEvaluation}
              className="px-2.5 py-1 text-[#C8C4BC] bg-[#242424] hover:bg-[#2A2A2A] border border-[#3A3A3A] cursor-pointer"
            >
              RELOAD METRICS
            </button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F0ECE1] font-sans">
              HELD-OUT TEST SET<br />MODEL EVALUATION
            </h1>
            <p className="text-xs text-[#8A857C] mt-2 max-w-2xl leading-relaxed font-sans">
              Programmatic performance measured on an untouched 15% held-out test split ({m.sample_counts.total.toLocaleString()} samples). Calculated directly from real predictions.
            </p>
          </div>

          <div className="font-mono text-xs text-right border-l-2 border-[#8B3A2A] pl-4 py-1">
            <div className="text-[10px] text-[#706B63] uppercase">SPLIT POLICY</div>
            <div className="text-[#C8C4BC] font-bold">{split_policy}</div>
          </div>
        </div>
      </div>

      {/* Dataset & Split Info Strip */}
      <div className="gsap-fade-up bg-[#202020] p-3 border border-[#2E2E2E] flex flex-wrap items-center justify-between gap-4 font-mono text-xs">
        <div className="flex items-center space-x-2 text-[#8A857C]">
          <FileText className="w-3.5 h-3.5 text-[#8B3A2A]" />
          <span>Dataset: <strong className="text-[#C8C4BC]">{dataset_name}</strong></span>
        </div>
        <div className="flex items-center space-x-2 text-[#8A857C]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#4E8752]" />
          <span>Evaluation Set: <strong className="text-[#C8C4BC]">{m.sample_counts.total} samples</strong> ({m.sample_counts.fraud_count} Fraud / {m.sample_counts.legitimate_count} Legitimate)</span>
        </div>
      </div>

      {/* Primary Technical Metrics Grid */}
      <div className="gsap-fade-up grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 py-2 border-b border-[#2E2E2E] font-mono">
        <div className="space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#706B63] block">PRECISION</span>
          <div className="text-4xl font-extrabold text-[#C8C4BC]">{m.precision}%</div>
          <p className="text-[10px] text-[#706B63] pt-1 font-sans">
            True positive fraud proportion among model alerts.
          </p>
        </div>

        <div className="space-y-1 sm:border-l border-[#2E2E2E] sm:pl-6">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#706B63] block">RECALL</span>
          <div className="text-4xl font-extrabold text-[#4E8752]">{m.recall}%</div>
          <p className="text-[10px] text-[#706B63] pt-1 font-sans">
            Sensitivity ratio of actual fraud caught.
          </p>
        </div>

        <div className="space-y-1 lg:border-l border-[#2E2E2E] lg:pl-6">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#706B63] block">F1 SCORE</span>
          <div className="text-4xl font-extrabold text-[#C8C4BC]">{m.f1_score}%</div>
          <p className="text-[10px] text-[#706B63] pt-1 font-sans">
            Harmonic balance of precision and recall.
          </p>
        </div>

        <div className="space-y-1 sm:border-l border-[#2E2E2E] sm:pl-6">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#706B63] block">ACCURACY</span>
          <div className="text-4xl font-extrabold text-[#F0ECE1]">{m.accuracy}%</div>
          <p className="text-[10px] text-[#706B63] pt-1 font-sans">
            FPR: <span className="text-[#C8C4BC] font-bold">{m.false_positive_rate}%</span> | FNR: <span className="text-[#C8C4BC] font-bold">{m.false_negative_rate}%</span>
          </p>
        </div>
      </div>

      {/* Grid: Confusion Matrix & Financial Cost Impact */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Confusion Matrix Section */}
        <div className="gsap-fade-up bg-[#202020] p-5 border border-[#2E2E2E] space-y-4">
          <div className="flex items-center justify-between border-b border-[#2A2A2A] pb-3">
            <div>
              <span className="font-mono text-[10px] text-[#8B3A2A] uppercase font-bold block">[ MATRIX // CONFUSION ]</span>
              <h3 className="font-bold text-[#F0ECE1] text-sm font-sans mt-0.5">Programmatic 2x2 Evaluation Matrix</h3>
            </div>
            <span className="font-mono text-[10px] text-[#706B63]">THRESHOLD = 0.50</span>
          </div>

          <div className="grid grid-cols-2 gap-3 font-mono text-xs">
            {/* True Positive */}
            <div className="p-3.5 bg-[#141414] border-l-2 border-[#4E8752] space-y-1">
              <div className="text-[#4E8752] font-bold text-[11px]">TRUE POSITIVE</div>
              <div className="text-3xl font-extrabold text-[#F0ECE1]">{m.confusion_matrix.tp}</div>
              <p className="text-[10px] text-[#706B63] font-sans">Fraud correctly caught and blocked.</p>
            </div>

            {/* False Positive */}
            <div className="p-3.5 bg-[#141414] border-l-2 border-[#C28E38] space-y-1">
              <div className="text-[#C28E38] font-bold text-[11px]">FALSE POSITIVE</div>
              <div className="text-3xl font-extrabold text-[#F0ECE1]">{m.confusion_matrix.fp}</div>
              <p className="text-[10px] text-[#706B63] font-sans">Legitimate payments flagged.</p>
            </div>

            {/* False Negative */}
            <div className="p-3.5 bg-[#141414] border-l-2 border-[#A84332] space-y-1">
              <div className="text-[#A84332] font-bold text-[11px]">FALSE NEGATIVE</div>
              <div className="text-3xl font-extrabold text-[#F0ECE1]">{m.confusion_matrix.fn}</div>
              <p className="text-[10px] text-[#706B63] font-sans">Missed fraud (chargeback loss).</p>
            </div>

            {/* True Negative */}
            <div className="p-3.5 bg-[#141414] border-l-2 border-[#706B63] space-y-1">
              <div className="text-[#8A857C] font-bold text-[11px]">TRUE NEGATIVE</div>
              <div className="text-3xl font-extrabold text-[#F0ECE1]">{m.confusion_matrix.tn}</div>
              <p className="text-[10px] text-[#706B63] font-sans">Legitimate payments approved.</p>
            </div>
          </div>
        </div>

        {/* Business Cost Analysis */}
        <div className="gsap-fade-up bg-[#202020] p-5 border border-[#2E2E2E] space-y-4">
          <div className="flex items-center justify-between border-b border-[#2A2A2A] pb-3">
            <div>
              <span className="font-mono text-[10px] text-[#8B3A2A] uppercase font-bold block">[ IMPACT // FINANCIAL ]</span>
              <h3 className="font-bold text-[#F0ECE1] text-sm font-sans mt-0.5">Estimated Business Loss Analysis</h3>
            </div>
            <span className="font-mono text-[10px] text-[#4E8752] border border-[#4E8752]/30 px-2 py-0.5">BENCHMARK EVALUATION</span>
          </div>

          <div className="space-y-3 font-mono text-xs">
            <div className="p-3 bg-[#141414] border border-[#2E2E2E] space-y-1">
              <div className="flex justify-between font-bold text-[#C28E38]">
                <span>Estimated False-Positive Friction</span>
                <span>${m.business_costs.estimated_fp_cost.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              <p className="text-[10px] text-[#706B63] font-sans">
                {m.confusion_matrix.fp} FP(s) × avg payment value ${m.business_costs.avg_legitimate_amount}.
              </p>
            </div>

            <div className="p-3 bg-[#141414] border border-[#2E2E2E] space-y-1">
              <div className="flex justify-between font-bold text-[#A84332]">
                <span>Estimated Uncaught Fraud Loss</span>
                <span>${m.business_costs.estimated_fn_loss.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              <p className="text-[10px] text-[#706B63] font-sans">
                {m.confusion_matrix.fn} FN(s) × avg fraud value ${m.business_costs.avg_fraud_amount}.
              </p>
            </div>

            <div className="p-3 bg-[#141414] border-l-2 border-[#4E8752] space-y-1">
              <div className="flex justify-between font-bold text-[#4E8752] text-sm">
                <span>NET SAVED MERCHANT CAPITAL</span>
                <span>${m.business_costs.net_saved_capital.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              <p className="text-[10px] text-[#706B63] font-sans">
                Total fraud prevented (${m.business_costs.prevented_fraud_capital.toLocaleString()}) minus FP friction.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Threshold Tradeoff Chart */}
      <div className="gsap-fade-up bg-[#202020] p-5 border border-[#2E2E2E] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#2A2A2A] pb-3">
          <div>
            <span className="font-mono text-[10px] text-[#8B3A2A] uppercase font-bold block">[ TRADEOFF // THRESHOLD ]</span>
            <h3 className="font-bold text-[#F0ECE1] text-sm font-sans mt-0.5">Decision Threshold Tradeoff Visualization</h3>
          </div>

          <div className="flex items-center space-x-2 font-mono text-xs">
            <span className="text-[#706B63]">THRESHOLD:</span>
            <select
              value={selectedThreshold}
              onChange={(e) => setSelectedThreshold(parseFloat(e.target.value))}
              className="bg-[#141414] border border-[#2E2E2E] text-xs py-1 px-2.5 text-[#C8C4BC] font-bold cursor-pointer"
            >
              {threshold_curve.map((pt) => (
                <option key={pt.threshold} value={pt.threshold}>
                  {pt.threshold.toFixed(2)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Selected Threshold Inspection Pill */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#141414] p-3 border border-[#2E2E2E] font-mono text-xs">
          <div>
            <span className="text-[#706B63] block text-[9px] uppercase">Precision</span>
            <span className="font-bold text-[#C8C4BC] text-sm">{selectedCurvePoint.precision}%</span>
          </div>
          <div>
            <span className="text-[#706B63] block text-[9px] uppercase">Recall</span>
            <span className="font-bold text-[#4E8752] text-sm">{selectedCurvePoint.recall}%</span>
          </div>
          <div>
            <span className="text-[#706B63] block text-[9px] uppercase">False Positives</span>
            <span className="font-bold text-[#C28E38] text-sm">{selectedCurvePoint.false_positives}</span>
          </div>
          <div>
            <span className="text-[#706B63] block text-[9px] uppercase">False Negatives</span>
            <span className="font-bold text-[#A84332] text-sm">{selectedCurvePoint.false_negatives}</span>
          </div>
        </div>

        {/* Recharts Curve */}
        <div className="h-64 pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={threshold_curve}>
              <CartesianGrid strokeDasharray="2 2" vertical={false} stroke="#2E2E2E" />
              <XAxis dataKey="threshold" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#706B63', fontFamily: 'JetBrains Mono' }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#706B63', fontFamily: 'JetBrains Mono' }} domain={[0, 100]} />
              <Tooltip contentStyle={{ backgroundColor: '#141414', borderRadius: '0px', border: '1px solid #3A3A3A', color: '#C8C4BC', fontSize: '11px', fontFamily: 'JetBrains Mono' }} />
              <Legend verticalAlign="top" height={36} />
              <Line type="monotone" dataKey="precision" stroke="#8B3A2A" strokeWidth={2} name="Precision (%)" />
              <Line type="monotone" dataKey="recall" stroke="#4E8752" strokeWidth={2} name="Recall (%)" />
              <Line type="monotone" dataKey="f1_score" stroke="#C28E38" strokeWidth={2} name="F1 Score (%)" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Limitations Section */}
      <div className="gsap-fade-up bg-[#202020] p-5 border border-[#2E2E2E] space-y-3">
        <h3 className="font-bold text-xs flex items-center gap-2 text-[#C28E38] font-mono uppercase">
          <Info className="w-4 h-4" />
          <span>Model Scope & Limitation Disclosures</span>
        </h3>

        <ul className="space-y-1.5 text-xs text-[#8A857C] list-disc list-inside leading-relaxed font-mono">
          {model_limitations.map((lim, idx) => (
            <li key={idx}>{lim}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};
