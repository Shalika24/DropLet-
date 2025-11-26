import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const DashboardHeader = ({ name, usage, limit, progressPercent }) => {
  return (
    <View style={styles.headerCard}>
      <View style={styles.welcomeContainer}>
        <Text style={styles.welcomeText}>Welcome, {name}!</Text>
        <Text style={styles.subText}>Let's save water together</Text>
      </View>
      
      <View style={styles.usageContainer}>
        <Text style={styles.usageLabel}>Today's Usage</Text>
        <View style={styles.usageValueContainer}>
          <Text style={styles.usageValue}>{usage}L</Text>
          <Text style={styles.usageLimit}> /{limit}L</Text>
        </View>
      </View>
      
      <View style={styles.progressContainer}>
        <View style={styles.progressLabelContainer}>
          <Text style={styles.progressLabel}>Daily Goal Progress</Text>
          <Text style={styles.progressPercent}>{progressPercent}%</Text>
        </View>
        <View style={styles.progressBarBackground}>
          <View 
            style={[
              styles.progressBarFill, 
              { width: `${progressPercent}%` }
            ]} 
          />
        </View>
      </View>
      
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Ionicons name="water-outline" size={22} color="#fff" style={styles.statIcon} />
          <Text style={styles.statText}>50L saved</Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="trophy-outline" size={22} color="#fff" style={styles.statIcon} />
          <Text style={styles.statText}>5 day streak</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  headerCard: {
    backgroundColor: '#2979FF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  welcomeContainer: {
    marginBottom: 12,
  },
  welcomeText: {
    color: 'white',
    fontSize: 22,
    fontWeight: '700',
  },
  subText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
  },
  usageContainer: {
    position: 'absolute',
    top: 20,
    right: 20,
    alignItems: 'flex-end',
  },
  usageLabel: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    marginBottom: 4,
  },
  usageValueContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  usageValue: {
    color: 'white',
    fontSize: 24,
    fontWeight: '700',
  },
  usageLimit: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
  },
  progressContainer: {
    marginTop: 16,
  },
  progressLabelContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressLabel: {
    color: 'white',
    fontSize: 14,
  },
  progressPercent: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  progressBarBackground: {
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 4,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: 'white',
    borderRadius: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    marginTop: 16,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statIcon: {
    marginRight: 8,
  },
  statText: {
    color: 'white',
    fontSize: 14,
  },
});

export default DashboardHeader;