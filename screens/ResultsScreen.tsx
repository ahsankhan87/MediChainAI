import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

type RootStackParamList = {
  Input: undefined;
  ResultsScreen: { results: ResultsPayload };
  SimulationScreen: { action: Action };
};

type ResultsScreenRouteProp = RouteProp<RootStackParamList, 'ResultsScreen'>;
type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'ResultsScreen'>;

interface PipelineTrace {
  extract_time?: string;
  analyze_time?: string;
  plan_time?: string;
  ready_time?: string;
}

interface Metric {
  id: string;
  name: string;
  value: string;
  severity: 'CRITICAL' | 'HIGH' | 'NORMAL';
}

interface Insight {
  id: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  anomaly_title: string;
  short_term_risk: string;
  financial_estimate_pkr: number;
  long_term_consequence: string;
  affected_stakeholders: string[];
}

interface Action {
  id: string;
  title: string;
  effort: string;
  estimated_pkr_recovery: number;
}

export interface ResultsPayload {
  extracted?: {
    metrics?: Metric[];
  };
  impact_analysis?: Insight[];
  actions?: Action[];
  pipeline_trace?: PipelineTrace;
}

// Helper to format currency
const formatPKR = (amount: number) => {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    maximumFractionDigits: 0,
  }).format(amount);
};

// Colors
const COLORS = {
  primary: '#1D9E75',
  critical: '#D32F2F',
  high: '#FF8F00',
  medium: '#FBC02D',
  normal: '#1D9E75',
  border: '#E0E0E0',
  background: '#FAFAFA',
  white: '#FFFFFF',
  textMain: '#111111',
  textMuted: '#666666',
};

const getSeverityColor = (severity: string) => {
  switch (severity?.toUpperCase()) {
    case 'CRITICAL': return COLORS.critical;
    case 'HIGH': return COLORS.high;
    case 'MEDIUM': return COLORS.medium;
    case 'NORMAL': return COLORS.normal;
    default: return COLORS.textMuted;
  }
};

const InsightCard = ({ item }: { item: Insight }) => {
  const [expanded, setExpanded] = useState(false);
  const isHighCost = item.financial_estimate_pkr > 1000000;

  return (
    <TouchableOpacity 
      style={styles.card} 
      activeOpacity={0.7} 
      onPress={() => setExpanded(!expanded)}
    >
      <View style={styles.insightHeader}>
        <View style={styles.insightTitleContainer}>
          <View style={[styles.severityBadge, { backgroundColor: getSeverityColor(item.severity) }]}>
            <Text style={styles.severityBadgeText}>{item.severity}</Text>
          </View>
          <Text style={styles.financialEstimateText(isHighCost)}>
            {formatPKR(item.financial_estimate_pkr)}
          </Text>
        </View>
      </View>
      
      <Text style={styles.anomalyTitle}>{item.anomaly_title}</Text>
      
      <Text style={styles.shortTermRisk} numberOfLines={expanded ? undefined : 2}>
        {item.short_term_risk}
      </Text>

      {expanded && (
        <View style={styles.expandedContent}>
          <View style={styles.divider} />
          <Text style={styles.expandedLabel}>Long Term Consequence:</Text>
          <Text style={styles.expandedText}>{item.long_term_consequence}</Text>
          
          <Text style={[styles.expandedLabel, { marginTop: 8 }]}>Affected Stakeholders:</Text>
          <View style={styles.stakeholderChips}>
            {item.affected_stakeholders?.map((stakeholder, idx) => (
              <View key={idx} style={styles.stakeholderChip}>
                <Text style={styles.stakeholderText}>{stakeholder}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </TouchableOpacity>
  );
};

export default function ResultsScreen() {
  const route = useRoute<ResultsScreenRouteProp>();
  const navigation = useNavigation<NavigationProp>();
  
  const results = route.params?.results;

  if (!results) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyStateContainer}>
          <Text style={styles.emptyStateText}>No results data found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const {
    extracted,
    impact_analysis = [],
    actions = [],
    pipeline_trace,
  } = results;

  const metrics = extracted?.metrics || [];

  const handleExecuteAction = (action: Action) => {
    navigation.navigate('SimulationScreen', { action });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        {/* SECTION 1 — Pipeline trace bar */}
        <View style={styles.pipelineTraceContainer}>
          <View style={styles.traceLine} />
          
          <View style={styles.traceStep}>
            <View style={[styles.traceDot, styles.traceDotComplete]} />
            <Text style={styles.traceLabel}>Extract</Text>
            <Text style={styles.traceTime}>{pipeline_trace?.extract_time || '0.0s'}</Text>
          </View>
          
          <View style={styles.traceStep}>
            <View style={[styles.traceDot, styles.traceDotComplete]} />
            <Text style={styles.traceLabel}>Analyze</Text>
            <Text style={styles.traceTime}>{pipeline_trace?.analyze_time || '0.0s'}</Text>
          </View>

          <View style={styles.traceStep}>
            <View style={[styles.traceDot, styles.traceDotComplete]} />
            <Text style={styles.traceLabel}>Plan</Text>
            <Text style={styles.traceTime}>{pipeline_trace?.plan_time || '0.0s'}</Text>
          </View>

          <View style={styles.traceStep}>
            <View style={[styles.traceDot, styles.traceDotComplete]} />
            <Text style={styles.traceLabel}>Ready</Text>
            <Text style={styles.traceTime}>{pipeline_trace?.ready_time || '0.0s'}</Text>
          </View>
        </View>

        {/* SECTION 2 — Metrics strip */}
        {metrics.length > 0 && (
          <View style={styles.sectionContainer}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.metricsList}>
              {metrics.map((metric, idx) => (
                <View 
                  key={metric.id || idx.toString()} 
                  style={[styles.metricCard, { borderLeftColor: getSeverityColor(metric.severity) }]}
                >
                  <Text style={styles.metricName}>{metric.name}</Text>
                  <Text style={styles.metricValue}>{metric.value}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* SECTION 3 — Insights list */}
        {impact_analysis.length > 0 && (
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Key Insights</Text>
            {impact_analysis.map((insight, idx) => (
              <InsightCard key={insight.id || idx.toString()} item={insight} />
            ))}
          </View>
        )}

        {/* SECTION 4 — Recommended Actions */}
        {actions.length > 0 && (
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Recommended Actions</Text>
            {actions.map((action, idx) => {
              const isTopPriority = idx === 0;
              return (
                <View 
                  key={action.id || idx.toString()} 
                  style={[styles.card, isTopPriority && styles.topPriorityCard]}
                >
                  {isTopPriority && (
                    <View style={styles.topPriorityBadge}>
                      <Text style={styles.topPriorityText}>Top Priority</Text>
                    </View>
                  )}
                  
                  <View style={styles.actionHeader}>
                    <Text style={styles.actionTitle}>{action.title}</Text>
                    <View style={styles.effortBadge}>
                      <Text style={styles.effortText}>{action.effort}</Text>
                    </View>
                  </View>

                  <View style={styles.actionFooter}>
                    <View>
                      <Text style={styles.recoveryLabel}>Est. Recovery:</Text>
                      <Text style={styles.recoveryValue}>+{formatPKR(action.estimated_pkr_recovery)}</Text>
                    </View>
                    
                    <TouchableOpacity 
                      style={styles.executeButton}
                      onPress={() => handleExecuteAction(action)}
                    >
                      <Text style={styles.executeButtonText}>Execute</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    color: COLORS.textMuted,
  },
  sectionContainer: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.textMain,
    marginBottom: 16,
  },
  
  // Pipeline Trace
  pipelineTraceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 32,
    marginTop: 16,
    position: 'relative',
    paddingHorizontal: 8,
  },
  traceLine: {
    position: 'absolute',
    top: 6,
    left: 20,
    right: 20,
    height: 2,
    backgroundColor: COLORS.primary,
    zIndex: 0,
  },
  traceStep: {
    alignItems: 'center',
    zIndex: 1,
    width: 60,
  },
  traceDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: COLORS.border,
    marginBottom: 8,
  },
  traceDotComplete: {
    backgroundColor: COLORS.primary,
  },
  traceLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMain,
  },
  traceTime: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
  },

  // Metrics
  metricsList: {
    paddingRight: 16,
    gap: 12,
  },
  metricCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 4,
    padding: 16,
    minWidth: 140,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  metricName: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  metricValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.textMain,
  },

  // Cards shared
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  
  // Insight Cards
  insightHeader: {
    marginBottom: 8,
  },
  insightTitleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  severityBadgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  financialEstimateText: (isHigh: boolean) => ({
    fontSize: 14,
    fontWeight: 'bold',
    color: isHigh ? COLORS.critical : COLORS.textMain,
  }),
  anomalyTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.textMain,
    marginBottom: 6,
  },
  shortTermRisk: {
    fontSize: 14,
    color: COLORS.textMuted,
    lineHeight: 20,
  },
  expandedContent: {
    marginTop: 12,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: 12,
  },
  expandedLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '600',
    marginBottom: 4,
  },
  expandedText: {
    fontSize: 14,
    color: COLORS.textMain,
    lineHeight: 20,
  },
  stakeholderChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  stakeholderChip: {
    backgroundColor: '#EEEEEE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
  },
  stakeholderText: {
    fontSize: 12,
    color: COLORS.textMain,
  },

  // Action Cards
  topPriorityCard: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  topPriorityBadge: {
    backgroundColor: COLORS.primary,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginBottom: 12,
  },
  topPriorityText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  actionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.textMain,
    flex: 1,
    marginRight: 12,
  },
  effortBadge: {
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  effortText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  actionFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  recoveryLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 2,
  },
  recoveryValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  executeButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  executeButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: 'bold',
  },
});
