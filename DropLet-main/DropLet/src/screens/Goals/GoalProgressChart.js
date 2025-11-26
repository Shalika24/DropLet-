import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LineChart } from 'react-native-chart-kit';
import dayjs from 'dayjs';
import { fetchGoals, fetchReadings } from '../../services/goalApi';

const { width: screenWidth } = Dimensions.get('window');
const REFRESH_INTERVAL_MS = 15000;
const MAX_POINTS = 14;

const chartConfig = {
  backgroundGradientFrom: '#FFFFFF',
  backgroundGradientTo: '#FFFFFF',
  decimalPlaces: 2,
  color: (opacity = 1) => `rgba(74, 144, 226, ${opacity})`,
  labelColor: (opacity = 1) => `rgba(123, 135, 148, ${opacity})`,
  propsForDots: {
    r: '4',
    strokeWidth: '2',
    stroke: '#4A90E2',
  },
  propsForBackgroundLines: {
    strokeDasharray: '',
  },
};

const formatNumericValue = (value) => {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return '—';
  }
  return value.toLocaleString();
};

const formatProgressValue = (value) => {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return '0%';
  }
  const rounded = Number(value.toFixed(1));
  const sign = rounded > 0 ? '+' : '';
  return `${sign}${rounded}%`;
};

const coerceDate = (input) => {
  if (!input) {
    return null;
  }
  const date = new Date(input);
  return Number.isNaN(date.getTime()) ? null : date;
};

function buildProgressSeries(goal, readings) {
  if (!goal) {
    return null;
  }

  const initialReading = Number(goal.initialReading);
  const targetLiters = Number(goal.targetLiters);

  if (
    Number.isNaN(initialReading) ||
    Number.isNaN(targetLiters) ||
    targetLiters <= 0
  ) {
    return null;
  }

  const createdAt = coerceDate(goal.createdAt);

  const timeline = readings
    .map((reading) => {
      const value = Number(
        reading?.value ?? reading?.numericValue ?? reading?.readingValue,
      );
      const date = coerceDate(reading?.date ?? reading?.createdAt);
      return { value, date };
    })
    .filter((item) => !Number.isNaN(item.value) && item.date)
    .filter((item) => !createdAt || item.date >= createdAt)
    .sort((a, b) => a.date - b.date);

  const baseDate = createdAt ?? timeline[0]?.date ?? new Date();

  const baselinePoint = {
    date: baseDate,
    readingValue: initialReading,
    progress: 0,
  };

  const progressPoints = timeline.map((item) => ({
    date: item.date,
    readingValue: item.value,
    progress: ((item.value - initialReading) / targetLiters) * 100,
  }));

  const combinedPoints = [baselinePoint, ...progressPoints];
  const trimmedPoints = combinedPoints.slice(-MAX_POINTS);

  const labels = trimmedPoints.map((point) =>
    dayjs(point.date).format(trimmedPoints.length > 8 ? 'DD/MM' : 'DD MMM'),
  );
  const progressValues = trimmedPoints.map((point) =>
    Number(point.progress.toFixed(2)),
  );
  const baselineValues = trimmedPoints.map(() => 0);
  const latestPoint = combinedPoints[combinedPoints.length - 1];

  return {
    chartData: {
      labels,
      datasets: [
        {
          data: progressValues,
          color: (opacity = 1) => `rgba(74, 144, 226, ${opacity})`,
          strokeWidth: 3,
        },
        {
          data: baselineValues,
          color: (opacity = 1) => `rgba(199, 211, 231, ${opacity})`,
          strokeWidth: 2,
        },
      ],
    },
    hasReadings: progressPoints.length > 0,
    latestProgress:
      latestPoint && typeof latestPoint.progress === 'number'
        ? Number(latestPoint.progress.toFixed(2))
        : 0,
    latestReading:
      latestPoint && typeof latestPoint.readingValue === 'number'
        ? latestPoint.readingValue
        : initialReading,
    createdAt: baseDate,
    pointCount: progressPoints.length,
  };
}

export default function GoalProgressChart({ navigation }) {
    const [goals, setGoals] = useState([]);
    const [readings, setReadings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [syncing, setSyncing] = useState(false);
    const [error, setError] = useState(null);
    const [selectedGoalId, setSelectedGoalId] = useState(null);
    const [lastUpdated, setLastUpdated] = useState(null);
    const isFetchingRef = useRef(false);

    const loadData = useCallback(
      async (showSpinner = true) => {
        if (isFetchingRef.current) {
          return;
        }

        isFetchingRef.current = true;

        if (showSpinner) {
          setLoading(true);
        }

        try {
          setError(null);
          const [goalsResponse, readingsResponse] = await Promise.all([
            fetchGoals(),
            fetchReadings(),
          ]);

          const goalsArray = Array.isArray(goalsResponse)
            ? goalsResponse
            : goalsResponse?.data || [];
          const readingsArray = Array.isArray(readingsResponse)
            ? readingsResponse
            : readingsResponse?.data || [];

          setGoals(goalsArray);
          setReadings(readingsArray);

          if (goalsArray.length > 0) {
            const currentId = selectedGoalId;
            const exists = goalsArray.some(
              (goal) => (goal.id || goal._id) === currentId,
            );

            if (!currentId || !exists) {
              const initialId = goalsArray[0].id || goalsArray[0]._id;
              setSelectedGoalId(initialId);
            }
          } else {
            setSelectedGoalId(null);
          }

          setLastUpdated(new Date());
        } catch (err) {
          console.error('Failed to load goal progress data', err);
          setError(err.message || 'Failed to load goal progress data');
        } finally {
          if (showSpinner) {
            setLoading(false);
          }
          isFetchingRef.current = false;
        }
      },
      [selectedGoalId],
    );

    useEffect(() => {
      loadData();
    }, [loadData]);

    useEffect(() => {
      const intervalId = setInterval(() => {
        loadData(false);
      }, REFRESH_INTERVAL_MS);

      return () => clearInterval(intervalId);
    }, [loadData]);

    const handleRefresh = useCallback(async () => {
      setRefreshing(true);
      await loadData(false);
      setRefreshing(false);
    }, [loadData]);

    const handleManualRefresh = useCallback(async () => {
      if (syncing) {
        return;
      }
      setSyncing(true);
      await loadData(false);
      setSyncing(false);
    }, [loadData, syncing]);

    const handleGoalSelect = useCallback((goalId) => {
      setSelectedGoalId(goalId);
    }, []);

    const selectedGoal = useMemo(() => {
      if (!goals.length) {
        return null;
      }

      if (!selectedGoalId) {
        return goals[0];
      }

      return (
        goals.find((goal) => (goal.id || goal._id) === selectedGoalId) || goals[0]
      );
    }, [goals, selectedGoalId]);

    const progressSeries = useMemo(
      () => buildProgressSeries(selectedGoal, readings),
      [selectedGoal, readings],
    );

    const chartWidth = Math.max(screenWidth - 60, 320);

    const lastUpdatedLabel = useMemo(
      () => (lastUpdated ? dayjs(lastUpdated).format('HH:mm:ss') : '—'),
      [lastUpdated],
    );

    const stats = useMemo(() => {
      if (!selectedGoal) {
        return [];
      }

      const initialReadingValue = Number(selectedGoal.initialReading);
      const latestReadingValue = progressSeries?.latestReading;
      const daysLeft = selectedGoal.deadline
        ? Math.max(0, dayjs(selectedGoal.deadline).diff(dayjs(), 'day'))
        : null;

      const progressValue =
        typeof progressSeries?.latestProgress === 'number'
          ? progressSeries.latestProgress
          : Number(selectedGoal.progressPercentage ?? 0);

      return [
        {
          icon: 'water-outline',
          label: 'Initial Reading',
          value: `${formatNumericValue(initialReadingValue)} L`,
        },
        {
          icon: 'trending-up-outline',
          label: 'Latest Reading',
          value:
            typeof latestReadingValue === 'number'
              ? `${formatNumericValue(latestReadingValue)} L`
              : '—',
        },
        {
          icon: 'analytics-outline',
          label: 'Progress Change',
          value: formatProgressValue(progressValue),
          valueColor:
            progressValue > 0
              ? '#FF6B6B'
              : progressValue < 0
                ? '#28A745'
                : '#2C3E50',
        },
        {
          icon: 'calendar-outline',
          label: 'Days Left',
          value: daysLeft !== null ? `${daysLeft}` : '—',
        },
      ];
    }, [selectedGoal, progressSeries]);

    if (loading) {
      return (
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4A90E2" />
            <Text style={styles.loadingText}>Loading chart data...</Text>
          </View>
        </SafeAreaView>
      );
    }

    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#4A90E2" />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Goal Progress Chart</Text>
            <Text style={styles.headerSubtitle}>Live progress tracking</Text>
          </View>
          <View style={styles.placeholder} />
        </View>

        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor="#4A90E2"
            />
          }
        >
          {error && (
            <View style={styles.errorBanner}>
              <Ionicons
                name="warning-outline"
                size={18}
                color="#FF6B6B"
                style={styles.errorIcon}
              />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {!goals.length ? (
            <View style={styles.noDataContainer}>
              <Ionicons name="bar-chart-outline" size={64} color="#A0A0A0" />
              <Text style={styles.noDataText}>
                No goals available for chart analysis
              </Text>
              <TouchableOpacity
                style={styles.addGoalButton}
                onPress={() => navigation.navigate('SetGoal')}
              >
                <Text style={styles.addGoalButtonText}>Create Your First Goal</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.selectorContainer}>
                <Text style={styles.selectorLabel}>Select Goal to Analyze</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.goalSelector}
                >
                  {goals.map((goal) => {
                    const goalId = goal.id || goal._id;
                    const isSelected =
                      selectedGoal && (selectedGoal.id || selectedGoal._id) === goalId;

                    return (
                      <TouchableOpacity
                        key={goalId}
                        style={[
                          styles.goalChip,
                          isSelected && styles.goalChipSelected,
                        ]}
                        onPress={() => handleGoalSelect(goalId)}
                      >
                        <Text
                          style={[
                            styles.goalChipText,
                            isSelected && styles.goalChipTextSelected,
                          ]}
                        >
                          {goal.description?.substring(0, 30)}
                          {goal.description?.length > 30 ? '...' : ''}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              {selectedGoal && (
                <>
                  <View style={styles.chartContainer}>
                    <View style={styles.chartHeader}>
                      <Text style={styles.chartTitle}>Progress vs Target</Text>
                      <Text style={styles.chartSubtitle}>
                        Target: {formatNumericValue(Number(selectedGoal.targetLiters))} L
                      </Text>
                    </View>

                    <View style={styles.chartMetaRow}>
                      <View style={styles.lastUpdatedRow}>
                        <Ionicons name="time-outline" size={16} color="#7B8794" />
                        <Text style={styles.lastUpdatedText}>
                          {lastUpdated
                            ? `Updated ${lastUpdatedLabel}`
                            : 'Waiting for update'}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={[
                          styles.refreshNowButton,
                          syncing && styles.refreshNowButtonDisabled,
                        ]}
                        onPress={handleManualRefresh}
                        disabled={syncing}
                      >
                        {syncing ? (
                          <ActivityIndicator size="small" color="#fff" />
                        ) : (
                          <Text style={styles.refreshNowText}>Refresh</Text>
                        )}
                      </TouchableOpacity>
                    </View>

                    <Text style={styles.autoRefreshText}>
                      Auto refreshes every {Math.floor(REFRESH_INTERVAL_MS / 1000)}s
                    </Text>

                    <View style={styles.chartWrapper}>
                      {progressSeries ? (
                        progressSeries.hasReadings ? (
                          <LineChart
                            data={progressSeries.chartData}
                            width={chartWidth}
                            height={260}
                            yAxisSuffix="%"
                            chartConfig={chartConfig}
                            bezier
                            withShadow={false}
                            style={styles.lineChart}
                          />
                        ) : (
                          <View style={styles.chartPlaceholder}>
                            <Ionicons name="pulse-outline" size={72} color="#4A90E2" />
                            <Text style={styles.chartPlaceholderText}>
                              Waiting for readings
                            </Text>
                            <Text style={styles.chartPlaceholderSubtext}>
                              Record new readings to unlock live progress tracking.
                            </Text>
                          </View>
                        )
                      ) : (
                        <View style={styles.chartPlaceholder}>
                          <Ionicons
                            name="alert-circle-outline"
                            size={72}
                            color="#FF6B6B"
                          />
                          <Text style={styles.chartPlaceholderText}>
                            Cannot render chart
                          </Text>
                          <Text style={styles.chartPlaceholderSubtext}>
                            Ensure the goal has a valid target and initial reading.
                          </Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.legend}>
                      <View style={styles.legendItem}>
                        <View
                          style={[styles.legendDot, { backgroundColor: '#4A90E2' }]}
                        />
                        <Text style={styles.legendText}>Progress vs Target</Text>
                      </View>
                      <View style={styles.legendItem}>
                        <View
                          style={[styles.legendDot, { backgroundColor: '#C7D3E7' }]}
                        />
                        <Text style={styles.legendText}>Target Baseline</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.statsContainer}>
                    <Text style={styles.statsTitle}>Goal Insights</Text>
                    <View style={styles.statsGrid}>
                      {stats.map((stat) => (
                        <View key={stat.label} style={styles.statCard}>
                          <View style={styles.statIconContainer}>
                            <Ionicons name={stat.icon} size={24} color="#4A90E2" />
                          </View>
                          <Text style={styles.statLabel}>{stat.label}</Text>
                          <Text
                            style={[
                              styles.statValue,
                              stat.valueColor ? { color: stat.valueColor } : null,
                            ]}
                          >
                            {stat.value}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </>
              )}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFE',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F4F8',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F0F7FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2C3E50',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#7B8794',
    fontWeight: '500',
  },
  placeholder: {
    width: 44,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 12,
    marginBottom: 16,
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 107, 107, 0.12)',
  },
  errorIcon: {
    marginRight: 8,
  },
  errorText: {
    flex: 1,
    color: '#FF6B6B',
    fontSize: 14,
    fontWeight: '600',
  },
  selectorContainer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: '#fff',
    marginBottom: 12,
  },
  selectorLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 12,
  },
  goalSelector: {
    flexDirection: 'row',
  },
  goalChip: {
    backgroundColor: '#F0F4F8',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#E0E6ED',
  },
  goalChipSelected: {
    backgroundColor: '#4A90E2',
    borderColor: '#4A90E2',
  },
  goalChipText: {
    fontSize: 14,
    color: '#2C3E50',
    fontWeight: '500',
  },
  goalChipTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  chartContainer: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    marginBottom: 20,
  },
  chartHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2C3E50',
    marginBottom: 4,
  },
  chartSubtitle: {
    fontSize: 14,
    color: '#7B8794',
    fontWeight: '500',
  },
  chartMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  lastUpdatedRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lastUpdatedText: {
    marginLeft: 6,
    fontSize: 12,
    color: '#7B8794',
    fontWeight: '600',
  },
  autoRefreshText: {
    fontSize: 12,
    color: '#A0AEC0',
    marginBottom: 16,
  },
  chartWrapper: {
    alignItems: 'center',
    marginBottom: 20,
  },
  lineChart: {
    borderRadius: 16,
  },
  chartPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
    backgroundColor: '#F0F7FF',
    borderRadius: 16,
    width: screenWidth - 80,
    minHeight: 280,
  },
  chartPlaceholderText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#4A90E2',
    marginTop: 16,
    marginBottom: 8,
  },
  chartPlaceholderSubtext: {
    fontSize: 14,
    color: '#7B8794',
    textAlign: 'center',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  legendText: {
    fontSize: 14,
    color: '#2C3E50',
    fontWeight: '500',
  },
  refreshNowButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4A90E2',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  refreshNowButtonDisabled: {
    opacity: 0.6,
  },
  refreshNowText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  noDataContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  noDataText: {
    fontSize: 16,
    color: '#7B8794',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 24,
  },
  addGoalButton: {
    backgroundColor: '#4A90E2',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  addGoalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  statsContainer: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    marginBottom: 20,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2C3E50',
    marginBottom: 16,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  statCard: {
    backgroundColor: '#F8FAFE',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    width: '48%',
    borderWidth: 1,
    borderColor: '#E8F2FF',
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F0F7FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statLabel: {
    fontSize: 12,
    color: '#7B8794',
    fontWeight: '500',
    marginBottom: 4,
    textAlign: 'center',
  },
  statValue: {
    fontSize: 18,
    color: '#2C3E50',
    fontWeight: '700',
  },
});