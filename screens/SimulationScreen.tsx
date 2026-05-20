import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Share,
  ActivityIndicator,
} from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';

type ActionParam = {
  id?: string;
  action_id: string;
  title: string;
  mock_api_endpoint?: string;
  mock_api_payload?: any;
  estimated_pkr_recovery: number;
};

type RootStackParamList = {
  SimulationScreen: { action: ActionParam };
};

type SimulationRouteProp = RouteProp<RootStackParamList, 'SimulationScreen'>;

interface LogLine {
  timestamp: string;
  message: string;
  level: 'info' | 'success' | 'warning' | 'error';
}

interface StateField {
  label: string;
  value: string;
}

interface SimulationResponse {
  execution_log?: any[];
  before_state?: StateField[] | Record<string, any>;
  after_state?: StateField[] | Record<string, any>;
}

const normalizeLevel = (value: string): LogLine['level'] => {
  const status = String(value || '').toLowerCase();
  if (status === 'ok' || status === 'success') return 'success';
  if (status === 'warn' || status === 'warning') return 'warning';
  if (status === 'error' || status === 'failed') return 'error';
  return 'info';
};

const normalizeExecutionLog = (raw: any[]): LogLine[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry) => {
      if (!entry || typeof entry !== 'object') return null;
      const timestamp = String(entry.timestamp || new Date().toISOString());
      const message = String(entry.message || entry.detail || entry.step || 'Event');
      const level = normalizeLevel(entry.level || entry.status || 'info');
      return { timestamp, message, level };
    })
    .filter((entry): entry is LogLine => Boolean(entry));
};

const normalizeState = (raw: StateField[] | Record<string, any> | undefined): StateField[] => {
  if (Array.isArray(raw)) {
    return raw
      .filter((entry) => entry && typeof entry === 'object')
      .map((entry: any) => ({
        label: String(entry.label || ''),
        value: String(entry.value || ''),
      }));
  }

  if (raw && typeof raw === 'object') {
    return Object.entries(raw).map(([label, value]) => ({
      label,
      value: String(value),
    }));
  }

  return [];
};

export default function SimulationScreen() {
  const route = useRoute<SimulationRouteProp>();
  const { action } = route.params;

  const [simulationStarted, setSimulationStarted] = useState(false);
  const [simulationComplete, setSimulationComplete] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [allLogs, setAllLogs] = useState<LogLine[]>([]);
  const [visibleLogs, setVisibleLogs] = useState<LogLine[]>([]);
  
  const [beforeState, setBeforeState] = useState<StateField[]>([]);
  const [afterState, setAfterState] = useState<StateField[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [cursorVisible, setCursorVisible] = useState(true);

  // Blinking cursor effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (simulationStarted && !simulationComplete) {
      interval = setInterval(() => setCursorVisible(v => !v), 500);
    } else {
      setCursorVisible(false);
    }
    return () => clearInterval(interval);
  }, [simulationStarted, simulationComplete]);

  const runSimulation = async () => {
    setSimulationStarted(true);
    setSimulationComplete(false);
    setVisibleLogs([]);
    setErrorMessage(null);
    setLoading(true);

    try {
      const response = await fetch('http://localhost:8000/execute', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action_id: action.action_id || action.id,
          actions: [action],
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to run simulation. Please try again.');
      }

      const data: SimulationResponse = await response.json();
      const normalizedLogs = normalizeExecutionLog(data.execution_log || []);
      setAllLogs(normalizedLogs);
      setBeforeState(normalizeState(data.before_state));
      setAfterState(normalizeState(data.after_state));

      if (normalizedLogs.length === 0) {
        setSimulationComplete(true);
      }
      
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unknown error occurred.');
    } finally {
      setLoading(false);
    }
  };

  // Animate logs
  useEffect(() => {
    if (allLogs.length > 0 && simulationStarted && !loading) {
      let index = 0;
      const interval = setInterval(() => {
        const nextLog = allLogs[index];
        if (nextLog) {
          setVisibleLogs(prev => [...prev, nextLog]);
        }
        index++;
        if (index >= allLogs.length) {
          clearInterval(interval);
          setSimulationComplete(true);
        }
      }, 400);

      return () => clearInterval(interval);
    }
  }, [allLogs, simulationStarted, loading]);

  const handleExport = async () => {
    try {
      const reportMessage = `
Simulation Report: ${action.title}
Endpoint: ${action.mock_api_endpoint || 'N/A'}
Estimated Recovery: PKR ${action.estimated_pkr_recovery}

--- Execution Log ---
${allLogs.map(l => `[${l.timestamp}] ${l.level.toUpperCase()}: ${l.message}`).join('\n')}

--- System State Change ---
BEFORE:
${beforeState.map(s => `${s.label}: ${s.value}`).join('\n')}

AFTER:
${afterState.map(s => `${s.label}: ${s.value}`).join('\n')}

Result: Simulation Complete. PKR ${action.estimated_pkr_recovery} risk mitigated.
      `.trim();

      await Share.share({
        message: reportMessage,
        title: 'Simulation Report',
      });
    } catch (error) {
      console.error('Error sharing report:', error);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getLogColor = (level: string) => {
    switch (level) {
      case 'success': return '#00FF88';
      case 'warning': return '#FFB800';
      case 'error': return '#FF4444';
      default: return '#A0A0B0'; // info
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        {/* SECTION 1 - Action header card */}
        <View style={styles.card}>
          <Text style={styles.actionTitle}>{action.title}</Text>
          <View style={styles.endpointBadge}>
            <Text style={styles.endpointText}>{action.mock_api_endpoint || 'POST /simulate'}</Text>
          </View>

          {!simulationStarted ? (
            <TouchableOpacity style={styles.primaryButton} onPress={runSimulation}>
              <Text style={styles.primaryButtonText}>Run Simulation</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={[styles.primaryButton, styles.disabledButton]} disabled>
              <Text style={styles.primaryButtonText}>
                {simulationComplete ? 'Simulation Completed' : 'Simulation Running...'}
              </Text>
            </TouchableOpacity>
          )}

          {errorMessage && (
            <Text style={styles.errorText}>{errorMessage}</Text>
          )}
        </View>

        {/* SECTION 2 - Execution Log */}
        {simulationStarted && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Execution Log</Text>
            <View style={styles.terminalCard}>
              {loading && <ActivityIndicator color="#00FF88" style={{ padding: 16 }} />}
              {!loading && visibleLogs.map((log, index) => (
                <Text key={index} style={styles.logLine}>
                  <Text style={styles.logTimestamp}>[{log.timestamp}] </Text>
                  <Text style={{ color: getLogColor(log.level) }}>{log.message}</Text>
                </Text>
              ))}
              {!simulationComplete && !loading && (
                <Text style={[styles.cursor, { opacity: cursorVisible ? 1 : 0 }]}>█</Text>
              )}
            </View>
          </View>
        )}

        {/* SECTION 3 - Outcome Panel */}
        {simulationComplete && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>System State Change</Text>
            
            <View style={styles.stateCardsContainer}>
              <View style={[styles.stateCard, styles.beforeCard]}>
                <Text style={styles.stateCardTitle}>Before</Text>
                {beforeState.map((field, idx) => (
                  <View key={`b-${idx}`} style={styles.stateRow}>
                    <Text style={styles.stateLabel}>{field.label}</Text>
                    <Text style={styles.stateValue}>{field.value}</Text>
                  </View>
                ))}
              </View>

              <View style={[styles.stateCard, styles.afterCard]}>
                <Text style={[styles.stateCardTitle, styles.afterTitle]}>After</Text>
                {afterState.map((field, idx) => (
                  <View key={`a-${idx}`} style={styles.stateRow}>
                    <Text style={styles.stateLabel}>{field.label}</Text>
                    <Text style={[styles.stateValue, styles.afterValue]}>{field.value}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.statContainer}>
              <Text style={styles.statText}>
                {formatCurrency(action.estimated_pkr_recovery)} risk mitigated
              </Text>
            </View>

            {/* SECTION 4 - Share/Export Button */}
            <TouchableOpacity style={styles.exportButton} onPress={handleExport}>
              <Text style={styles.exportButtonText}>Export Report</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  actionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111111',
    marginBottom: 12,
  },
  endpointBadge: {
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 20,
  },
  endpointText: {
    fontFamily: 'monospace',
    color: '#555555',
    fontSize: 12,
  },
  primaryButton: {
    backgroundColor: '#1D9E75',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    width: '100%',
  },
  disabledButton: {
    backgroundColor: '#A5D6C5',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  errorText: {
    color: '#D32F2F',
    marginTop: 12,
    textAlign: 'center',
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111111',
    marginBottom: 12,
  },
  terminalCard: {
    backgroundColor: '#1A1A2E',
    borderRadius: 12,
    padding: 16,
    minHeight: 150,
  },
  logLine: {
    fontFamily: 'monospace',
    fontSize: 13,
    marginBottom: 6,
    lineHeight: 18,
  },
  logTimestamp: {
    color: '#8A8A9E',
  },
  cursor: {
    color: '#00FF88',
    fontFamily: 'monospace',
    fontSize: 14,
    marginTop: 4,
  },
  stateCardsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 20,
  },
  stateCard: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
  },
  beforeCard: {
    backgroundColor: '#F5F5F5',
    borderColor: '#E0E0E0',
  },
  afterCard: {
    backgroundColor: '#E8F5F1',
    borderColor: '#BBE6D6',
  },
  stateCardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#555555',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  afterTitle: {
    color: '#1D9E75',
  },
  stateRow: {
    flexDirection: 'column',
    marginBottom: 10,
  },
  stateLabel: {
    fontSize: 11,
    color: '#777777',
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  stateValue: {
    fontSize: 13,
    color: '#333333',
    fontWeight: '500',
  },
  afterValue: {
    fontWeight: 'bold',
    color: '#0F7353',
  },
  statContainer: {
    alignItems: 'center',
    paddingVertical: 20,
    marginBottom: 16,
  },
  statText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1D9E75',
  },
  exportButton: {
    borderWidth: 1,
    borderColor: '#1D9E75',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  exportButtonText: {
    color: '#1D9E75',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
