import React, { useCallback, useEffect, useState } from 'react';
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

import BottomTabBar from '../../components/BottomTabBar';
import { fetchGoalById, updateGoal } from '../../services/goalApi';

const today = new Date().toISOString().slice(0, 10);

export default function EditGoalScreen({ navigation, route }) {
  const { goalId } = route.params;
  const [description, setDescription] = useState('');
  const [target, setTarget] = useState('');
  const [deadline, setDeadline] = useState(today);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [activeTab, setActiveTab] = useState('setGoal');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadGoal = useCallback(async () => {
    try {
      const goal = await fetchGoalById(goalId);
      if (goal) {
        setDescription(goal.description || '');
        setTarget(String(goal.targetLiters || ''));
        setDeadline(goal.deadline ? goal.deadline.slice(0, 10) : today);
      }
    } catch (error) {
      Alert.alert('Load Error', error.message || 'Could not load goal details.');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  }, [goalId, navigation]);

  useEffect(() => {
    loadGoal();
  }, [loadGoal]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    if (tabId === 'dashboard') {
      navigation.navigate('Dashboard');
    } else if (tabId === 'setGoal') {
      navigation.navigate('GoalsOverview');
    } else if (tabId === 'timeline') {
      navigation.navigate('Timeline');
    } else if (tabId === 'waterScanner') {
      navigation.navigate('WaterScanner');
    } else if (tabId === 'report') {
      navigation.navigate('Report');
    }
  };

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setDeadline(selectedDate.toISOString().slice(0, 10));
    }
  };

  const handleUpdateGoal = async () => {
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
      await updateGoal(goalId, {
        description: description.trim(),
        targetLiters: Number(target),
        deadline,
      });

      Alert.alert('Goal updated', 'Your changes have been saved successfully.', [
        {
          text: 'Great!',
          onPress: () => navigation.navigate('GoalsOverview'),
        },
      ]);
    } catch (error) {
      Alert.alert('Update failed', error.message || 'Please try again later.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2979FF" />
          <Text style={styles.loadingText}>Loading goal...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.contentWrapper}>
        <View style={styles.headerContainer}>
          <View style={styles.headerRow}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backButton}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
            >
              <Ionicons
                name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'}
                size={24}
                color="#2979FF"
              />
            </TouchableOpacity>
          </View>
          <Text style={styles.headerTitle}>Edit Water Conservation Goal</Text>
          <Text style={styles.headerSubtitle}>Update your goal details and progress</Text>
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

          <Text style={styles.label}>Deadline</Text>
          <TouchableOpacity style={styles.deadlineRow} onPress={() => setShowDatePicker(true)}>
            <Text style={styles.deadlineText}>{new Date(deadline).toLocaleDateString()}</Text>
            <Ionicons name="calendar-outline" size={22} color="#212121" />
          </TouchableOpacity>

          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveButton, saving && styles.saveButtonDisabled]}
              onPress={handleUpdateGoal}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons name="checkmark-outline" size={18} color="#fff" />
                  <Text style={styles.saveButtonText}>Update Goal</Text>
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
      
      <View style={styles.bottomBarWrapper}>
        <BottomTabBar activeTab={activeTab} onChangeTab={handleTabChange} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#EAF2FF',
    position: 'relative',
  },
  contentWrapper: {
    flex: 1,
    paddingBottom: 70,
  },
  bottomBarWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#757575',
  },
  headerContainer: {
    paddingTop: 24,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(41, 121, 255, 0.08)',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2979FF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 15,
    color: '#757575',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    margin: 16,
    padding: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#212121',
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#F5F7FA',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    color: '#212121',
    marginBottom: 8,
  },
  deadlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F7FA',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  deadlineText: {
    fontSize: 15,
    color: '#212121',
    flex: 1,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    backgroundColor: '#F5F7FA',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#757575',
    fontSize: 15,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2979FF',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 15,
    marginLeft: 8,
    fontWeight: '600',
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
});