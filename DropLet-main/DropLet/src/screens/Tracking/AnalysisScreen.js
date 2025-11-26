import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, ActivityIndicator, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import TrackingTabs from '../../components/tracking/TrackingTabs';
import AnimatedPressable from '../../components/tracking/AnimatedPressable';
import UsageLineChart from '../../components/tracking/UsageLineChart';
import axios from 'axios';
import HeaderBar from '../../components/HeaderBar';
// Global bottom tabs are provided by MainTabs; remove local BottomTabBar
import { getApiRoot } from '../../services/goalApi';
import dayjs from 'dayjs';
import isoWeek from 'dayjs/plugin/isoWeek';
dayjs.extend(isoWeek);

const COLORS = {
  primary: '#1976D2',
  panel: '#FFFFFF',
  border: '#B6C7E5',
  text: '#222',
  gray: '#666',
  danger: '#E53935',
  bg: '#F7F7F7'
};

const API_URL = `${getApiRoot()}/readings`;

/* Simple line chart component */
const SimpleLineChart = ({ data }) => {
  if (!data || data.length === 0) return <Text style={{ color: '#888' }}>No data</Text>;
  const maxY = Math.max(...data.map(d => d.y), 1);

  return (
    <View style={styles.simpleChartWrapper}>
      {data.map((point, idx) => (
        <View key={idx} style={styles.simpleChartBarContainer}>
          <View style={[styles.simpleChartBar, { height: (point.y / maxY) * 100 || 2 }]} />
          <Text style={styles.simpleChartLabel}>{point.xLabel || idx + 1}</Text>
        </View>
      ))}
    </View>
  );
};

const AnalysisScreen = () => {
  const navigation = useNavigation();
  const [selectedTab, setSelectedTab] = useState('analytics');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [period, setPeriod] = useState('Daily'); // Daily, Weekly, Monthly
  const [loading, setLoading] = useState(false);
  const [chartData, setChartData] = useState([]);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetchReadings();
  }, [period]);

  const fetchReadings = async () => {
    setLoading(true);
    try {
      const res = await axios.get(API_URL);
      let readings = res?.data?.data ?? res?.data;

      // Support alternative payload shapes
      if (!Array.isArray(readings)) {
        if (Array.isArray(res?.data?.readings)) readings = res.data.readings;
        else if (Array.isArray(res?.data?.items)) readings = res.data.items;
        else readings = [];
      }

      // Sort readings descending by date (latest first)
      readings.sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));

      // Transform readings to history for flatlist
      setHistory(
        readings.map(r => ({
          id: r._id || r.id,
          value: r.value,
          date: dayjs(r.date || r.createdAt).format('MMM D, YYYY')
        }))
      );

      // Aggregate data for chart (ascending for chart)
      const aggregated = aggregateUsage([...readings].reverse(), period);
      setChartData(aggregated);
    } catch (error) {
      console.warn('Error fetching readings:', error?.response?.data || error.message || error);
      setHistory([]);
      setChartData([]);
    } finally {
      setLoading(false);
    }
  };


  // Aggregate readings based on period
  const aggregateUsage = (readings, period) => {
    // readings ascending order
    const buckets = {};
    let previous = null;
    readings.forEach(r => {
      const numeric = parseInt(r.value, 10);
      if (previous === null) {
        previous = numeric;
        return; // need a previous to compute usage
      }
      const date = dayjs(r.date);
      let key;
      switch (period) {
        case 'Daily': key = date.format('YYYY-MM-DD'); break;
        case 'Weekly': key = `${date.year()}-W${date.isoWeek()}`; break;
        case 'Monthly': key = date.format('YYYY-MM'); break;
      }
      const usage = numeric - previous; // Basic formula curr - prev
      previous = numeric;
      // accumulate usage per bucket (could sum multiple intervals within same bucket)
      buckets[key] = (buckets[key] || 0) + usage;
    });

    const keys = Object.keys(buckets).sort();
    return keys.map((k, idx) => ({
      x: idx + 1,
      y: buckets[k],
      xLabel: period === 'Weekly'
        ? `W${k.split('-W')[1]}`
        : period === 'Monthly'
          ? k.split('-')[1]
          : dayjs(k).format('D/M')
    }));
  };

  const handleEdit = (id) => {
    navigation.navigate('UpdateReading', { readingId: id });
  };

  const handleDelete = (id) => {
    navigation.navigate('DeleteReading', { readingId: id });
  };

  return (
    <View style={styles.container}>
      <HeaderBar title="Analytics Usage" navigation={navigation} />
      <TrackingTabs onChange={setSelectedTab} />

      {selectedTab === 'analytics' && (
        <View style={styles.formContainer}>
          <Text style={styles.sectionTitle}>Water Usage Analytics</Text>

          {/* Period Tabs */}
          <View style={styles.periodTabs}>
            {['Daily', 'Weekly', 'Monthly'].map(p => (
              <AnimatedPressable
                key={p}
                style={[styles.periodTab, period === p && styles.periodTabActive]}
                onPress={() => setPeriod(p)}
              >
                <Text style={[styles.periodTabText, period === p && styles.periodTabTextActive]}>{p}</Text>
              </AnimatedPressable>
            ))}
          </View>

          {/* Chart */}
          <View style={styles.chartPanel}>
            <Text style={styles.chartTitle}>{period} Water Consumption</Text>
            {loading ? (
              <ActivityIndicator color={COLORS.primary} style={{ marginTop: 32 }} />
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <UsageLineChart data={chartData.map(d => ({ xLabel: d.xLabel, value: d.y }))} />
              </ScrollView>
            )}
          </View>

          {/* History */}
          <Text style={styles.historyHeader}>History Reading</Text>
          <FlatList
            data={history}
            keyExtractor={i => i.id}
            renderItem={({ item }) => (
              <View style={styles.historyCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.historyValue}>Reading: {item.value}</Text>
                  <View style={styles.historyDateRow}>
                    <Ionicons name="calendar" size={14} color={COLORS.gray} />
                    <Text style={styles.historyDate}>{item.date}</Text>
                  </View>
                </View>
                <View style={styles.historyActions}>
                  <AnimatedPressable onPress={() => handleEdit(item.id)} style={styles.iconBtn}>
                    <Ionicons name="pencil" size={20} color={COLORS.primary} />
                  </AnimatedPressable>
                  <AnimatedPressable onPress={() => handleDelete(item.id)} style={styles.iconBtn}>
                    <Ionicons name="trash" size={20} color={COLORS.danger} />
                  </AnimatedPressable>
                </View>
              </View>
            )}
            contentContainerStyle={{ paddingBottom: 40 }}
          />
        </View>
      )}
      {/* Bottom navigation handled globally by MainTabs */}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingHorizontal: 20, paddingTop: 40 },
  pageTitle: { fontSize: 24, fontWeight: 'bold', alignSelf: 'center', color: COLORS.primary, marginBottom: 30 },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 20 },
  periodTabs: { flexDirection: 'row', justifyContent: 'center', marginBottom: 20 },
  periodTab: { backgroundColor: '#DDD', paddingHorizontal: 22, paddingVertical: 8, borderRadius: 4, marginHorizontal: 4 },
  periodTabActive: { backgroundColor: COLORS.primary },
  periodTabText: { color: '#555', fontSize: 13, fontWeight: '500' },
  periodTabTextActive: { color: '#fff' },
  chartPanel: { backgroundColor: COLORS.panel, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, padding: 16, marginBottom: 24 },
  chartTitle: { fontSize: 14, fontWeight: '600', marginBottom: 12, color: COLORS.text },
  historyHeader: { fontSize: 14, fontWeight: '600', marginBottom: 12, color: COLORS.text },
  historyCard: { backgroundColor: COLORS.panel, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, padding: 14, flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  historyValue: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  historyDateRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  historyDate: { marginLeft: 4, fontSize: 12, color: COLORS.gray },
  historyActions: { flexDirection: 'row' },
  iconBtn: { marginLeft: 14 },
  simpleChartWrapper: { flexDirection: 'row', alignItems: 'flex-end', height: 120 },
  simpleChartBarContainer: { flex: 1, alignItems: 'center' },
  simpleChartBar: { width: 16, borderRadius: 8, backgroundColor: COLORS.primary },
  simpleChartLabel: { fontSize: 10, color: COLORS.gray, marginTop: 4 }
});

export default AnalysisScreen;
