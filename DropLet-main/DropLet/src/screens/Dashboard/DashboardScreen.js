import React from 'react';
import { 
  View, 
  StyleSheet, 
  ScrollView, 
  StatusBar, 
  TouchableOpacity,
  Text
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import DashboardHeader from '../../components/dashboard/DashboardHeader';
import QuickActions from '../../components/dashboard/QuickActions';
import GoalProgress from '../../components/dashboard/GoalProgress';
import YourGoals from '../../components/dashboard/YourGoals';
import WaterSavingTip from '../../components/dashboard/WaterSavingTip';
import DailyQuote from '../../components/dashboard/DailyQuote';
// Removed custom BottomTabBar in favor of global MainTabs

const DashboardScreen = ({ navigation }) => {
  
  const userInfo = {
    name: "Alex",
    todayUsage: 85,
    usageLimit: 100,
    dailyProgress: 85,
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F7FA" />
      <View style={styles.contentWrapper}>
        {/* App Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.menuButton}>
            <Ionicons name="menu" size={24} color="#212121" />
          </TouchableOpacity>

          <View style={styles.logoContainer}>
            <Ionicons name="water" size={24} color="#2979FF" />
            <Text style={styles.appTitle}>DropLet</Text>
          </View>

          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.notificationButton}>
              <Ionicons name="notifications-outline" size={24} color="#212121" />
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationCount}>2</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.avatarButton}>
              <View style={styles.avatar}>
                <Ionicons name="person" size={18} color="#757575" />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Today's Water Tip (AI) */}
          <DailyQuote usage={userInfo.todayUsage} />

          {/* Dashboard Header with Usage Stats */}
          <DashboardHeader
            name={userInfo.name}
            usage={userInfo.todayUsage}
            limit={userInfo.usageLimit}
            progressPercent={userInfo.dailyProgress}
          />

          {/* Quick Actions */}
          <QuickActions
            onSetGoalsPress={() => navigation.navigate('GoalsOverview')}
            onTrackUsagePress={() => navigation.navigate('WaterScanner')}
          />

          {/* Goal Progress */}
          <GoalProgress />

          {/* Your Goals */}
          <YourGoals />

          {/* Water Saving Tip */}
          <WaterSavingTip />
        </ScrollView>
      </View>

      {/* Floating Action Button */}
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('Set Goal', { screen: 'SetGoal' })}>
        <Ionicons name="add" size={24} color="white" />
      </TouchableOpacity>

      {/* Bottom navigation is handled by MainTabs */}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  contentWrapper: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    elevation: 1,
  },
  menuButton: {
    padding: 8,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  appTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212121',
    marginLeft: 6,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  notificationButton: {
    padding: 8,
    marginRight: 8,
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: '#F44336',
    width: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationCount: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  avatarButton: {
    padding: 4,
  },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 120,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 90, // adjust as needed depending on tab bar height
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2979FF',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    boxShadow: '0px 2px 3px rgba(0, 0, 0, 0.3)',
  },
  bottomBarWrapper: {
    // removed
  },
});

export default DashboardScreen;