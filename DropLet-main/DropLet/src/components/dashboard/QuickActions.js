import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

const QuickActions = ({ onSetGoalsPress, onTrackUsagePress }) => {
  const navigation = useNavigation();
  const actions = [
    {
      id: 1,
      title: 'Track Usage',
      subtext: 'Log your water usage',
      icon: 'water-outline',
      iconColor: '#2979FF',
      iconBgColor: 'rgba(41, 121, 255, 0.1)',
  onPress: () => (onTrackUsagePress ? onTrackUsagePress() : navigation.navigate('Scan')),
    },
    {
      id: 2,
      title: 'Set Goals',
      subtext: 'Create conservation goals',
      icon: 'trophy-outline',
      iconColor: '#00C853',
      iconBgColor: 'rgba(0, 200, 83, 0.1)',
  onPress: () => (onSetGoalsPress ? onSetGoalsPress() : navigation.navigate('Set Goal')),
    },
    {
      id: 3,
      title: 'Report Issue',
      subtext: 'Report leaks or problems',
      icon: 'warning-outline',
      iconColor: '#FF9800',
      iconBgColor: 'rgba(255, 152, 0, 0.1)',
      onPress: () => navigation.navigate('Reports'),
    },
    {
      id: 4,
      title: 'Leaderboard',
      subtext: 'See community rankings',
      icon: 'trophy-outline',
      iconColor: '#9C27B0',
      iconBgColor: 'rgba(156, 39, 176, 0.1)',
      onPress: () => console.log('Leaderboard pressed'),
    },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.actionsGrid}>
        {actions.map(action => (
          <TouchableOpacity 
            key={action.id} 
            style={styles.actionCard}
            onPress={action.onPress}
          >
            <View 
              style={[
                styles.iconContainer, 
                { backgroundColor: action.iconBgColor }
              ]}
            >
              <Ionicons 
                name={action.icon} 
                size={24} 
                color={action.iconColor} 
              />
            </View>
            <Text style={styles.actionTitle}>{action.title}</Text>
            <Text style={styles.actionSubtext}>{action.subtext}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    color: '#212121',
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionCard: {
    width: '48%',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    elevation: 1,
    boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.1)',
    alignItems: 'center',
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    color: '#212121',
  },
  actionSubtext: {
    fontSize: 12,
    color: '#757575',
  },
});

export default QuickActions;