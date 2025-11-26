import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import AnimatedPressable from '../../components/tracking/AnimatedPressable';
import axios from 'axios';
import Toast from 'react-native-toast-message';
import HeaderBar from '../../components/HeaderBar';
import { getApiRoot } from '../../services/goalApi';

const COLORS = {
  primary: '#1976D2',
  primaryDark: '#0D47A1',
  bg: '#F7F7F7',
  panel: '#FFFFFF',
  border: '#B6C7E5',
  subtle: '#E3EAFD',
  text: '#222',
  gray: '#666',
  danger: '#E53935',
  success: '#4CAF50'
};

const API_URL = `${getApiRoot()}/readings`;

const UpdateReadingScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { readingId } = route.params || {};

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currentReading, setCurrentReading] = useState(null);
  const [newValue, setNewValue] = useState('');

  useEffect(() => {
    fetchReading();
  }, [readingId]);

  const fetchReading = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/${readingId}`);
      const reading = res?.data?.data ?? res?.data;
      setCurrentReading(reading);
      setNewValue(String(reading.value));
    } catch (e) {
      Toast.show({ type: 'error', text1: 'Failed to load reading' });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!newValue) {
      Alert.alert('Validation', 'Please enter a meter reading value.');
      return;
    }
    setSaving(true);
    try {
      const payload = { value: newValue };
      const res = await axios.put(`${API_URL}/${readingId}`, payload);

      if (res.status === 200) {
        Toast.show({ type: 'success', text1: 'Updated successfully!', text2: 'Water reading has been updated.' });
        navigation.navigate('Analysis', { updated: true });
      }
    } catch (e) {
      console.log(e.response?.data || e.message);
      Toast.show({ type: 'error', text1: 'Failed to update reading' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <HeaderBar title="Update Meter Reading" navigation={navigation} />

      {/* Current Reading Card */}
      <Text style={styles.label}>Current Reading</Text>
      <View style={styles.currentCard}>
        <View style={styles.currentIconWrap}>
          <Ionicons name="water" size={28} color={COLORS.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.currentValue}>{currentReading?.value}</Text>
          <Text style={styles.currentDate}>{currentReading?.date}</Text>
        </View>
      </View>

      {/* Update Input */}
      <Text style={[styles.label, { marginTop: 26 }]}>Update Reading</Text>
      <TextInput
        style={styles.input}
        keyboardType="numeric"
        placeholder="Enter meter reading"
        placeholderTextColor="#888"
        value={newValue}
        onChangeText={setNewValue}
      />

      {/* Actions */}
      <View style={styles.actionsRow}>
        <AnimatedPressable style={styles.cancelBtn} onPress={() => navigation.navigate('Analysis')} disabled={saving}>
          <Text style={styles.cancelText}>Cancel</Text>
        </AnimatedPressable>
        <AnimatedPressable style={styles.saveBtn} onPress={handleSave} disabled={saving}>
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>Save</Text>}
        </AnimatedPressable>
      </View>

      <Toast />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingHorizontal: 24, paddingTop: 40 },
  title: { fontSize: 24, fontWeight: 'bold', alignSelf: 'center', color: COLORS.primary, marginBottom: 30 },
  label: { fontSize: 14, fontWeight: '500', color: COLORS.text, marginBottom: 10 },
  currentCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, padding: 16 },
  currentIconWrap: { backgroundColor: COLORS.subtle, height: 46, width: 46, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  currentValue: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  currentDate: { fontSize: 12, color: '#666', marginTop: 2 },
  input: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15 },
  actionsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 50, marginBottom: 30 },
  cancelBtn: { backgroundColor: '#C7C7C7', paddingVertical: 12, paddingHorizontal: 40, borderRadius: 10 },
  cancelText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  saveBtn: { backgroundColor: COLORS.primary, paddingVertical: 12, paddingHorizontal: 50, borderRadius: 10, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  saveText: { color: '#fff', fontSize: 15, fontWeight: '600' }
});

export default UpdateReadingScreen;
