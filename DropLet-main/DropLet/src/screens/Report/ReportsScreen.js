import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  FlatList,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { reportApi } from '../../services/reportApi';
import { shadowStyles } from '../../utils/shadowUtils';

const normalizeId = (value) => (value !== undefined && value !== null ? String(value) : undefined);

const getUrgencyStyle = (urgency) => {
  switch (urgency) {
    case 'High':
      return { backgroundColor: '#FEE2E2', borderColor: '#DC2626' };
    case 'Medium':
      return { backgroundColor: '#FEF3C7', borderColor: '#D97706' };
    case 'Low':
      return { backgroundColor: '#DCFCE7', borderColor: '#16A34A' };
    default:
      return { backgroundColor: '#F3F4F6', borderColor: '#6B7280' };
  }
};

export default function ReportsScreen({ navigation, route }) {
  const [activeTab, setActiveTab] = useState('History');
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [imageFailures, setImageFailures] = useState({});

  const loadReports = useCallback(
    async (showSpinner = true) => {
      try {
        if (showSpinner) {
          setLoading(true);
        }
        setError(null);

        const response = await reportApi.getAllReports();
        const fetched = Array.isArray(response) ? response : response?.data ?? [];
        setReports(fetched);
      } catch (err) {
        console.error('Failed to fetch reports', err);
        setError(err.message || 'Failed to fetch reports');
      } finally {
        if (showSpinner) {
          setLoading(false);
        }
        setRefreshing(false);
      }
    },
    []
  );

  useFocusEffect(
    useCallback(() => {
      loadReports(true);
      return undefined;
    }, [loadReports])
  );

  useEffect(() => {
    if (route.params?.refreshToken) {
      loadReports(true);
      navigation.setParams({ refreshToken: undefined });
    }
  }, [route.params?.refreshToken, loadReports, navigation]);

  useEffect(() => {
    const deletedId = normalizeId(route.params?.deletedReportId);
    if (!deletedId) {
      return;
    }

    setReports((prev) =>
      prev.filter((report) => normalizeId(report._id || report.id) !== deletedId)
    );
    setImageFailures((prev) => {
      if (!prev[deletedId]) {
        return prev;
      }
      const next = { ...prev };
      delete next[deletedId];
      return next;
    });
    navigation.setParams({ deletedReportId: undefined });
  }, [route.params?.deletedReportId, navigation]);

  useEffect(() => {
    if (route.params?.toast?.message) {
      Alert.alert(route.params.toast.title || 'Success', route.params.toast.message);
      navigation.setParams({ toast: undefined });
    }
  }, [route.params?.toast, navigation]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadReports(false);
  }, [loadReports]);

  const getDisplayDate = useCallback((report) => {
    if (report.reportedAt) {
      try {
        return new Date(report.reportedAt).toLocaleDateString();
      } catch (error) {
        return report.date || '—';
      }
    }
    return report.date || '—';
  }, []);

  const canDisplayImage = useCallback((uri, hasError) => {
    if (!uri || hasError) {
      return false;
    }

    if (Platform.OS !== 'web') {
      return true;
    }

    return /^(https?:|data:|blob:)/i.test(uri);
  }, []);

  const handleImageError = useCallback((reportId) => {
    const normalized = normalizeId(reportId);
    if (!normalized) {
      return;
    }
    setImageFailures((prev) => ({ ...prev, [normalized]: true }));
  }, []);

  const renderReportCard = useCallback(
    ({ item }) => {
      const imageUri = item.photo || item.image || null;
      const reportId = normalizeId(item._id || item.id);
      const hasImageError = !!imageFailures[reportId];
      const showImage = canDisplayImage(imageUri, hasImageError);

      return (
        <TouchableOpacity
          style={styles.reportCard}
          onPress={() =>
            navigation.navigate('ReportDetails', {
              reportId,
              reportData: item,
              originRouteKey: route.key,
            })
          }
        >
          <View style={styles.reportImageContainer}>
            {showImage ? (
              <Image
                source={{ uri: imageUri }}
                style={styles.reportImage}
                onError={() => handleImageError(reportId)}
              />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Ionicons name="water" size={24} color="#2979FF" />
              </View>
            )}
          </View>
          <View style={styles.reportInfo}>
            <Text style={styles.reportLocation} numberOfLines={1}>
              {item.location || 'Unknown location'}
            </Text>
            <Text style={styles.reportDescription} numberOfLines={1}>
              {item.description || 'No description provided'}
            </Text>
            <View style={styles.reportMeta}>
              <Text style={styles.reportDate}>{getDisplayDate(item)}</Text>
              <View style={[styles.urgencyBadge, getUrgencyStyle(item.urgency)]}>
                <Text style={styles.urgencyText}>{item.urgency || 'Unknown'}</Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      );
    },
    [getDisplayDate, navigation, imageFailures, canDisplayImage, handleImageError, route.key]
  );

  const renderEmptyState = useCallback(() => (
    <View style={styles.emptyStateContainer}>
      <View style={styles.emptyIllustration}>
        <View style={styles.waterDropCharacter}>
          <Ionicons name="water" size={60} color="#2979FF" />
          <View style={styles.characterFace}>
            <View style={styles.eye} />
            <View style={styles.eye} />
          </View>
          <View style={styles.mouth} />
        </View>
      </View>
      <Text style={styles.emptyStateTitle}>No reports yet</Text>
      <Text style={styles.emptyStateSubtext}>
        Your past water leak reports will appear here.
      </Text>
      <TouchableOpacity
        style={styles.createFirstReportButton}
        onPress={() => navigation.navigate('Report')}
      >
        <Ionicons name="add-circle" size={20} color="#2979FF" />
        <Text style={styles.createFirstReportText}>Create your first report</Text>
      </TouchableOpacity>
    </View>
  ), [navigation]);

  const renderAlertsTab = () => (
    <View style={styles.tabContent}>
      <View style={styles.emptyStateContainer}>
        <View style={styles.emptyIllustration}>
          <View style={styles.alertsIcon}>
            <Ionicons name="notifications-outline" size={60} color="#2979FF" />
          </View>
        </View>
        <Text style={styles.emptyStateTitle}>No alerts yet</Text>
        <Text style={styles.emptyStateSubtext}>
          System alerts and notifications will appear here.
        </Text>
      </View>
    </View>
  );

  const renderHistoryTab = () => {
    if (loading && !refreshing) {
      return (
        <View style={styles.stateContainer}>
          <ActivityIndicator size="large" color="#2979FF" />
          <Text style={styles.stateText}>Loading reports...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.stateContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => loadReports(true)}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (!reports.length) {
      return renderEmptyState();
    }

    return (
      <FlatList
        data={reports}
        renderItem={renderReportCard}
        keyExtractor={(item, index) => `${item._id || item.id || index}`}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.reportsList}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#2979FF"
          />
        }
      />
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#212121" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Reports</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'Alerts' && styles.activeTab]}
          onPress={() => setActiveTab('Alerts')}
        >
          <Text style={[styles.tabText, activeTab === 'Alerts' && styles.activeTabText]}>
            Alerts
          </Text>
          {activeTab === 'Alerts' && <View style={styles.tabUnderline} />}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'History' && styles.activeTab]}
          onPress={() => setActiveTab('History')}
        >
          <Text style={[styles.tabText, activeTab === 'History' && styles.activeTabText]}>
            History
          </Text>
          {activeTab === 'History' && <View style={styles.tabUnderline} />}
        </TouchableOpacity>
      </View>

      {activeTab === 'Alerts' ? renderAlertsTab() : renderHistoryTab()}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('Report')}
      >
        <Ionicons name="add" size={24} color="#FFFFFF" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#212121',
    flex: 1,
    textAlign: 'center',
    marginRight: 40,
  },
  headerSpacer: {
    width: 40,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    position: 'relative',
  },
  tabText: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#2979FF',
    fontWeight: '700',
  },
  tabUnderline: {
    position: 'absolute',
    bottom: 0,
    height: 3,
    width: '60%',
    backgroundColor: '#2979FF',
    borderRadius: 2,
  },
  tabContent: {
    flex: 1,
  },
  stateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  stateText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  errorText: {
    fontSize: 16,
    color: '#DC2626',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#2979FF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  reportsList: {
    paddingHorizontal: 16,
    paddingBottom: 120,
  },
  reportCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    ...shadowStyles.card,
  },
  reportImageContainer: {
    width: 64,
    height: 64,
    borderRadius: 12,
    overflow: 'hidden',
    marginRight: 16,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportInfo: {
    flex: 1,
  },
  reportLocation: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 4,
  },
  reportDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  reportMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reportDate: {
    fontSize: 12,
    color: '#94A3B8',
  },
  urgencyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  urgencyText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyIllustration: {
    marginBottom: 24,
  },
  waterDropCharacter: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#EBF8FF',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  characterFace: {
    position: 'absolute',
    top: '40%',
    flexDirection: 'row',
    alignItems: 'center',
  },
  eye: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#1E40AF',
    marginHorizontal: 6,
  },
  mouth: {
    width: 16,
    height: 8,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    borderWidth: 2,
    borderTopWidth: 0,
    borderColor: '#1E40AF',
    position: 'absolute',
    bottom: '25%',
    alignSelf: 'center',
  },
  alertsIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#EBF8FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateSubtext: {
    fontSize: 16,
    color: '#A0A0A0',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 16,
  },
  createFirstReportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0ECFF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  createFirstReportText: {
    color: '#2979FF',
    fontSize: 15,
    fontWeight: '600',
    marginLeft: 8,
  },
  fab: {
    position: 'absolute',
    right: 24,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2979FF',
    justifyContent: 'center',
    alignItems: 'center',
    ...shadowStyles.fab,
  },
});