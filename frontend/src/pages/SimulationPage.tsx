import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  PlayCircle, RefreshCw, ArrowRight, Zap, User, Server, Activity
} from 'lucide-react';
import gsap from 'gsap';
import type { DetailedInvestigationResponse, SimulationRequest } from '../types';
import { RiskLevelBadge, DecisionBadge } from '../components/common/RiskBadge';
import { getApiUrl } from '../config/api';

export const SimulationPage: React.FC = () => {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // Form parameters state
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

  useEffect(() => {
    if (containerRef.current) {
      gsap.fromTo(
        containerRef.current.querySelectorAll('.gsap-fade-up'),
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.35, stagger: 0.04, ease: 'power2.out' }
      );
    }
  }, []);

  useEffect(() => {
    if (result && resultRef.current) {
      gsap.fromTo(
        resultRef.current,
        { opacity: 0, scale: 0.98, y: 16 },
        { opacity: 1, scale: 1, y: 0, duration: 0.35, ease: 'power2.out' }
      );
    }
  }, [result]);

  const applyScenario = (scenarioId: string) => {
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
          device_id: 'DEV-NEW-8832',
          ip_address: '185.220.101.4',
          location_city: 'Bucharest',
          location_country: 'RO',
          velocity_last_24h: 2,
          failed_attempts_24h: 0,
          customer_account_age_days: 30,
          customer_baseline_avg_amount: 145.0,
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
          device_id: 'DEV-VIP-WORKSTATION',
          ip_address: '64.233.160.1',
          location_city: 'New York',
          location_country: 'US',
          velocity_last_24h: 1,
          failed_attempts_24h: 0,
          customer_account_age_days: 400,
          customer_baseline_avg_amount: 7800.0,
        });
        break;
      default:
        break;
    }
  };

  const handleRunSimulation = async () => {
    setAnalyzing(true);
    setResult(null);
    setStep(1);

    // Fast stepper animation sequence
    setTimeout(() => setStep(2), 200);
    setTimeout(() => setStep(3), 400);
    setTimeout(() => setStep(4), 600);
    setTimeout(() => setStep(5), 800);

    try {
      const response = await fetch(getApiUrl('/api/simulate'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await response.json();
      setTimeout(() => {
        setResult(data);
        setStep(6);
        setAnalyzing(false);
      }, 1000);
    } catch (err) {
      console.error('Simulation execution failed:', err);
      setAnalyzing(false);
    }
  };

  return (
    <div ref={containerRef} className="space-y-8 pb-12 font-mono">
      {/* Header — Laboratory Style */}
      <div className="gsap-fade-up border-b border-[#2E2E2E] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#8B3A2A] block">
            SIMULATION // TRANSACTION
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#F0ECE1] font-sans mt-0.5">
            RISK ENGINE SIMULATOR LABORATORY
          </h1>
          <p className="text-xs text-[#8A857C] font-sans mt-1">
            Feed custom payment telemetry vectors into the real-time risk engine.
          </p>
        </div>
      </div>

      {/* Pre-Defined Buildathon Pitch Scenarios */}
      <div className="gsap-fade-up space-y-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#706B63] block">
          PRE-DEFINED PITCH SCENARIOS
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <button
            onClick={() => applyScenario('SCENARIO_NORMAL')}
            className="p-3 bg-[#202020] hover:bg-[#2A2A2A] border border-[#2E2E2E] hover:border-[#4E8752] text-left transition-colors cursor-pointer group"
          >
            <div className="text-xs font-bold text-[#F0ECE1] group-hover:text-[#4E8752]">01  Normal Payment</div>
            <p className="text-[10px] text-[#706B63] mt-0.5 font-sans">$65 Coffee, known device, US</p>
            <span className="inline-block mt-2 px-1.5 py-0.2 text-[9px] font-bold bg-[#4E8752]/10 text-[#4E8752] border border-[#4E8752]/30">
              LOW / APPROVE
            </span>
          </button>

          <button
            onClick={() => applyScenario('SCENARIO_SUSPICIOUS_HIGH_VAL')}
            className="p-3 bg-[#202020] hover:bg-[#2A2A2A] border border-[#2E2E2E] hover:border-[#C28E38] text-left transition-colors cursor-pointer group"
          >
            <div className="text-xs font-bold text-[#F0ECE1] group-hover:text-[#C28E38]">02  Suspicious High Val</div>
            <p className="text-[10px] text-[#706B63] mt-0.5 font-sans">$4,850 watch, new device, RO</p>
            <span className="inline-block mt-2 px-1.5 py-0.2 text-[9px] font-bold bg-[#C28E38]/10 text-[#C28E38] border border-[#C28E38]/30">
              HIGH / REVIEW
            </span>
          </button>

          <button
            onClick={() => applyScenario('SCENARIO_RAPID_VELOCITY')}
            className="p-3 bg-[#202020] hover:bg-[#2A2A2A] border border-[#2E2E2E] hover:border-[#A84332] text-left transition-colors cursor-pointer group"
          >
            <div className="text-xs font-bold text-[#F0ECE1] group-hover:text-[#A84332]">03  Rapid Velocity</div>
            <p className="text-[10px] text-[#706B63] mt-0.5 font-sans">9 txns/24h, proxy IP</p>
            <span className="inline-block mt-2 px-1.5 py-0.2 text-[9px] font-bold bg-[#A84332]/10 text-[#A84332] border border-[#A84332]/30">
              CRITICAL / BLOCK
            </span>
          </button>

          <button
            onClick={() => applyScenario('SCENARIO_FAILED_ATTEMPTS')}
            className="p-3 bg-[#202020] hover:bg-[#2A2A2A] border border-[#2E2E2E] hover:border-[#C28E38] text-left transition-colors cursor-pointer group"
          >
            <div className="text-xs font-bold text-[#F0ECE1] group-hover:text-[#C28E38]">04  Failed Attempts</div>
            <p className="text-[10px] text-[#706B63] mt-0.5 font-sans">3 failed auths before payment</p>
            <span className="inline-block mt-2 px-1.5 py-0.2 text-[9px] font-bold bg-[#C28E38]/10 text-[#C28E38] border border-[#C28E38]/30">
              MEDIUM / REVIEW
            </span>
          </button>

          <button
            onClick={() => applyScenario('SCENARIO_LEGITIMATE_HIGH_VAL')}
            className="p-3 bg-[#202020] hover:bg-[#2A2A2A] border border-[#2E2E2E] hover:border-[#8B3A2A] text-left transition-colors cursor-pointer group"
          >
            <div className="text-xs font-bold text-[#F0ECE1] group-hover:text-[#8B3A2A]">05  VIP High Value</div>
            <p className="text-[10px] text-[#706B63] mt-0.5 font-sans">$8,500 SaaS wire, VIP baseline</p>
            <span className="inline-block mt-2 px-1.5 py-0.2 text-[9px] font-bold bg-[#8B3A2A]/10 text-[#8B3A2A] border border-[#8B3A2A]/30">
              VIP / APPROVE
            </span>
          </button>
        </div>
      </div>

      {/* Main Form & 6-Step Pipeline Execution Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Telemetry Form */}
        <div className="gsap-fade-up lg:col-span-2 bg-[#202020] p-5 border border-[#2E2E2E] space-y-5">
          <div className="border-b border-[#2A2A2A] pb-3 flex items-center justify-between">
            <span className="text-[10px] font-bold text-[#8B3A2A] uppercase">[ TELEMETRY // INPUT ]</span>
            <span className="text-[10px] text-[#706B63]">PAYLOAD PARAMETERS</span>
          </div>

          {/* Group 1: Transaction */}
          <div className="space-y-3">
            <span className="text-[10px] font-bold uppercase text-[#8A857C] flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#8B3A2A]" />
              TRANSACTION PARAMETERS
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="text-[#706B63] block mb-1">Transaction Amount ($)</label>
                <input
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
                  className="w-full bg-[#141414] border border-[#2E2E2E] p-2 text-[#F0ECE1] font-bold focus:outline-none focus:border-[#8B3A2A]"
                />
              </div>
              <div>
                <label className="text-[#706B63] block mb-1">Payment Method</label>
                <select
                  value={formData.payment_method}
                  onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                  className="w-full bg-[#141414] border border-[#2E2E2E] p-2 text-[#C8C4BC] font-semibold focus:outline-none focus:border-[#8B3A2A] cursor-pointer"
                >
                  <option value="CREDIT_CARD">CREDIT_CARD</option>
                  <option value="DEBIT_CARD">DEBIT_CARD</option>
                  <option value="APPLE_PAY">APPLE_PAY</option>
                  <option value="PREPAID_CARD">PREPAID_CARD</option>
                  <option value="CORPORATE_WIRE">CORPORATE_WIRE</option>
                </select>
              </div>
              <div>
                <label className="text-[#706B63] block mb-1">Merchant Name</label>
                <input
                  type="text"
                  value={formData.merchant_name}
                  onChange={(e) => setFormData({ ...formData, merchant_name: e.target.value })}
                  className="w-full bg-[#141414] border border-[#2E2E2E] p-2 text-[#C8C4BC] focus:outline-none focus:border-[#8B3A2A] font-sans"
                />
              </div>
              <div>
                <label className="text-[#706B63] block mb-1">Currency Code</label>
                <input
                  type="text"
                  value={formData.currency}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                  className="w-full bg-[#141414] border border-[#2E2E2E] p-2 text-[#C8C4BC] focus:outline-none focus:border-[#8B3A2A] uppercase"
                />
              </div>
            </div>
          </div>

          {/* Group 2: Customer */}
          <div className="space-y-3 pt-2 border-t border-[#2A2A2A]">
            <span className="text-[10px] font-bold uppercase text-[#8A857C] flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#8B3A2A]" />
              CUSTOMER PROFILE
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="text-[#706B63] block mb-1">Customer ID</label>
                <input
                  type="text"
                  value={formData.customer_id}
                  onChange={(e) => setFormData({ ...formData, customer_id: e.target.value })}
                  className="w-full bg-[#141414] border border-[#2E2E2E] p-2 text-[#C8C4BC] focus:outline-none focus:border-[#8B3A2A]"
                />
              </div>
              <div>
                <label className="text-[#706B63] block mb-1">Account Age (Days)</label>
                <input
                  type="number"
                  value={formData.customer_account_age_days}
                  onChange={(e) => setFormData({ ...formData, customer_account_age_days: parseInt(e.target.value, 10) || 0 })}
                  className="w-full bg-[#141414] border border-[#2E2E2E] p-2 text-[#F0ECE1] font-bold focus:outline-none focus:border-[#8B3A2A]"
                />
              </div>
              <div>
                <label className="text-[#706B63] block mb-1">Baseline Avg ($)</label>
                <input
                  type="number"
                  value={formData.customer_baseline_avg_amount}
                  onChange={(e) => setFormData({ ...formData, customer_baseline_avg_amount: parseFloat(e.target.value) || 0 })}
                  className="w-full bg-[#141414] border border-[#2E2E2E] p-2 text-[#F0ECE1] font-bold focus:outline-none focus:border-[#8B3A2A]"
                />
              </div>
            </div>
          </div>

          {/* Group 3: Device & Network */}
          <div className="space-y-3 pt-2 border-t border-[#2A2A2A]">
            <span className="text-[10px] font-bold uppercase text-[#8A857C] flex items-center gap-1.5">
              <Server className="w-3.5 h-3.5 text-[#8B3A2A]" />
              DEVICE & NETWORK VECTORS
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="text-[#706B63] block mb-1">Device ID</label>
                <input
                  type="text"
                  value={formData.device_id}
                  onChange={(e) => setFormData({ ...formData, device_id: e.target.value })}
                  className="w-full bg-[#141414] border border-[#2E2E2E] p-2 text-[#C8C4BC] focus:outline-none focus:border-[#8B3A2A]"
                />
              </div>
              <div>
                <label className="text-[#706B63] block mb-1">IP Address</label>
                <input
                  type="text"
                  value={formData.ip_address}
                  onChange={(e) => setFormData({ ...formData, ip_address: e.target.value })}
                  className="w-full bg-[#141414] border border-[#2E2E2E] p-2 text-[#C8C4BC] focus:outline-none focus:border-[#8B3A2A]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[#706B63] block mb-1">City / Country</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="City"
                    value={formData.location_city}
                    onChange={(e) => setFormData({ ...formData, location_city: e.target.value })}
                    className="w-2/3 bg-[#141414] border border-[#2E2E2E] p-2 text-[#C8C4BC] focus:outline-none focus:border-[#8B3A2A] font-sans"
                  />
                  <input
                    type="text"
                    placeholder="US"
                    value={formData.location_country}
                    onChange={(e) => setFormData({ ...formData, location_country: e.target.value })}
                    className="w-1/3 bg-[#141414] border border-[#2E2E2E] p-2 text-[#C8C4BC] uppercase focus:outline-none focus:border-[#8B3A2A]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Group 4: Behavior */}
          <div className="space-y-3 pt-2 border-t border-[#2A2A2A]">
            <span className="text-[10px] font-bold uppercase text-[#8A857C] flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-[#8B3A2A]" />
              BEHAVIORAL RISK
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="text-[#706B63] block mb-1">24h Velocity</label>
                <input
                  type="number"
                  value={formData.velocity_last_24h}
                  onChange={(e) => setFormData({ ...formData, velocity_last_24h: parseInt(e.target.value, 10) || 1 })}
                  className="w-full bg-[#141414] border border-[#2E2E2E] p-2 text-[#F0ECE1] font-bold focus:outline-none focus:border-[#8B3A2A]"
                />
              </div>
              <div>
                <label className="text-[#706B63] block mb-1">24h Failed Attempts</label>
                <input
                  type="number"
                  value={formData.failed_attempts_24h}
                  onChange={(e) => setFormData({ ...formData, failed_attempts_24h: parseInt(e.target.value, 10) || 0 })}
                  className="w-full bg-[#141414] border border-[#2E2E2E] p-2 text-[#F0ECE1] font-bold focus:outline-none focus:border-[#8B3A2A]"
                />
              </div>
            </div>
          </div>

          <div className="pt-2">
            <button
              onClick={handleRunSimulation}
              disabled={analyzing}
              className="w-full py-3 bg-[#8B3A2A] hover:bg-[#A34533] text-white font-bold text-xs uppercase tracking-widest border border-[#A34533]/40 transition-colors cursor-pointer flex items-center justify-center space-x-2 disabled:opacity-40"
            >
              {analyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-white" />
                  <span>EXECUTING PIPELINE...</span>
                </>
              ) : (
                <>
                  <PlayCircle className="w-4 h-4" />
                  <span>RUN RISK ANALYSIS</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 6-Step Technical Pipeline Stepper */}
        <div className="gsap-fade-up bg-[#202020] p-5 border border-[#2E2E2E] space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="border-b border-[#2A2A2A] pb-3 flex items-center justify-between">
              <span className="text-[10px] font-bold text-[#8B3A2A] uppercase">[ PIPELINE // EXECUTION ]</span>
              {analyzing && <span className="w-2 h-2 bg-[#8B3A2A] animate-ping" />}
            </div>

            <div className="space-y-2 text-xs">
              <div className={`p-2.5 border flex items-center space-x-2.5 transition-colors ${
                step >= 1 ? 'bg-[#242424] border-[#8B3A2A] text-[#F0ECE1]' : 'bg-[#141414] border-[#2E2E2E] text-[#706B63]'
              }`}>
                <span className="font-bold text-[10px] text-[#8B3A2A]">01</span>
                <span>TELEMETRY VECTOR INGESTION</span>
              </div>

              <div className={`p-2.5 border flex items-center space-x-2.5 transition-colors ${
                step >= 2 ? 'bg-[#242424] border-[#8B3A2A] text-[#F0ECE1]' : 'bg-[#141414] border-[#2E2E2E] text-[#706B63]'
              }`}>
                <span className="font-bold text-[10px] text-[#8B3A2A]">02</span>
                <span>RISK SIGNALS EVALUATED</span>
              </div>

              <div className={`p-2.5 border flex items-center space-x-2.5 transition-colors ${
                step >= 3 ? 'bg-[#242424] border-[#8B3A2A] text-[#F0ECE1]' : 'bg-[#141414] border-[#2E2E2E] text-[#706B63]'
              }`}>
                <span className="font-bold text-[10px] text-[#8B3A2A]">03</span>
                <span>RULE ENGINE EXECUTED</span>
              </div>

              <div className={`p-2.5 border flex items-center space-x-2.5 transition-colors ${
                step >= 4 ? 'bg-[#242424] border-[#8B3A2A] text-[#F0ECE1]' : 'bg-[#141414] border-[#2E2E2E] text-[#706B63]'
              }`}>
                <span className="font-bold text-[10px] text-[#8B3A2A]">04</span>
                <span>ML CLASSIFIER INFERENCE</span>
              </div>

              <div className={`p-2.5 border flex items-center space-x-2.5 transition-colors ${
                step >= 5 ? 'bg-[#242424] border-[#8B3A2A] text-[#F0ECE1]' : 'bg-[#141414] border-[#2E2E2E] text-[#706B63]'
              }`}>
                <span className="font-bold text-[10px] text-[#8B3A2A]">05</span>
                <span>AI INVESTIGATOR SYNTHESIS</span>
              </div>

              <div className={`p-2.5 border flex items-center space-x-2.5 transition-colors ${
                step >= 6 ? 'bg-[#4E8752]/20 border-[#4E8752] text-[#4E8752]' : 'bg-[#141414] border-[#2E2E2E] text-[#706B63]'
              }`}>
                <span className="font-bold text-[10px]">06</span>
                <span>FINAL DECISION COMMITTED</span>
              </div>
            </div>
          </div>

          <div className="p-3 bg-[#141414] border border-[#2E2E2E] text-[10px] text-[#706B63]">
            <span className="text-[#8B3A2A] font-bold block mb-1">REAL BACKEND TRUTH</span>
            Calculated programmatically using actual FastAPI backend ML pipeline.
          </div>
        </div>
      </div>

      {/* Dramatic Result Display Banner */}
      {result && (
        <div ref={resultRef} className="bg-[#202020] p-6 border-2 border-[#8B3A2A] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#2E2E2E] pb-4">
            <div>
              <span className="text-xs text-[#8B3A2A] font-bold">{result.transaction.transaction_id}</span>
              <h2 className="text-xl font-extrabold text-[#F0ECE1]">SIMULATION RESULT & AI RATIONALE</h2>
            </div>

            <div className="flex items-center space-x-3">
              <DecisionBadge decision={result.decision} />
              <button
                onClick={() => navigate(`/investigation/${result.transaction.transaction_id}`)}
                className="px-3.5 py-1.5 bg-[#8B3A2A] hover:bg-[#A34533] text-white text-xs font-bold uppercase transition-colors cursor-pointer flex items-center gap-1"
              >
                <span>DEEP DIVE DOSSIER</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-[#141414] border border-[#2E2E2E] space-y-1">
              <span className="text-[#706B63] font-bold uppercase text-[9px] block">RISK SCORE</span>
              <span className="text-3xl font-extrabold text-[#F0ECE1] block">{result.risk_score}/100</span>
              <div className="pt-1"><RiskLevelBadge level={result.risk_level} /></div>
            </div>

            <div className="p-4 bg-[#141414] border border-[#2E2E2E] space-y-1">
              <span className="text-[#706B63] font-bold uppercase text-[9px] block">ML FRAUD PROBABILITY</span>
              <span className="text-3xl font-extrabold text-[#8B3A2A] block">{result.ml_anomaly_score}%</span>
              <span className="text-[10px] text-[#706B63] block pt-1 font-sans">RandomForest classifier probability</span>
            </div>

            <div className="p-4 bg-[#141414] border border-[#2E2E2E] space-y-1">
              <span className="text-[#706B63] font-bold uppercase text-[9px] block">SYSTEM CONFIDENCE</span>
              <span className="text-3xl font-extrabold text-[#4E8752] block">{result.confidence}%</span>
              <span className="text-[10px] text-[#706B63] block pt-1 font-sans">Fallback mode: {result.investigation.is_fallback ? 'Yes' : 'No'}</span>
            </div>
          </div>

          {/* AI Investigation Summary Box */}
          <div className="p-4 bg-[#141414] border-l-2 border-[#8B3A2A] text-xs space-y-1.5">
            <span className="text-[#8B3A2A] font-bold text-[10px] uppercase block">[ AI INVESTIGATION RATIONALE ]</span>
            <p className="text-[#E2DEC5] leading-relaxed font-sans font-medium">"{result.investigation.summary}"</p>
          </div>
        </div>
      )}
    </div>
  );
};
