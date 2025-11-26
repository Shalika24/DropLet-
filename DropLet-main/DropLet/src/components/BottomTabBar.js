import React from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const BottomTabBar = ({ activeTab, onChangeTab }) => {
  const tabs = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: 'home-outline',
      activeIcon: 'home',
    },
    {
      id: 'setGoal',
      label: 'Set Goal',
      icon: 'water-outline',
      activeIcon: 'water',
    },
    {
      id: 'timeline',
      label: 'Timeline',
      icon: 'stats-chart-outline',
      activeIcon: 'stats-chart',
    },
    {
      id: 'waterScanner',
      label: 'Scan',
      icon: 'camera-outline',
      activeIcon: 'camera',
    },
    {
      id: 'report',
      label: 'Report',
      icon: 'document-text-outline',
      activeIcon: 'document-text',
    },
  ];

  return (
    <View style={styles.container}>
      {tabs.map((tab) => (
        <TouchableOpacity
          key={tab.id}
          style={styles.tabButton}
          onPress={() => onChangeTab(tab.id)}
        >
          <Ionicons
            name={activeTab === tab.id ? tab.activeIcon : tab.icon}
            size={24}
            color={activeTab === tab.id ? '#2979FF' : '#757575'}
          />
          <Text
            style={[
              styles.tabLabel,
              { color: activeTab === tab.id ? '#2979FF' : '#757575' },
            ]}
          >
            {tab.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    elevation: 8,
    boxShadow: '0px -2px 4px rgba(0, 0, 0, 0.1)',
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  tabLabel: {
    fontSize: 12,
    marginTop: 4,
  },
});

export default BottomTabBar;