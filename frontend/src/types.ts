export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type Decision = 'APPROVE' | 'REVIEW' | 'BLOCK';

export interface RiskSignal {
  signal_name: string;
  category: string;
  severity: RiskLevel;
  contribution_score: number;
  description: string;
}

export interface RuleExecution {
  rule_code: string;
  rule_name: string;
  category: string;
  severity: RiskLevel;
  triggered: boolean;
  description: string;
}

export interface Investigation {
  summary: string;
  risk_level: RiskLevel;
  recommended_action: Decision;
  confidence: number;
  evidence: string[];
  recommended_next_step: string;
  limitations: string[];
  is_fallback: boolean;
}

export interface Transaction {
  id: number;
  transaction_id: string;
  timestamp: string;
  amount: number;
  currency: string;
  customer_id: string;
  merchant_name: string;
  payment_method: string;
  device_id: string;
  ip_address: string;
  location_city: string;
  location_country: string;
  velocity_last_24h: number;
  failed_attempts_24h: number;
  risk_score: number;
  risk_level: RiskLevel;
  decision: Decision;
  confidence: number;
  is_simulated: boolean;
}

export interface ScoreBreakdown {
  signal_score: number;
  signal_weight: number;
  weighted_signal_contribution: number;
  ml_score: number;
  ml_weight: number;
  weighted_ml_contribution: number;
  triggered_rule_count: number;
  rule_boost: number;
  policy_floor_applied?: string | null;
  final_score: number;
  is_legacy_scoring?: boolean;
  scoring_note?: string | null;
}

export interface DetailedInvestigationResponse {
  transaction: Transaction;
  risk_score: number;
  risk_level: RiskLevel;
  decision: Decision;
  confidence: number;
  ml_anomaly_score: number;
  ml_feature_importances: Record<string, number>;
  score_breakdown?: ScoreBreakdown | null;
  signals: RiskSignal[];
  rules: RuleExecution[];
  investigation: Investigation;
}

export interface ReviewQueueItem {
  id: number;
  transaction_id: string;
  status: 'PENDING' | 'APPROVED' | 'BLOCKED' | 'VERIFICATION_REQUESTED';
  reviewer_decision?: string;
  reviewer_notes?: string;
  assigned_to: string;
  created_at: string;
  reviewed_at?: string;
  transaction: Transaction;
}

export interface AuditLog {
  id: number;
  transaction_id: string;
  timestamp: string;
  event_type: string;
  actor: string;
  risk_score: number;
  triggered_rules_summary?: string;
  ml_score?: number;
  ai_decision?: string;
  ai_confidence?: number;
  final_decision: Decision;
  notes?: string;
  system_version: string;
}

export interface DashboardStats {
  total_transactions: number;
  approved_count: number;
  review_count: number;
  blocked_count: number;
  fraud_rate: number;
  total_volume: number;
  settled_volume?: number;
  blocked_volume?: number;
  amount_at_risk: number;
  avg_risk_score: number;
  risk_trend: Array<{ date: string; avg_score: number; transactions: number }>;
  volume_trend: Array<{ date: string; total_volume: number; blocked_volume: number }>;
  risk_distribution: Array<{ name: string; level?: RiskLevel; value: number; color: string }>;
  recent_suspicious: Transaction[];
  ai_alerts: Array<{ id: string; type: string; title: string; description: string; timestamp: string }>;
}

export interface SimulationRequest {
  scenario_id?: string;
  amount: number;
  currency: string;
  customer_id: string;
  merchant_name: string;
  payment_method: string;
  device_id: string;
  ip_address: string;
  location_city: string;
  location_country: string;
  velocity_last_24h: number;
  failed_attempts_24h: number;
  customer_account_age_days: number;
  customer_baseline_avg_amount: number;
}

// Track 02 Model Evaluation Schema
export interface ModelEvaluationData {
  model_version: string;
  dataset_name: string;
  is_synthetic_benchmark?: boolean;
  split_policy: string;
  held_out_metrics: {
    threshold: number;
    precision: number;
    recall: number;
    f1_score: number;
    accuracy: number;
    false_positive_rate: number;
    false_negative_rate: number;
    confusion_matrix: {
      tp: number;
      fp: number;
      tn: number;
      fn: number;
    };
    sample_counts: {
      total: number;
      fraud_count: number;
      legitimate_count: number;
    };
    business_costs: {
      avg_legitimate_amount: number;
      avg_fraud_amount: number;
      estimated_fp_cost: number;
      estimated_fn_loss: number;
      prevented_fraud_capital: number;
      net_saved_capital: number;
    };
  };
  threshold_curve: Array<{
    threshold: number;
    precision: number;
    recall: number;
    f1_score: number;
    accuracy?: number;
    false_positive_rate?: number;
    false_negative_rate?: number;
    true_positives?: number;
    false_positives: number;
    true_negatives?: number;
    false_negatives: number;
    estimated_fp_cost: number;
    estimated_fn_loss: number;
    prevented_fraud_capital?: number;
    net_saved_capital?: number;
  }>;
  model_limitations: string[];
}
