import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type ActionParam = {
  action_id: string;
  title: string;
  mock_api_endpoint?: string;
  mock_api_payload?: any;
  estimated_pkr_recovery: number;
};

export type Metric = {
  id: string;
  name: string;
  value: string;
  severity: 'CRITICAL' | 'HIGH' | 'NORMAL';
};

export type Insight = {
  id: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  anomaly_title: string;
  short_term_risk: string;
  financial_estimate_pkr: number;
  long_term_consequence: string;
  affected_stakeholders: string[];
};

export type PipelineTrace = {
  extract_time?: string;
  analyze_time?: string;
  plan_time?: string;
  ready_time?: string;
};

export type ResultsPayload = {
  extracted?: {
    metrics?: Metric[];
  };
  impact_analysis?: Insight[];
  actions?: ActionParam[];
  pipeline_trace?: PipelineTrace;
};

export type RootStackParamList = {
  Input: undefined;
  ResultsScreen: { results: ResultsPayload };
  SimulationScreen: { action: ActionParam };
};

export type InputScreenProps = NativeStackScreenProps<RootStackParamList, 'Input'>;
export type ResultsScreenProps = NativeStackScreenProps<RootStackParamList, 'ResultsScreen'>;
export type SimulationScreenProps = NativeStackScreenProps<RootStackParamList, 'SimulationScreen'>;
