import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';

const today = new Date().toISOString().slice(0, 10);

import { createGoal, fetchLatestReading } from '../../services/goalApi';

export default function GoalSettingScreen({ navigation }) {
  const [description, setDescription] = useState('');
  const [target, setTarget] = useState('');
  const [deadline, setDeadline] = useState(today);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [latestReading, setLatestReading] = useState(null);
  const [loadingReading, setLoadingReading] = useState(false);

  // Load latest reading when component mounts
  useEffect(() => {
    loadLatestReading();
  }, []);

  const loadLatestReading = async () => {
    setLoadingReading(true);
    try {
      const readingData = await fetchLatestReading();
      setLatestReading(readingData?.value);
    } catch (error) {
      console.warn('Could not fetch latest reading:', error);
      setLatestReading(null);
    } finally {
      setLoadingReading(false);
    }
  };

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setDeadline(selectedDate.toISOString().slice(0, 10));
    }
  };

  // Bottom navigation is now handled globally by MainTabs

  const handleSaveGoal = async () => {
    if (!description.trim()) {
      Alert.alert('Missing details', 'Please add a goal description.');
      return;
    }

    if (!target.trim() || Number.isNaN(Number(target))) {
      Alert.alert('Invalid target', 'Enter your target water usage in litres.');
      return;
    }

    setSaving(true);
    try {
      let initialReading = latestReading;

      if (initialReading === null || initialReading === undefined) {
        try {
          const readingData = await fetchLatestReading();
          initialReading = readingData?.value ?? null;
        } catch (readingError) {
          console.warn('Could not fetch latest reading:', readingError);
        }
      }

      await createGoal({
        description: description.trim(),
        targetLiters: Number(target),
        deadline,
        initialReading,
      });
      
      setDescription('');
      setTarget('');
      setLatestReading(initialReading);

      Alert.alert('Goal saved', 'Your goal has been created successfully.', [
        {
          text: 'Great!',
          onPress: () => navigation.navigate('GoalsOverview'),
        },
      ]);
    } catch (error) {
      Alert.alert('Unable to save goal', error.message || 'Please try again later.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.contentWrapper}>
        <View style={styles.headerContainer}>
          <TouchableOpacity
            onPress={() => {
              if (navigation.canGoBack()) {
                navigation.goBack();
              } else {
                navigation.navigate('GoalsOverview');
              }
            }}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
          >
            <Ionicons
              name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'}
              size={24}
              color="#4A90E2"
            />
          </TouchableOpacity>
          
          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>Set Water Conservation Goal</Text>
            <Text style={styles.headerSubtitle}>Create a new goal to track your water usage</Text>
          </View>
          
          <View style={styles.placeholder} />
        </View>
        <View style={styles.card}>
          <Text style={styles.label}>Goal Description</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Reduce water usage to 100L/day"
            value={description}
            onChangeText={setDescription}
            placeholderTextColor="#B0BEC5"
          />
          <Text style={styles.label}>Target Value (Liters)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 100"
            value={target}
            onChangeText={setTarget}
            keyboardType="numeric"
            placeholderTextColor="#B0BEC5"
          />
          
          <Text style={styles.label}>Current Water Reading</Text>
          <View style={styles.readingDisplayRow}>
            {loadingReading ? (
              <>
                <ActivityIndicator size="small" color="#4A90E2" />
                <Text style={styles.readingText}>Loading current reading...</Text>
              </>
            ) : latestReading ? (
              <>
                <Ionicons name="water" size={20} color="#4A90E2" />
                <Text style={styles.readingText}>{latestReading} L</Text>
                <Text style={styles.readingNote}>(This will be used as your starting point)</Text>
              </>
            ) : (
              <>
                <Ionicons name="alert-circle-outline" size={20} color="#FF6B6B" />
                <Text style={styles.readingErrorText}>No reading available</Text>
                <TouchableOpacity onPress={loadLatestReading} style={styles.retryButton}>
                  <Text style={styles.retryText}>Retry</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
          
          <Text style={styles.label}>Deadline</Text>
          <TouchableOpacity style={styles.deadlineRow} onPress={() => setShowDatePicker(true)}>
            <Text style={styles.deadlineText}>{new Date(deadline).toLocaleDateString()}</Text>
            <Ionicons name="calendar-outline" size={22} color="#212121" />
          </TouchableOpacity>
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.suggestionButton}>
              <Ionicons name="sparkles-outline" size={18} color="#2979FF" />
              <Text style={styles.suggestionText}>AI Suggestions</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveButton, saving && styles.saveButtonDisabled]}
              onPress={handleSaveGoal}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons name="save-outline" size={18} color="#fff" />
                  <Text style={styles.saveButtonText}>Save Goal</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
      
      {showDatePicker && (
        <DateTimePicker
          value={new Date(deadline)}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleDateChange}
          minimumDate={new Date()}
        />
      )}
      
      {/* Global bottom tabs provided by MainTabs; no local tab bar here */}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFE',
    position: 'relative',
  },
  contentWrapper: {
    flex: 1,
    paddingBottom: 20,
  },
  bottomBarWrapper: { /* removed - using global bottom tabs */ },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F4F8',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  headerRow: {
    flex: 1,
    alignItems: 'center',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F0F7FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2C3E50',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#7B8794',
    fontWeight: '500',
  },
  placeholder: {
    width: 44,
  },
  card: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 24,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    marginTop: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#F8FAFE',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#2C3E50',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E8F2FF',
    fontWeight: '500',
  },
  deadlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFE',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E8F2FF',
  },
  deadlineText: {
    fontSize: 16,
    color: '#2C3E50',
    flex: 1,
    fontWeight: '500',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
  },
  suggestionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F7FF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8F2FF',
  },
  suggestionText: {
    color: '#4A90E2',
    fontSize: 15,
    marginLeft: 8,
    fontWeight: '600',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4A90E2',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 28,
    elevation: 3,
    shadowColor: '#4A90E2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    marginLeft: 8,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  readingDisplayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFE',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E8F2FF',
  },
  readingText: {
    fontSize: 16,
    color: '#2C3E50',
    fontWeight: '600',
    marginLeft: 8,
  },
  readingNote: {
    fontSize: 12,
    color: '#7B8794',
    marginLeft: 8,
    fontStyle: 'italic',
    flex: 1,
  },
  readingErrorText: {
    fontSize: 14,
    color: '#FF6B6B',
    marginLeft: 8,
    flex: 1,
  },
  retryButton: {
    backgroundColor: '#4A90E2',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  retryText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});
