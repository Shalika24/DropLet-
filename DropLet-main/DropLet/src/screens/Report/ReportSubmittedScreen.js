import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export default function ReportSubmittedScreen({ navigation, route }) {
  const reportData = route.params?.reportData || {};

  const handleViewReport = () => {
    // Format the report data properly before navigation
    const formattedReport = {
      ...reportData,
      id: reportData.id || 'report_' + Date.now(),
      _id: reportData._id || 'report_' + Date.now(),
      date: new Date().toISOString().split('T')[0], // Format: YYYY-MM-DD
      image: reportData.photo, // Map photo to image for consistency
    };
    
    // Navigate directly to Reports with the new report data
    navigation.navigate('Reports', { newReport: formattedReport });
  };

  const handleReturnHome = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'Dashboard' }],
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.headerContainer}>
          <View style={styles.headerRow}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backButton}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
            >
              <Ionicons name="arrow-back" size={20} color="#2979FF" />
            </TouchableOpacity>
          </View>
          <Text style={styles.headerTitle}>Report Sent</Text>
        </View>

        {/* Main Content */}
        <View style={styles.contentContainer}>
          {/* Success Circle with Checkmark */}
          <View style={styles.successCircle}>
            <Ionicons name="checkmark" size={60} color="#ffffff" />
          </View>

          {/* Title */}
          <Text style={styles.title}>Report Submitted</Text>

          {/* Subtitle */}
          <Text style={styles.subtitle}>
            Your report has been successfully submitted. You can view the report details or return to the home screen.
          </Text>

          {/* Buttons */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={styles.viewReportButton}
              onPress={handleViewReport}
              accessibilityRole="button"
              accessibilityLabel="View report details"
            >
              <Text style={styles.viewReportButtonText}>View Report</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.returnHomeButton}
              onPress={handleReturnHome}
              accessibilityRole="button"
              accessibilityLabel="Return to home screen"
            >
              <Text style={styles.returnHomeButtonText}>Return Home</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#EAF2FF',
  },
  container: {
    flex: 1,
  },
  headerContainer: {
    paddingTop: 24,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(41, 121, 255, 0.08)',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2979FF',
    marginBottom: 4,
  },
  contentContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingBottom: 80, // Space for better centering
  },
  successCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
    elevation: 8,
    boxShadow: '0px 4px 8px rgba(59, 130, 246, 0.3)',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#212121',
    textAlign: 'center',
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 16,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 48,
    paddingHorizontal: 8,
  },
  buttonContainer: {
    width: '100%',
    gap: 16,
  },
  viewReportButton: {
    backgroundColor: '#2979FF',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
    elevation: 2,
    boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.1)',
  },
  viewReportButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  returnHomeButton: {
    backgroundColor: '#4B5563',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    elevation: 2,
    boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.1)',
  },
  returnHomeButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
