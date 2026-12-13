import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, ArrowRight, PlayCircle, RefreshCw, Server, User, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import type { DetailedInvestigationResponse, SimulationRequest } from '../types';
import { DecisionBadge, RiskLevelBadge } from '../components/common/RiskBadge';
import { PageHeader } from '../components/common/PageHeader';
import { apiRequest } from '../config/api';

const PRESET_LIST = [
  {
    id: 'SCENARIO_NORMAL',
    code: '01',
    title: 'Normal Payment',
    desc: '$65 Coffee, known device, US',
    tag: 'Low / Approve',
    tagCls: 'bg-[#157A57]/12 text-[#0F5D42]',
  },
  {
    id: 'SCENARIO_SUSPICIOUS_HIGH_VAL',
    code: '02',
    title: 'Suspicious High Val',
    desc: '$4,850 watch, new device, RO',
    tag: 'Policy Floor',
    tagCls: 'bg-[#B46914]/15 text-[#8E510C]',
  },
  {
    id: 'SCENARIO_RAPID_VELOCITY',
    code: '03',
    title: 'Rapid Velocity',
    desc: '9 txns/24h, proxy IP',
    tag: 'Critical / Block',
    tagCls: 'bg-[#C63636]/12 text-[#A82828]',
  },
  {
    id: 'SCENARIO_FAILED_ATTEMPTS',
    code: '04',
    title: 'Failed Attempts',
    desc: '3 failed auths, proxy IP',
    tag: 'Critical / Block',
    tagCls: 'bg-[#C63636]/12 text-[#A82828]',
  },
  {
    id: 'SCENARIO_LEGITIMATE_HIGH_VAL',
    code: '05',
    title: 'VIP High Value',
    desc: '$8,500 SaaS wire, VIP baseline',
    tag: 'VIP / Approve',
    tagCls: 'bg-[#157A57]/12 text-[#0F5D42]',
  },
];

export const SimulationPage: React.FC = () => {
  const navigate = useNavigate();
  const timersRef = useRef<number[]>([]);

  const [formData, setFormData] = useState<SimulationRequest>({
    amount: 4850.0,
    currency: 'USD',
    customer_id: 'CUST-9021',
    merchant_name: 'Luxury Watch Exchange',
    payment_method: 'CREDIT_CARD',
    device_id: 'DEV-NEW-8832',
    ip_address: '185.220.101.4',
    location_city: 'Bucharest',
    location_country: 'RO',
    velocity_last_24h: 6,
    failed_attempts_24h: 3,
    customer_account_age_days: 15,
    customer_baseline_avg_amount: 145.0,
  });

  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [step, setStep] = useState<number>(0);
  const [result, setResult] = useState<DetailedInvestigationResponse | null>(null);
  const [simError, setSimError] = useState<string | null>(null);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const updateField = <K extends keyof SimulationRequest>(key: K, value: SimulationRequest[K]) => {
    setFormData((prev) => ({
      ...prev,
      scenario_id: undefined,
      [key]: value,
    }));
  };

  const applyScenario = (scenarioId: string) => {
    setSimError(null);
    switch (scenarioId) {
      case 'SCENARIO_NORMAL':
        setFormData({
          scenario_id: 'SCENARIO_NORMAL',
          amount: 65.0,
          currency: 'USD',
          customer_id: 'CUST-1042',
          merchant_name: 'Blue Bottle Coffee',
          payment_method: 'APPLE_PAY',
          device_id: 'DEV-IPHONE-15-PRO',
          ip_address: '172.56.21.89',
          location_city: 'San Francisco',
          location_country: 'US',
          velocity_last_24h: 1,
          failed_attempts_24h: 0,
          customer_account_age_days: 180,
          customer_baseline_avg_amount: 70.0,
        });
        break;
      case 'SCENARIO_SUSPICIOUS_HIGH_VAL':
        setFormData({
          scenario_id: 'SCENARIO_SUSPICIOUS_HIGH_VAL',
          amount: 4850.0,
          currency: 'USD',
          customer_id: 'CUST-9021',
          merchant_name: 'Luxury Watch Exchange',
          payment_method: 'CREDIT_CARD',
          device_id: 'DEV-UNKNOWN-9921',
          ip_address: '185.220.101.5',
          location_city: 'Bucharest',
          location_country: 'RO',
          velocity_last_24h: 2,
          failed_attempts_24h: 0,
          customer_account_age_days: 30,
          customer_baseline_avg_amount: 120.0,
        });
        break;
      case 'SCENARIO_RAPID_VELOCITY':
        setFormData({
          scenario_id: 'SCENARIO_RAPID_VELOCITY',
          amount: 890.0,
          currency: 'USD',
          customer_id: 'CUST-4410',
          merchant_name: 'Digital Gift Cards Direct',
          payment_method: 'DEBIT_CARD',
          device_id: 'DEV-MACBOOK-AIR',
          ip_address: '193.218.45.12',
          location_city: 'Kyiv',
          location_country: 'UA',
          velocity_last_24h: 9,
          failed_attempts_24h: 1,
          customer_account_age_days: 15,
          customer_baseline_avg_amount: 95.0,
        });
        break;
      case 'SCENARIO_FAILED_ATTEMPTS':
        setFormData({
          scenario_id: 'SCENARIO_FAILED_ATTEMPTS',
          amount: 1450.0,
          currency: 'USD',
          customer_id: 'CUST-7723',
          merchant_name: 'TechSuperstore Online',
          payment_method: 'CREDIT_CARD',
          device_id: 'DEV-ANDROID-S24',
          ip_address: '194.26.29.110',
          location_city: 'Frankfurt',
          location_country: 'DE',
          velocity_last_24h: 4,
          failed_attempts_24h: 3,
          customer_account_age_days: 45,
          customer_baseline_avg_amount: 200.0,
        });
        break;
      case 'SCENARIO_LEGITIMATE_HIGH_VAL':
        setFormData({
          scenario_id: 'SCENARIO_LEGITIMATE_HIGH_VAL',
          amount: 8500.0,
          currency: 'USD',
          customer_id: 'CUST-VIP-001',
          merchant_name: 'SaaS Enterprise Cloud Billing',
          payment_method: 'CORPORATE_WIRE',
          device_id: 'DEV-ENTERPRISE-SERVER',
          ip_address: '64.233.160.1',
          location_city: 'New York',
          location_country: 'US',
          velocity_last_24h: 1,
          failed_attempts_24h: 0,
          customer_account_age_days: 400,
          customer_baseline_avg_amount: 8500.0,
        });
        break;
      default:
        break;
    }
  };

  const handleRunSimulation = async () => {
    clearTimers();
    setAnalyzing(true);
    setResult(null);
    setSimError(null);
    setStep(1);

    timersRef.current.push(window.setTimeout(() => setStep(2), 180));
    timersRef.current.push(window.setTimeout(() => setStep(3), 360));
    timersRef.current.push(window.setTimeout(() => setStep(4), 540));
    timersRef.current.push(window.setTimeout(() => setStep(5), 720));

    try {
      const { data } = await apiRequest<DetailedInvestigationResponse>('/api/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      timersRef.current.push(
        window.setTimeout(() => {
          setResult(data);
          setStep(6);
          setAnalyzing(false);
        }, 850)
      );
    } catch (err) {
      clearTimers();
      console.error('Simulation execution failed:', err);
      setSimError(err instanceof Error ? err.message : 'Simulation execution failed.');
      setStep(0);
      setAnalyzing(false);
    }
  };

  const inputClass =
    'w-full rounded-xl bg-[#F6F4F0] border border-[rgba(22,24,29,0.12)] px-3.5 py-2.5 text-xs text-[#16181D] focus:outline-none focus:border-[#23479E]';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-8 pb-12"
    >
      <PageHeader
        eyebrow="Simulation // Interactive Laboratory"
        eyebrowTone="cobalt"
        title="Risk Engine Simulator"
        description="Select a calibrated scenario preset or manually override payment telemetry vectors to inspect real-time composite scoring and AI dossiers."
      />

      {/* Presets */}
      <div className="space-y-3">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5A5E67] block">
          Calibrated Scenario Presets
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {PRESET_LIST.map((preset) => {
            const active = formData.scenario_id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyScenario(preset.id)}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between space-y-2.5 ${
                  active
                    ? 'bg-[#16181D] text-[#F6F4F0] border-[#16181D] shadow-md'
                    : 'bg-white/85 hover:bg-white border-[rgba(22,24,29,0.1)] text-[#16181D] shadow-xs'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className={active ? 'text-[#88A9F2]' : 'text-[#23479E] font-semibold'}>
                      {preset.code}
                    </span>
                  </div>
                  <div className="font-display text-sm font-semibold mt-1">{preset.title}</div>
                  <p className={`text-[11px] mt-0.5 ${active ? 'text-[#A1A5AE]' : 'text-[#5A5E67]'}`}>
                    {preset.desc}
                  </p>
                </div>
                <span
                  className={`inline-block self-start px-2.5 py-0.5 rounded-full font-mono text-[9px] font-semibold uppercase ${
                    active ? 'bg-white/15 text-[#F6F4F0]' : preset.tagCls
                  }`}
                >
                  {preset.tag}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Form & Obsidian 6-Step Execution Chamber */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rp-surface-elevated p-6 sm:p-7 space-y-6">
          <div className="border-b border-[rgba(22,24,29,0.08)] pb-3.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold text-[#23479E] uppercase tracking-[0.14em]">
              Telemetry Payload Parameters
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#F1EEE8] font-mono text-[10px] text-[#5A5E67]">
              {formData.scenario_id ? `Preset: ${formData.scenario_id}` : 'Custom Manual Parameters'}
            </span>
          </div>

          {simError && (
            <div className="p-3.5 rounded-xl bg-[#C63636]/10 border border-[#C63636]/25 text-[#C63636] font-mono text-xs font-semibold">
              {simError}
            </div>
          )}

          {/* Transaction */}
          <div className="space-y-3">
            <span className="font-mono text-[10px] font-semibold uppercase text-[#5A5E67] flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#23479E]" />
              Transaction Parameters
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <label htmlFor="sim-amount" className="block">
                <span className="font-mono text-[11px] text-[#5A5E67] block mb-1.5">Transaction Amount ($)</span>
                <input
                  id="sim-amount"
                  name="amount"
                  type="number"
                  min={0.01}
                  step="any"
                  value={formData.amount}
                  onChange={(e) => updateField('amount', parseFloat(e.target.value) || 0)}
                  className={`${inputClass} font-mono font-semibold`}
                />
              </label>
              <label htmlFor="sim-method" className="block">
                <span className="font-mono text-[11px] text-[#5A5E67] block mb-1.5">Payment Method</span>
                <select
                  id="sim-method"
                  name="payment_method"
                  value={formData.payment_method}
                  onChange={(e) => updateField('payment_method', e.target.value)}
                  className={`${inputClass} font-mono font-semibold cursor-pointer`}
                >
                  <option value="CREDIT_CARD">CREDIT_CARD</option>
                  <option value="DEBIT_CARD">DEBIT_CARD</option>
                  <option value="APPLE_PAY">APPLE_PAY</option>
                  <option value="PREPAID_CARD">PREPAID_CARD</option>
                  <option value="CORPORATE_WIRE">CORPORATE_WIRE</option>
                </select>
              </label>
              <label htmlFor="sim-merchant" className="block">
                <span className="font-mono text-[11px] text-[#5A5E67] block mb-1.5">Merchant Name</span>
                <input
                  id="sim-merchant"
                  name="merchant_name"
                  type="text"
                  value={formData.merchant_name}
                  onChange={(e) => updateField('merchant_name', e.target.value)}
                  className={inputClass}
                />
              </label>
              <label htmlFor="sim-currency" className="block">
                <span className="font-mono text-[11px] text-[#5A5E67] block mb-1.5">Currency Code</span>
                <input
                  id="sim-currency"
                  name="currency"
                  type="text"
                  value={formData.currency}
                  onChange={(e) => updateField('currency', e.target.value)}
                  className={`${inputClass} font-mono uppercase`}
                />
              </label>
            </div>
          </div>

          {/* Customer */}
          <div className="space-y-3 pt-4 border-t border-[rgba(22,24,29,0.08)]">
            <span className="font-mono text-[10px] font-semibold uppercase text-[#5A5E67] flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#23479E]" />
              Customer Profile
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <label htmlFor="sim-customer-id" className="block">
                <span className="font-mono text-[11px] text-[#5A5E67] block mb-1.5">Customer ID</span>
                <input
                  id="sim-customer-id"
                  name="customer_id"
                  type="text"
                  value={formData.customer_id}
                  onChange={(e) => updateField('customer_id', e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </label>
              <label htmlFor="sim-account-age" className="block">
                <span className="font-mono text-[11px] text-[#5A5E67] block mb-1.5">Account Age (Days)</span>
                <input
                  id="sim-account-age"
                  name="customer_account_age_days"
                  type="number"
                  min={0}
                  value={formData.customer_account_age_days}
                  onChange={(e) => updateField('customer_account_age_days', Math.max(0, parseInt(e.target.value, 10) || 0))}
                  className={`${inputClass} font-mono font-semibold`}
                />
              </label>
              <label htmlFor="sim-baseline" className="block">
                <span className="font-mono text-[11px] text-[#5A5E67] block mb-1.5">Baseline Avg ($)</span>
                <input
                  id="sim-baseline"
                  name="customer_baseline_avg_amount"
                  type="number"
                  min={0.01}
                  step="any"
                  value={formData.customer_baseline_avg_amount}
                  onChange={(e) => updateField('customer_baseline_avg_amount', parseFloat(e.target.value) || 0)}
                  className={`${inputClass} font-mono font-semibold`}
                />
              </label>
            </div>
          </div>

          {/* Device & Network */}
          <div className="space-y-3 pt-4 border-t border-[rgba(22,24,29,0.08)]">
            <span className="font-mono text-[10px] font-semibold uppercase text-[#5A5E67] flex items-center gap-1.5">
              <Server className="w-3.5 h-3.5 text-[#23479E]" />
              Device &amp; Network Vectors
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <label htmlFor="sim-device-id" className="block">
                <span className="font-mono text-[11px] text-[#5A5E67] block mb-1.5">Device ID</span>
                <input
                  id="sim-device-id"
                  name="device_id"
                  type="text"
                  value={formData.device_id}
                  onChange={(e) => updateField('device_id', e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </label>
              <label htmlFor="sim-ip" className="block">
                <span className="font-mono text-[11px] text-[#5A5E67] block mb-1.5">IP Address</span>
                <input
                  id="sim-ip"
                  name="ip_address"
                  type="text"
                  value={formData.ip_address}
                  onChange={(e) => updateField('ip_address', e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </label>
              <div className="sm:col-span-2">
                <span className="font-mono text-[11px] text-[#5A5E67] block mb-1.5">City / Country</span>
                <div className="flex gap-2.5">
                  <input
                    id="sim-city"
                    name="location_city"
                    type="text"
                    aria-label="City"
                    placeholder="City"
                    value={formData.location_city}
                    onChange={(e) => updateField('location_city', e.target.value)}
                    className={`w-2/3 ${inputClass}`}
                  />
                  <input
                    id="sim-country"
                    name="location_country"
                    type="text"
                    aria-label="Country code"
                    placeholder="US"
                    value={formData.location_country}
                    onChange={(e) => updateField('location_country', e.target.value)}
                    className={`w-1/3 ${inputClass} font-mono uppercase`}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Behavior */}
          <div className="space-y-3 pt-4 border-t border-[rgba(22,24,29,0.08)]">
            <span className="font-mono text-[10px] font-semibold uppercase text-[#5A5E67] flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-[#23479E]" />
              Behavioral Risk
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <label htmlFor="sim-velocity" className="block">
                <span className="font-mono text-[11px] text-[#5A5E67] block mb-1.5">24h Velocity</span>
                <input
                  id="sim-velocity"
                  name="velocity_last_24h"
                  type="number"
                  min={0}
                  value={formData.velocity_last_24h}
                  onChange={(e) => updateField('velocity_last_24h', Math.max(0, parseInt(e.target.value, 10) || 0))}
                  className={`${inputClass} font-mono font-semibold`}
                />
              </label>
              <label htmlFor="sim-failed-attempts" className="block">
                <span className="font-mono text-[11px] text-[#5A5E67] block mb-1.5">24h Failed Attempts</span>
                <input
                  id="sim-failed-attempts"
                  name="failed_attempts_24h"
                  type="number"
                  min={0}
                  value={formData.failed_attempts_24h}
                  onChange={(e) => updateField('failed_attempts_24h', Math.max(0, parseInt(e.target.value, 10) || 0))}
                  className={`${inputClass} font-mono font-semibold`}
                />
              </label>
            </div>
          </div>

          <div className="pt-2">
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => void handleRunSimulation()}
              disabled={analyzing}
              className="rp-pill-primary w-full py-3.5 text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-45"
            >
              {analyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Executing Pipeline…</span>
                </>
              ) : (
                <>
                  <PlayCircle className="w-4 h-4" />
                  <span>Run Risk Analysis</span>
                </>
              )}
            </motion.button>
          </div>
        </div>

        {/* Obsidian 6-Step Execution Chamber */}
        <div className="rp-surface-obsidian p-6 space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="border-b border-white/10 pb-3.5 flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold text-[#E8A964] uppercase tracking-[0.16em]">
                Pipeline Execution
              </span>
              {analyzing && <span className="w-2 h-2 rounded-full bg-[#E8A964] animate-ping" />}
            </div>

            <div className="space-y-2.5 font-mono text-xs">
              {[
                { idx: 1, label: 'Telemetry Vector Ingestion' },
                { idx: 2, label: 'Risk Signals Evaluated' },
                { idx: 3, label: 'Rule Engine Executed' },
                { idx: 4, label: 'ML Classifier Inference' },
                { idx: 5, label: 'AI Investigator Synthesis' },
              ].map((s) => (
                <div
                  key={s.idx}
                  className={`p-3 rounded-xl border flex items-center gap-3 transition-colors ${
                    step >= s.idx
                      ? 'bg-white/10 border-[#E8A964]/60 text-[#F6F4F0]'
                      : 'bg-white/4 border-white/10 text-[#868A93]'
                  }`}
                >
                  <span className="font-semibold text-[10px] text-[#E8A964]">0{s.idx}</span>
                  <span className="text-[11px]">{s.label}</span>
                </div>
              ))}

              <div
                className={`p-3 rounded-xl border flex items-center gap-3 transition-colors ${
                  step >= 6
                    ? 'bg-[#157A57]/25 border-[#4F8F72] text-[#F6F4F0]'
                    : 'bg-white/4 border-white/10 text-[#868A93]'
                }`}
              >
                <span className="font-semibold text-[10px] text-[#5BC49B]">06</span>
                <span className="text-[11px]">Final Decision Committed</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-[11px] text-[#C8CBD2]">
            <span className="font-mono text-[10px] text-[#E8A964] font-semibold uppercase block mb-1">
              Composite Scoring
            </span>
            75% Signal Engine + 25% Synthetic ML + Rule Escalation Boost &amp; Policy Floors.
          </div>
        </div>
      </div>

      {/* Animated Result Verdict Card */}
      {result && result.transaction && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="rp-surface-elevated p-6 sm:p-7 border-2 border-[#16181D] space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[rgba(22,24,29,0.09)] pb-4">
            <div>
              <span className="font-mono text-xs text-[#23479E] font-semibold">{result.transaction.transaction_id}</span>
              <h2 className="font-display text-3xl font-semibold text-[#16181D] mt-0.5">
                Simulation Verdict &amp; Rationale
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <DecisionBadge decision={result.decision} />
              <button
                type="button"
                onClick={() => navigate(`/investigation/${result.transaction.transaction_id}`)}
                className="rp-pill-primary px-5 py-2.5 text-xs font-semibold cursor-pointer"
              >
                <span>Deep Dive Dossier</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-[#F6F4F0] border border-[rgba(22,24,29,0.08)] space-y-1.5">
              <span className="font-mono text-[10px] text-[#868A93] font-semibold uppercase block">
                Composite Risk Score
              </span>
              <span className="font-display text-4xl font-semibold text-[#16181D] block">
                {result.risk_score}/100
              </span>
              <div>
                <RiskLevelBadge level={result.risk_level} />
              </div>
              {result.score_breakdown && (
                <span className="font-mono text-[10px] text-[#5A5E67] block pt-1">
                  Signals: {result.score_breakdown.weighted_signal_contribution} + ML:{' '}
                  {result.score_breakdown.weighted_ml_contribution} + Rules: +{result.score_breakdown.rule_boost}
                  {result.score_breakdown.policy_floor_applied
                    ? ` · Floor: ${result.score_breakdown.policy_floor_applied}`
                    : ''}
                </span>
              )}
            </div>

            <div className="p-4 rounded-2xl bg-[#F6F4F0] border border-[rgba(22,24,29,0.08)] space-y-1.5">
              <span className="font-mono text-[10px] text-[#868A93] font-semibold uppercase block">
                ML Fraud Probability
              </span>
              <span className="font-display text-4xl font-semibold text-[#23479E] block">
                {result.ml_anomaly_score}%
              </span>
              <span className="text-xs text-[#5A5E67] block pt-1">
                Synthetic-trained RandomForest (25% weight)
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[#F6F4F0] border border-[rgba(22,24,29,0.08)] space-y-1.5">
              <span className="font-mono text-[10px] text-[#868A93] font-semibold uppercase block">
                System Confidence
              </span>
              <span className="font-display text-4xl font-semibold text-[#157A57] block">
                {result.confidence}%
              </span>
              <span className="text-xs text-[#5A5E67] block pt-1">
                Fallback mode: {result.investigation?.is_fallback ? 'Yes' : 'No'}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#F1EEE8] border-l-4 border-[#16181D] space-y-1.5">
            <span className="font-mono text-[10px] text-[#23479E] font-semibold uppercase block">
              AI Investigation Rationale
            </span>
            <p className="text-sm text-[#16181D] leading-relaxed font-medium">
              "{result.investigation?.summary || 'Analysis completed.'}"
            </p>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};
