import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import Constants from 'expo-constants';

let Notifications;
try {
  // try dynamic import so app doesn't crash if library missing
  Notifications = require('expo-notifications');
} catch (e) {
  Notifications = null;
}

const envApi =
  // Expo SDK 49+ exposes env via process.env
  process.env.EXPO_PUBLIC_API_URL ||
  // Expo SDK 48/49 extra config
  Constants.expoConfig?.extra?.apiUrl ||
  Constants.manifest?.extra?.apiUrl ||
  null;

const DEFAULT_API_BASE = envApi || (Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000');

async function scheduleDailyNotification(message) {
  if (!Notifications) return;
  try {
    const permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted && !permission.allow) return;

    // cancel previous notifications with our identifier
    await Notifications.cancelAllScheduledNotificationsAsync();

    const trigger = new Date();
    trigger.setHours(20, 0, 0); // default 8:00 PM local time
    if (trigger <= new Date()) {
      // if time already passed today, schedule for tomorrow
      trigger.setDate(trigger.getDate() + 1);
    }

    await Notifications.scheduleNotificationAsync({
      content: { title: 'Daily Water Tip', body: message },
      trigger,
    });
  } catch (err) {
    // ignore scheduling errors
    console.warn('Notification schedule failed', err?.message ?? err);
  }
}

const DailyQuote = ({ usage }) => {
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isActive = true;

    async function fetchQuote() {
      setLoading(true);
      try {
        const url = `${DEFAULT_API_BASE.replace(/\/$/, '')}/api/quotes/daily`;
        const opts = usage != null ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usage }) } : {};
        const res = await fetch(url, opts);
        let data;
        try {
          data = await res.json();
        } catch {
          data = {};
        }
        if (!isActive) return;
        setQuote(data.quote || data?.message || 'Save water — every drop counts.');
        setLoading(false);

        if (data.quote) {
          scheduleDailyNotification(data.quote);
        }
      } catch (err) {
        console.warn('Failed to fetch daily quote', err?.message ?? err);
        if (isActive) {
          setQuote('Save water — every drop counts.');
          setLoading(false);
        }
      }
    }

    fetchQuote();

    return () => { isActive = false; };
  }, [usage]);

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Today's Water Tip</Text>
        <Text style={styles.quote}>{quote}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    elevation: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 8,
  },
  quote: {
    fontSize: 14,
    color: '#424242',
  }
});

export default DailyQuote;
