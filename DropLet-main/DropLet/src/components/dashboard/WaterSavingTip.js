import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const WaterSavingTip = () => {
  // Example tip data
  const tip = {
    message: "Keep up the great work!",
    description: "You're on track to save 20% more water this week compared to last week.",
    hasTip: true,
    tipText: "New water-saving tip available"
  };

  return (
    <View style={styles.container}>
      <View style={styles.tipCard}>
        <View style={styles.tipContentContainer}>
          <Text style={styles.tipMessage}>{tip.message}</Text>
          <Text style={styles.tipDescription}>{tip.description}</Text>
          
          {tip.hasTip && (
            <View style={styles.newTipContainer}>
              <Ionicons 
                name="water-outline" 
                size={16} 
                color="#2979FF" 
                style={styles.tipIcon} 
              />
              <Text style={styles.newTipText}>{tip.tipText}</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  tipCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
    elevation: 1,
    boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.1)',
  },
  tipContentContainer: {
    flex: 1,
  },
  tipMessage: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 4,
  },
  tipDescription: {
    fontSize: 14,
    color: '#616161',
    marginBottom: 12,
  },
  newTipContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tipIcon: {
    marginRight: 6,
  },
  newTipText: {
    fontSize: 14,
    color: '#2979FF',
    fontWeight: '500',
  }
});

export default WaterSavingTip;