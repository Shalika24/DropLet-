import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const GoalCard = ({ title, progress, deadline }) => {
  return (
    <View style={styles.goalCard}>
      <Text style={styles.goalTitle}>{title}</Text>
      <View style={styles.progressBarBackground}>
        <View 
          style={[
            styles.progressBarFill, 
            { width: `${progress}%` }
          ]} 
        />
      </View>
      <View style={styles.goalFooter}>
        <Text style={styles.progressText}>{progress}% Complete</Text>
        <Text style={styles.deadlineText}>Deadline: {deadline}</Text>
      </View>
    </View>
  );
};

const YourGoals = () => {
  // Example goals data
  const goals = [
    {
      id: 1,
      title: 'Reduce water usage to 100L/day',
      progress: 50,
      deadline: '12/31/2023',
    },
    // Additional goals would go here
  ];

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Your Goals</Text>
        <TouchableOpacity 
          style={styles.addButton}
          onPress={() => console.log('Add goal pressed')}
        >
          <Ionicons name="add" size={18} color="#2979FF" />
          <Text style={styles.addButtonText}>Add Goal</Text>
        </TouchableOpacity>
      </View>

      {goals.map(goal => (
        <GoalCard 
          key={goal.id}
          title={goal.title}
          progress={goal.progress}
          deadline={goal.deadline}
        />
      ))}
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
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addButtonText: {
    color: '#2979FF',
    marginLeft: 4,
    fontSize: 14,
    fontWeight: '500',
  },
  goalCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    elevation: 1,
    boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.1)',
  },
  goalTitle: {
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 12,
    color: '#212121',
  },
  progressBarBackground: {
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    marginBottom: 8,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#2979FF',
    borderRadius: 4,
  },
  goalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressText: {
    fontSize: 12,
    color: '#757575',
  },
  deadlineText: {
    fontSize: 12,
    color: '#757575',
  },
});

export default YourGoals;