import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const GoalProgress = () => {
  // Example progress data
  const overallProgress = 50;
  const milestone = {
    reached: true,
    text: '50% Goal Milestone Reached!',
    description: 'You\'re halfway to your target'
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Goal Progress</Text>
        <TouchableOpacity 
          style={styles.detailsButton}
          onPress={() => console.log('View details pressed')}
        >
          <Text style={styles.detailsButtonText}>View Details</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.overallProgressContainer}>
        <View style={styles.progressLabelRow}>
          <Text style={styles.progressLabel}>Overall Progress</Text>
          <View style={styles.percentBadge}>
            <Text style={styles.percentText}>{overallProgress}%</Text>
          </View>
        </View>
        <View style={styles.progressBarBackground}>
          <View 
            style={[
              styles.progressBarFill, 
              { width: `${overallProgress}%` }
            ]} 
          />
        </View>
      </View>

      {milestone.reached && (
        <View style={styles.milestoneCard}>
          <View style={styles.milestoneIconContainer}>
            <Ionicons name="trophy" size={20} color="#4CAF50" />
          </View>
          <View style={styles.milestoneTextContainer}>
            <Text style={styles.milestoneTitle}>{milestone.text}</Text>
            <Text style={styles.milestoneDescription}>{milestone.description}</Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212121',
  },
  detailsButton: {
    padding: 4,
  },
  detailsButtonText: {
    color: '#2979FF',
    fontSize: 14,
  },
  overallProgressContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    elevation: 1,
    boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.1)',
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  progressLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#212121',
  },
  percentBadge: {
    backgroundColor: 'rgba(41, 121, 255, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 12,
  },
  percentText: {
    color: '#2979FF',
    fontWeight: '600',
    fontSize: 14,
  },
  progressBarBackground: {
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#2979FF',
    borderRadius: 4,
  },
  milestoneCard: {
    backgroundColor: '#F1F8E9',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  milestoneIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  milestoneTextContainer: {
    flex: 1,
  },
  milestoneTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2E7D32',
    marginBottom: 4,
  },
  milestoneDescription: {
    fontSize: 13,
    color: '#388E3C',
  },
});

export default GoalProgress;