import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import AnimatedPressable from './AnimatedPressable';

/*
  TrackingTabs
  Props: active ("reading" | "analytics"), onChange(optional)
  - Handles navigation to WaterScanner (reading) and Analysis (analytics)
  - Syncs highlight using route params { selectedTab }
*/

const COLORS = {
  primary: '#1976D2',
  primaryDark: '#0D47A1',
};

const TrackingTabs = ({ active, onChange }) => {
  const navigation = useNavigation();
  const route = useRoute();
  // Derive current tab: param > route name heuristic > default
  const paramTab = route.params?.selectedTab;
  const inferredFromRoute = route.name === 'Analysis' ? 'analytics' : (route.name === 'WaterScanner' ? 'reading' : undefined);
  const current = paramTab || active || inferredFromRoute || 'reading';

  // Ensure route params reflect current tab so downstream screens can pick it up when coming back
  useEffect(() => {
    if ((route.name === 'Analysis' || route.name === 'WaterScanner') && route.params?.selectedTab !== current) {
      navigation.setParams({ selectedTab: current });
    }
  }, [current, route.name]);

  const go = (tab) => {
    onChange && onChange(tab);
    if (tab === 'reading') {
      navigation.navigate('WaterScanner', { selectedTab: 'reading' });
    } else {
      navigation.navigate('Analysis', { selectedTab: 'analytics' });
    }
  };

  return (
    <View style={styles.tabsContainer}>
      <AnimatedPressable
        style={[styles.tab, current === 'reading' ? styles.activeTab : styles.inactiveTab]}
        onPress={() => go('reading')}
      >
        <View style={styles.tabContent}>
          <Ionicons name="water" size={28} color="#fff" />
          <Text style={styles.tabText}>New Reading</Text>
        </View>
      </AnimatedPressable>
      <AnimatedPressable
        style={[styles.tab, current === 'analytics' ? styles.activeTab : styles.inactiveTab]}
        onPress={() => go('analytics')}
      >
        <View style={styles.tabContent}>
            <Ionicons name="analytics" size={28} color="#fff" />
            <Text style={styles.tabText}>Analytics</Text>
        </View>
      </AnimatedPressable>
    </View>
  );
};

const styles = StyleSheet.create({
  tabsContainer: { flexDirection: 'row', borderRadius: 12, height: 100, overflow: 'hidden', marginBottom: 20 },
  tab: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  activeTab: { backgroundColor: COLORS.primaryDark },
  inactiveTab: { backgroundColor: COLORS.primary },
  tabContent: { alignItems: 'center', justifyContent: 'center' },
  tabText: { marginTop: 6, fontSize: 14, fontWeight: '500', color: '#fff' },
});

export default TrackingTabs;
