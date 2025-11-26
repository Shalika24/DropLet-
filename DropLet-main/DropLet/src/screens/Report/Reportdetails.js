import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Alert,
  Share,
  ActivityIndicator,
  Linking,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

// Conditional import for maps - only import on native platforms
let MapView, Marker;
if (Platform.OS !== 'web') {
  try {
    const maps = require('react-native-maps');
    MapView = maps.default;
    Marker = maps.Marker;
  } catch (error) {
    console.warn('react-native-maps not available');
  }
}

import { reportApi } from '../../services/reportApi';
import { shadowStyles } from '../../utils/shadowUtils';

const MAPTILER_EMBED_URL = 'https://api.maptiler.com/maps/basic-v2/?key=Ksu8FHpCN3Sj89MIZzko#-0.0/21.74799/-90.24017';

const formatDateTime = (value) => {
  if (!value) return '—';

  try {
    return new Date(value).toLocaleString();
  } catch (error) {
    return '—';
  }
};

// Reusable Timeline Component
const Timeline = ({ events }) => {
  const getIcon = (status) => {
    if (status === 'completed') {
      return <Ionicons name="checkmark-circle" size={24} color="#2979FF" />;
    }
    return <Ionicons name="time-outline" size={24} color="#9CA3AF" />;
  };

  return (
    <View style={styles.timelineContainer}>
      {events.map((event, index) => (
        <View key={index} style={styles.timelineItem}>
          <View style={styles.timelineIconContainer}>
            {getIcon(event.status)}
            {index < events.length - 1 && (
              <View style={[
                styles.timelineLine,
                { backgroundColor: event.status === 'completed' ? '#2979FF' : '#E5E7EB' }
              ]} />
            )}
          </View>
          <View style={styles.timelineContent}>
            <Text style={[
              styles.timelineTitle,
              { color: event.status === 'completed' ? '#212121' : '#9CA3AF' }
            ]}>
              {event.title}
            </Text>
            <Text style={styles.timelineTimestamp}>
              {event.status === 'completed' ? event.timestamp : 'Pending'}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
};

// Circular Progress Component for AI Result
const CircularProgress = ({ percentage }) => {
  return (
    <View style={styles.progressContainer}>
      <View style={styles.progressCircle}>
        <Text style={styles.progressText}>{percentage}%</Text>
        <Text style={styles.progressLabel}>Likelihood</Text>
      </View>
    </View>
  );
};

// Helper function to get coordinates for location
const getLocationCoordinates = (location) => {
  // For demo purposes, return sample coordinates based on location
  // In a real app, you would use geocoding API to convert address to coordinates
  const locationMap = {
    '123 Main St, Anytown': { latitude: 40.7128, longitude: -74.0060 },
    '123 Water St, Aqua City': { latitude: 40.7589, longitude: -73.9851 },
    '456 Oak Avenue': { latitude: 40.7505, longitude: -73.9934 },
    'Downtown': { latitude: 40.7505, longitude: -73.9934 },
    'Uptown': { latitude: 40.7829, longitude: -73.9654 },
    'Central Park': { latitude: 40.7829, longitude: -73.9654 },
    'Times Square': { latitude: 40.7580, longitude: -73.9855 },
    'Brooklyn Bridge': { latitude: 40.7061, longitude: -73.9969 },
    'Empire State Building': { latitude: 40.7484, longitude: -73.9857 },
  };
  
  // Check if we have predefined coordinates for this location
  for (const [key, coords] of Object.entries(locationMap)) {
    if (location.toLowerCase().includes(key.toLowerCase()) || key.toLowerCase().includes(location.toLowerCase())) {
      return coords;
    }
  }
  
  // Extract street numbers and names for better matching
  const streetMatch = location.match(/(\d+)\s+(.+?)(?:,|$)/);
  if (streetMatch) {
    const [, number, street] = streetMatch;
    for (const [key, coords] of Object.entries(locationMap)) {
      if (key.toLowerCase().includes(street.toLowerCase())) {
        return coords;
      }
    }
  }
  
  // Default coordinates (New York City - Manhattan)
  return { latitude: 40.7128, longitude: -74.0060 };
};

export default function ReportDetailsScreen({ navigation, route }) {
  const initialReport = route?.params?.reportData || null;
  const resolvedId =
    route?.params?.reportId ||
    initialReport?._id ||
    initialReport?.id ||
    null;

  const [reportId] = useState(resolvedId ? String(resolvedId) : null);
  const [report, setReport] = useState(initialReport);
  const [fetching, setFetching] = useState(!initialReport);
  const [actionLoading, setActionLoading] = useState(false);
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const loadReport = useCallback(
    async (withSpinner = true) => {
      if (!reportId) {
        return;
      }

      try {
        if (withSpinner) {
          setFetching(true);
        }

        const response = await reportApi.getReportById(reportId);
        const fetched = response?.data ?? response;
        if (fetched) {
          setReport(fetched);
        }
      } catch (error) {
        console.error('Failed to load report', error);
        Alert.alert('Error', error.message || 'Failed to load report details.');
      } finally {
        if (withSpinner) {
          setFetching(false);
        }
      }
    },
    [reportId]
  );

  const loadAnalytics = useCallback(async () => {
    if (!reportId) {
      return;
    }

    try {
      setAnalyticsLoading(true);
      const response = await reportApi.getReportAnalytics(reportId);
      const analyticsPayload = response?.data ?? response;
      setAnalytics(analyticsPayload);
    } catch (error) {
      console.warn('Failed to load report analytics', error);
    } finally {
      setAnalyticsLoading(false);
    }
  }, [reportId]);

  useEffect(() => {
    if (!report && reportId) {
      loadReport(true);
    }
  }, [report, reportId, loadReport]);

  useEffect(() => {
    if (reportId) {
      loadAnalytics();
    }
  }, [reportId, loadAnalytics]);

  useEffect(() => {
    if (route.params?.refreshToken) {
      loadReport(true);
      loadAnalytics();
      navigation.setParams({ refreshToken: undefined });
    }
  }, [route.params?.refreshToken, loadReport, loadAnalytics, navigation]);

  useEffect(() => {
    if (route.params?.updatedReport) {
      setReport(route.params.updatedReport);
      navigation.setParams({ updatedReport: undefined });
    }
  }, [route.params?.updatedReport, navigation]);

  useEffect(() => {
    if (route.params?.toast?.message) {
      Alert.alert(route.params.toast.title || 'Success', route.params.toast.message);
      navigation.setParams({ toast: undefined });
    }
  }, [route.params?.toast, navigation]);

  const displayData = useMemo(() => {
    if (!report) {
      return null;
    }

    const aiConfidence = analytics?.aiConfidence ?? report.aiConfidence ?? 82;

    return {
      ...report,
      id: report._id || report.id,
      aiConfidence,
    };
  }, [report, analytics]);

  useEffect(() => {
    setImageFailed(false);
  }, [displayData?.photo]);

  const timelineEvents = useMemo(() => {
    if (!displayData) {
      return [{ title: 'Awaiting details', timestamp: 'Pending', status: 'pending' }];
    }

    const events = [];
    const reportedAt = displayData.reportedAt || displayData.createdAt;
    const status = displayData.status || 'Pending';

    if (reportedAt) {
      events.push({
        title: 'Report submitted',
        timestamp: formatDateTime(reportedAt),
        status: 'completed',
      });
    }

    if (status && status !== 'Pending') {
      events.push({
        title: status === 'In Progress' ? 'Investigation started' : status,
        timestamp: displayData.updatedAt ? formatDateTime(displayData.updatedAt) : 'Pending',
        status: ['Resolved', 'Cancelled'].includes(status) ? 'completed' : 'pending',
      });
    }

    if (displayData.resolvedAt) {
      events.push({
        title: 'Resolved',
        timestamp: formatDateTime(displayData.resolvedAt),
        status: 'completed',
      });
    }

    if (!events.length) {
      events.push({ title: 'Awaiting updates', timestamp: 'Pending', status: 'pending' });
    }

    return events;
  }, [displayData]);

  const handleEdit = useCallback(() => {
    if (!displayData) {
      return;
    }

    navigation.navigate('EditReport', {
      reportId: reportId || displayData._id,
      reportData: displayData,
    });
  }, [displayData, navigation, reportId]);

  const handleDelete = useCallback(() => {
    if (!displayData || !reportId) {
      Alert.alert('Unable to delete', 'Missing report information.');
      return;
    }

    Alert.alert(
      'Delete Report',
      'Are you sure you want to delete this report? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setActionLoading(true);
              await reportApi.deleteReport(reportId);
              const normalizedId = String(reportId);
              const paramsPayload = {
                refreshToken: Date.now(),
                deletedReportId: normalizedId,
                toast: {
                  title: 'Report deleted',
                  message: 'The report has been removed successfully.',
                },
              };

              navigation.navigate({
                name: 'Reports',
                params: paramsPayload,
                merge: true,
              });

              // Pop this detail screen off the stack so the user lands on the history tab.
              if (navigation.canGoBack()) {
                navigation.goBack();
              }
            } catch (error) {
              console.error('Delete error', error);
              Alert.alert('Error', error.message || 'Failed to delete report.');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  }, [displayData, navigation, reportId]);

  const handleShare = useCallback(async () => {
    if (!displayData || !reportId) {
      Alert.alert('Unable to share', 'Missing report information.');
      return;
    }

    try {
      setActionLoading(true);

      let sharePayload = null;
      try {
        const response = await reportApi.shareReport(reportId, 'link');
        sharePayload = response?.data ?? response;
      } catch (error) {
        console.warn('Share endpoint failed, falling back to local share payload.', error);
      }

      const shareText =
        sharePayload?.shareText ||
        `🚰 Water Leak Report\n\nLocation: ${displayData.location}\nUrgency: ${displayData.urgency}\nCategory: ${displayData.category}\nDescription: ${displayData.description}\n\nReport ID: ${displayData.id}`;

      const shareResult = await Share.share({
        message: shareText,
        title: `Water Leak Report - ${displayData.urgency || 'Unknown'} Priority`,
        url: sharePayload?.shareUrl,
      });

      if (shareResult.action === Share.sharedAction) {
        Alert.alert('Shared', 'Report shared successfully.');
      }
    } catch (error) {
      console.error('Share error', error);
      Alert.alert('Error', 'Failed to share report. Please try again.');
    } finally {
      setActionLoading(false);
    }
  }, [displayData, reportId]);

  const coords = useMemo(() => {
    if (!displayData?.location) {
      return getLocationCoordinates('');
    }

    return getLocationCoordinates(displayData.location);
  }, [displayData?.location]);

  const aiConfidence = displayData?.aiConfidence ?? analytics?.aiConfidence ?? 82;
  const recommendations = analytics?.recommendations || [];
  const showReportImage = useMemo(() => {
    if (!displayData?.photo || imageFailed) {
      return false;
    }

    if (Platform.OS !== 'web') {
      return true;
    }

    return /^(https?:|data:|blob:)/i.test(displayData.photo);
  }, [displayData?.photo, imageFailed]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerContainer}>
          <Text style={styles.headerTitle}>Report Details</Text>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.closeButton}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <Ionicons name="close" size={24} color="#757575" />
          </TouchableOpacity>
        </View>

        {/* Image Preview */}
        <View style={styles.imageContainer}>
          {showReportImage ? (
            <Image
              source={{ uri: displayData.photo }}
              style={styles.reportImage}
              onError={() => setImageFailed(true)}
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="image-outline" size={48} color="#9CA3AF" />
              <Text style={styles.imagePlaceholderText}>No image available</Text>
            </View>
          )}
        </View>

        {fetching && (
          <View style={styles.loadingState}>
            <ActivityIndicator size="small" color="#2979FF" />
            <Text style={styles.loadingHint}>Loading report details…</Text>
          </View>
        )}

        {!fetching && !displayData && (
          <View style={styles.loadingState}>
            <Ionicons name="alert-circle" size={28} color="#EF4444" />
            <Text style={styles.loadingHint}>Report is unavailable.</Text>
          </View>
        )}

        {/* AI Result Card */}
        <View style={styles.card}>
          <View style={styles.aiResultHeader}>
            <View style={styles.aiResultContent}>
              <CircularProgress percentage={aiConfidence} />
              <View style={styles.aiResultText}>
                <Text style={styles.aiResultTitle}>AI Analysis Result</Text>
                <Text style={styles.aiResultDescription}>
                  {analyticsLoading
                    ? 'Fetching detailed analytics…'
                    : 'Our AI model has analyzed the report and estimated the likelihood of a water leak.'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Metadata Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Report Information</Text>
          <View style={styles.metadataContainer}>
            <View style={styles.metadataRow}>
              <Text style={styles.metadataLabel}>ID:</Text>
              <Text style={styles.metadataValue}>{displayData?.id || '—'}</Text>
            </View>
            <View style={styles.metadataRow}>
              <Text style={styles.metadataLabel}>Created:</Text>
              <Text style={styles.metadataValue}>{formatDateTime(displayData?.reportedAt || displayData?.createdAt)}</Text>
            </View>
            <View style={styles.metadataRow}>
              <Text style={styles.metadataLabel}>Status:</Text>
              <Text style={styles.metadataValue}>{displayData?.status || 'Pending'}</Text>
            </View>
            <View style={styles.metadataRow}>
              <Text style={styles.metadataLabel}>Urgency:</Text>
              <View style={[styles.urgencyBadge, getUrgencyStyle(displayData?.urgency)]}>
                <Text style={styles.urgencyText}>{displayData?.urgency || 'Unknown'}</Text>
              </View>
            </View>
            <View style={styles.metadataRow}>
              <Text style={styles.metadataLabel}>Category:</Text>
              <Text style={styles.metadataValue}>{displayData?.category || '—'}</Text>
            </View>
            <View style={styles.metadataRow}>
              <Text style={styles.metadataLabel}>Location:</Text>
              <Text style={styles.metadataValue}>{displayData?.location || '—'}</Text>
            </View>
            <View style={styles.metadataRow}>
              <Text style={styles.metadataLabel}>Description:</Text>
              <Text style={styles.metadataValue}>{displayData?.description || '—'}</Text>
            </View>
            {displayData?.updatedAt && (
              <View style={styles.metadataRow}>
                <Text style={styles.metadataLabel}>Last Updated:</Text>
                <Text style={styles.metadataValue}>
                  {formatDateTime(displayData.updatedAt)}
                </Text>
              </View>
            )}
            {displayData?.resolvedAt && (
              <View style={styles.metadataRow}>
                <Text style={styles.metadataLabel}>Resolved:</Text>
                <Text style={styles.metadataValue}>{formatDateTime(displayData.resolvedAt)}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Actions</Text>
          <View style={styles.actionButtonsContainer}>
            <TouchableOpacity
              style={styles.editButton}
              onPress={handleEdit}
              disabled={actionLoading || fetching || !displayData}
            >
              <Ionicons name="pencil" size={20} color="#ffffff" />
              <Text style={styles.editButtonText}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={handleDelete}
              disabled={actionLoading || fetching || !displayData}
            >
              <Ionicons name="trash" size={20} color="#ffffff" />
              <Text style={styles.deleteButtonText}>Delete</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.shareButton}
              onPress={handleShare}
              disabled={actionLoading || fetching || !displayData}
            >
              <Ionicons name="share" size={20} color="#ffffff" />
              <Text style={styles.shareButtonText}>Share</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Google Map / Location */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Location</Text>
          <View style={styles.mapContainer}>
            {Platform.OS !== 'web' && MapView ? (
              // Native platforms - show real map
              <>
                <MapView
                  style={styles.map}
                  initialRegion={{
                    ...coords,
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01,
                  }}
                  showsUserLocation={true}
                  showsMyLocationButton={true}
                  showsCompass={true}
                  showsScale={true}
                  mapType="standard"
                >
                  <Marker
                    coordinate={coords}
                    title="Water Leak Location"
                    description={`${displayData?.description || 'Water leak'} - Urgency: ${displayData?.urgency || 'Unknown'}`}
                    pinColor="#2979FF"
                  >
                    <View style={styles.customMarker}>
                      <Ionicons name="water" size={20} color="#ffffff" />
                    </View>
                  </Marker>
                </MapView>
              </>
            ) : Platform.OS === 'web' ? (
              <View style={styles.webMapContainer}>
                {React.createElement('iframe', {
                  title: 'Water leak location map',
                  src: MAPTILER_EMBED_URL,
                  style: {
                    width: '100%',
                    height: '100%',
                    border: '0',
                    borderRadius: 12,
                  },
                  allowFullScreen: true,
                  loading: 'lazy',
                  referrerPolicy: 'no-referrer-when-downgrade',
                })}
              </View>
            ) : (
              <View style={styles.mapPlaceholder}>
                <Ionicons name="map" size={48} color="#2979FF" />
                <Text style={styles.mapPlaceholderText}>Interactive map unavailable</Text>
              </View>
            )}
            <View style={styles.locationInfo}>
              <Ionicons name="location" size={16} color="#2979FF" />
              <Text style={styles.locationText}>{displayData?.location || 'No location provided'}</Text>
              <TouchableOpacity 
                style={styles.openMapsButton}
                onPress={async () => {
                  const url = `https://www.google.com/maps/search/?api=1&query=${coords.latitude},${coords.longitude}`;
                  console.log('Opening maps with URL:', url);
                  
                  try {
                    const supported = await Linking.canOpenURL(url);
                    if (supported) {
                      await Linking.openURL(url);
                    } else {
                      Alert.alert('Error', 'Cannot open maps application');
                    }
                  } catch (error) {
                    console.error('Error opening maps:', error);
                    Alert.alert('Error', 'Failed to open maps application');
                  }
                }}
              >
                <Ionicons name="map" size={14} color="#2979FF" />
                <Text style={styles.openMapsText}>Open in Maps</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Analytics */}
        {analytics && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Insights</Text>
            <View style={styles.insightsContainer}>
              <View style={styles.insightsRow}>
                <Text style={styles.insightsLabel}>Risk Level</Text>
                <Text style={styles.insightsValue}>{analytics.riskLevel || '—'}</Text>
              </View>
              <View style={styles.insightsRow}>
                <Text style={styles.insightsLabel}>Estimated Damage</Text>
                <Text style={styles.insightsValue}>{analytics.estimatedDamage || '—'}</Text>
              </View>
              <View style={styles.insightsRow}>
                <Text style={styles.insightsLabel}>Similar Reports Nearby</Text>
                <Text style={styles.insightsValue}>{analytics.similarReportsCount ?? '0'}</Text>
              </View>
              <View style={styles.insightsRow}>
                <Text style={styles.insightsLabel}>Avg. Resolution Time</Text>
                <Text style={styles.insightsValue}>{analytics.avgResolutionTime || '—'}</Text>
              </View>
            </View>
            {!!recommendations.length && (
              <View style={styles.recommendationsContainer}>
                <Text style={styles.recommendationsTitle}>Recommended Actions</Text>
                {recommendations.map((item, index) => (
                  <View key={index} style={styles.recommendationItem}>
                    <Ionicons name="checkmark-circle" size={16} color="#2979FF" style={styles.recommendationIcon} />
                    <Text style={styles.recommendationText}>{item}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Timeline */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Timeline</Text>
          <Timeline events={timelineEvents} />
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Loading Overlay */}
      {actionLoading && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2979FF" />
            <Text style={styles.loadingText}>Processing...</Text>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

// Helper function for urgency styling
const getUrgencyStyle = (urgency) => {
  if (!urgency) {
    return { backgroundColor: '#6B7280' };
  }

  switch (urgency.toLowerCase()) {
    case 'high':
      return { backgroundColor: '#EF4444' };
    case 'medium':
      return { backgroundColor: '#F59E0B' };
    case 'low':
      return { backgroundColor: '#10B981' };
    default:
      return { backgroundColor: '#6B7280' };
  }
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#EAF2FF',
  },
  scrollView: {
    flex: 1,
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#212121',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
  },
  imageContainer: {
    marginHorizontal: 16,
    marginTop: 16,
  },
  loadingState: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  loadingHint: {
    fontSize: 14,
    color: '#475569',
  },
  reportImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#F5F7FA',
  },
  imagePlaceholder: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#F5F7FA',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderStyle: 'dashed',
  },
  imagePlaceholderText: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 8,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    margin: 16,
    padding: 20,
    ...shadowStyles.card,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 16,
  },
  aiResultHeader: {
    marginBottom: 12,
  },
  aiResultContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressContainer: {
    marginRight: 16,
  },
  progressCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#EBF4FF',
    borderWidth: 4,
    borderColor: '#2979FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2979FF',
  },
  progressLabel: {
    fontSize: 10,
    color: '#757575',
  },
  aiResultText: {
    flex: 1,
  },
  aiResultTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 4,
  },
  aiResultDescription: {
    fontSize: 14,
    color: '#757575',
    lineHeight: 20,
  },
  metadataContainer: {
    gap: 12,
  },
  metadataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metadataLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#757575',
    flex: 1,
  },
  metadataValue: {
    fontSize: 14,
    color: '#212121',
    flex: 2,
    textAlign: 'right',
  },
  urgencyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-end',
  },
  urgencyText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  insightsContainer: {
    gap: 12,
  },
  insightsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  insightsLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  insightsValue: {
    fontSize: 14,
    color: '#212121',
    fontWeight: '500',
  },
  recommendationsContainer: {
    marginTop: 16,
    gap: 12,
  },
  recommendationsTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
  },
  recommendationItem: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  recommendationIcon: {
    marginTop: 1,
  },
  recommendationText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  editButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6B7280',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  editButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  deleteButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF4444',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  deleteButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  shareButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2979FF',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  shareButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  mapContainer: {
    marginTop: 8,
  },
  map: {
    height: 200,
    borderRadius: 12,
    overflow: 'hidden',
  },
  webMapContainer: {
    height: 200,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#CBD5F5',
  },
  mapPlaceholder: {
    height: 200,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
  },
  mapPlaceholderText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#475569',
    marginTop: 8,
  },
  customMarker: {
    backgroundColor: '#2979FF',
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#ffffff',
    ...Platform.select({
      web: shadowStyles.small,
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
      },
    }),
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingHorizontal: 4,
  },
  locationText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 6,
    fontWeight: '500',
    flex: 1,
  },
  openMapsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#2979FF',
  },
  openMapsText: {
    fontSize: 12,
    color: '#2979FF',
    marginLeft: 4,
    fontWeight: '500',
  },
  timelineContainer: {
    paddingLeft: 8,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingBottom: 16,
  },
  timelineIconContainer: {
    alignItems: 'center',
    marginRight: 16,
    position: 'relative',
  },
  timelineLine: {
    width: 2,
    height: 40,
    position: 'absolute',
    top: 30,
    left: 11,
  },
  timelineContent: {
    flex: 1,
    paddingTop: 2,
  },
  timelineTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  timelineTimestamp: {
    fontSize: 14,
    color: '#757575',
  },
  bottomSpacing: {
    height: 20,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  loadingContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    minWidth: 120,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#212121',
    fontWeight: '500',
  },
});
