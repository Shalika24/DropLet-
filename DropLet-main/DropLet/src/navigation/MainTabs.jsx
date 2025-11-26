import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import DashboardScreen from '../screens/Dashboard/DashboardScreen';
import GoalsOverviewScreen from '../screens/Goals/GoalsOverviewScreen';
import GoalSettingScreen from '../screens/Goals/GoalSettingScreen';
import EditGoalScreen from '../screens/Goals/EditGoalScreen';
import GoalProgressChart from '../screens/Goals/GoalProgressChart';
import TimelineScreen from '../screens/TimelineScreen';
import WaterScannerScreen from '../screens/Tracking/WaterScannerScreen';
import AnalysisScreen from '../screens/Tracking/AnalysisScreen';
import UpdateReadingScreen from '../screens/Tracking/UpdateReadingScreen';
import DeleteReadingScreen from '../screens/Tracking/DeleteReadingScreen';
import ReportsScreen from '../screens/Report/ReportsScreen';
import ReportScreen from '../screens/Report/ReportLeakScreen';
import ReportSubmittedScreen from '../screens/Report/ReportSubmittedScreen';
import ReportDetailsScreen from '../screens/Report/Reportdetails';
import EditReportScreen from '../screens/Report/EditReportScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function TabIcon({ name, color, size }) {
  return <Ionicons name={name} color={color} size={size} />;
}

function DashboardStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="DashboardHome" component={DashboardScreen} />
    </Stack.Navigator>
  );
}

function GoalsStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="GoalsOverview" component={GoalsOverviewScreen} />
      <Stack.Screen name="SetGoal" component={GoalSettingScreen} />
      <Stack.Screen name="EditGoal" component={EditGoalScreen} />
      <Stack.Screen name="GoalProgressChart" component={GoalProgressChart} />
    </Stack.Navigator>
  );
}

function TimelineStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="TimelineHome" component={TimelineScreen} />
    </Stack.Navigator>
  );
}

function ScanStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="WaterScanner" component={WaterScannerScreen} />
      <Stack.Screen name="Analysis" component={AnalysisScreen} />
      <Stack.Screen name="UpdateReading" component={UpdateReadingScreen} />
      <Stack.Screen name="DeleteReading" component={DeleteReadingScreen} />
    </Stack.Navigator>
  );
}

function ReportsStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ReportsHome" component={ReportsScreen} />
      <Stack.Screen name="Report" component={ReportScreen} />
      <Stack.Screen name="ReportSubmitted" component={ReportSubmittedScreen} />
      <Stack.Screen name="ReportDetails" component={ReportDetailsScreen} />
      <Stack.Screen name="EditReport" component={EditReportScreen} />
    </Stack.Navigator>
  );
}

export default function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#2979FF',
        tabBarInactiveTintColor: '#757575',
        tabBarStyle: { backgroundColor: 'white', borderTopColor: '#E0E0E0', borderTopWidth: 1 },
        tabBarIcon: ({ color, size, focused }) => {
          let iconName = 'home-outline';
          switch (route.name) {
            case 'Dashboard':
              iconName = focused ? 'home' : 'home-outline';
              break;
            case 'Set Goal':
              iconName = focused ? 'water' : 'water-outline';
              break;
            case 'Timeline':
              iconName = focused ? 'stats-chart' : 'stats-chart-outline';
              break;
            case 'Scan':
              iconName = focused ? 'camera' : 'camera-outline';
              break;
            case 'Reports':
              iconName = focused ? 'document-text' : 'document-text-outline';
              break;
          }
          return <TabIcon name={iconName} color={color} size={size} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardStack} />
      <Tab.Screen name="Set Goal" component={GoalsStack} />
      <Tab.Screen name="Timeline" component={TimelineStack} />
      <Tab.Screen name="Scan" component={ScanStack} />
      <Tab.Screen name="Reports" component={ReportsStack} />
    </Tab.Navigator>
  );
}
