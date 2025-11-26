import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
// import HomeScreen from '../screens/HomeScreen';
import DashboardScreen from '../screens/Dashboard/DashboardScreen';
import GoalsOverviewScreen from '../screens/Goals/GoalsOverviewScreen';
import GoalSettingScreen from '../screens/Goals/GoalSettingScreen';
import EditGoalScreen from '../screens/Goals/EditGoalScreen';
import GoalProgressChart from '../screens/Goals/GoalProgressChart';
import TimelineScreen from '../screens/TimelineScreen';
import ReportScreen from '../screens/Report/ReportLeakScreen';
import ReportsScreen from '../screens/Report/ReportsScreen';
import ReportSubmittedScreen from '../screens/Report/ReportSubmittedScreen';
import ReportDetailsScreen from '../screens/Report/Reportdetails';
import EditReportScreen from '../screens/Report/EditReportScreen';
import SelectLocationScreen from '../screens/Report/SelectLocationScreen';
import WaterScannerScreen from '../screens/Tracking/WaterScannerScreen';
import AnalysisScreen from '../screens/Tracking/AnalysisScreen';
import UpdateReadingScreen from '../screens/Tracking/UpdateReadingScreen';
import DeleteReadingScreen from '../screens/Tracking/DeleteReadingScreen';
import MainTabs from './MainTabs';


const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="MainTabs" screenOptions={{ headerShown: false }}>
        <Stack.Screen name="MainTabs" component={MainTabs} />
        {/* Keep individual screens for deep links and pushes from tabs */}
        <Stack.Screen name="Dashboard" component={DashboardScreen} />
        <Stack.Screen name="GoalsOverview" component={GoalsOverviewScreen} />
        <Stack.Screen name="SetGoal" component={GoalSettingScreen} />
        <Stack.Screen name="EditGoal" component={EditGoalScreen} />
        <Stack.Screen name="GoalProgressChart" component={GoalProgressChart} />
        <Stack.Screen name="Timeline" component={TimelineScreen} />
        <Stack.Screen name="Reports" component={ReportsScreen} />
        <Stack.Screen name="Report" component={ReportScreen} />
        <Stack.Screen name="ReportSubmitted" component={ReportSubmittedScreen} />
        <Stack.Screen name="ReportDetails" component={ReportDetailsScreen} />
        <Stack.Screen name="EditReport" component={EditReportScreen} />
  <Stack.Screen name="SelectLocation" component={SelectLocationScreen} />
        {/* <Stack.Screen name="Home" component={HomeScreen} /> */}
        <Stack.Screen name="WaterScanner" component={WaterScannerScreen} />
        <Stack.Screen name="Analysis" component={AnalysisScreen} />
        <Stack.Screen name="UpdateReading" component={UpdateReadingScreen} />
        <Stack.Screen name="DeleteReading" component={DeleteReadingScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
