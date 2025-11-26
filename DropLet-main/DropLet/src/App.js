import React from 'react';
import { StatusBar } from 'expo-status-bar';
import AppNavigator from './navigation/AppNavigator';
import Toast from 'react-native-toast-message';

export default function App() {
  return (
    <>
      <StatusBar style="auto" />
      <AppNavigator />
      <Toast />
    </>
  );
}
