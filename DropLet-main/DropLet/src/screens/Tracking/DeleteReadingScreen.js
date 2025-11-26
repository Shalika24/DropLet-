import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import AnimatedPressable from '../../components/tracking/AnimatedPressable';
import Toast from 'react-native-toast-message';
import HeaderBar from '../../components/HeaderBar';
import axios from 'axios';
import { getApiRoot } from '../../services/goalApi';

const COLORS = {
  primary: '#1976D2',
  bg: '#F7F7F7',
  panel: '#FFFFFF',
  border: '#B6C7E5',
  text: '#222',
  gray: '#666',
  danger: '#E53935'
};

const API_URL = `${getApiRoot()}/readings`; // unified backend URL

const DeleteReadingScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { readingId } = route.params || {};

  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [reading, setReading] = useState(null);

  useEffect(() => { fetchReading(); }, [readingId]);

  const fetchReading = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/${readingId}`);
      setReading(res?.data?.data ?? res?.data);
    } catch (e) {
      Alert.alert('Error', 'Could not load reading.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await axios.delete(`${API_URL}/${readingId}`);
      Toast.show({ type: 'success', text1: 'Reading deleted successfully!' });
      navigation.navigate('Analysis', { updated: true });
    } catch (error) {
      console.log(error.response?.data || error.message);
      Toast.show({ type: 'error', text1: 'Failed to delete reading' });
    } finally {
      setDeleting(false);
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
      <HeaderBar title="Delete Meter Reading" navigation={navigation} />

      <Text style={styles.sectionTitle}>Reading Details</Text>
      <View style={styles.detailCard}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Date:</Text>
          <Text style={styles.detailValue}>{new Date(reading.date).toLocaleDateString()}</Text>
        </View>
        <View style={styles.separator} />
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Reading Value:</Text>
          <Text style={styles.detailValue}>{reading.value}</Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <AnimatedPressable
          style={styles.cancelBtn}
          onPress={() => navigation.navigate('Analysis')}
          disabled={deleting}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </AnimatedPressable>

        <AnimatedPressable
          style={styles.deleteBtn}
          onPress={handleDelete} // delete immediately without alert
          disabled={deleting}
        >
          {deleting ? <ActivityIndicator color="#fff" /> : <Text style={styles.deleteText}>Delete</Text>}
        </AnimatedPressable>
      </View>

      <Toast />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex:1, backgroundColor: COLORS.bg, paddingHorizontal: 24, paddingTop: 50 },
  title: { fontSize: 24, fontWeight: 'bold', alignSelf: 'center', color: COLORS.primary, marginBottom: 30 },
  sectionTitle: { fontSize:14, fontWeight:'500', color: COLORS.text, marginBottom: 14 },
  detailCard: { backgroundColor: COLORS.panel, borderRadius:6, borderWidth:1, borderColor:'#D8D8D8', paddingHorizontal:16, paddingVertical:14, width:'100%' },
  detailRow: { flexDirection:'row', justifyContent:'space-between', marginBottom:10 },
  detailLabel: { fontSize:14, color: '#777', width:110 },
  detailValue: { fontSize:18, color: COLORS.text, flex:1, textAlign:'left' },
  separator: { height:1, backgroundColor:'#D8D8D8', marginBottom:10 },
  actionsRow: { flexDirection:'row', justifyContent:'space-between', marginTop: 50, marginBottom: 30 },
  cancelBtn: { backgroundColor:'#C7C7C7', paddingVertical:12, paddingHorizontal:40, borderRadius:10 },
  cancelText: { color:'#fff', fontSize:16, fontWeight:'600' },
  deleteBtn: { backgroundColor: COLORS.primary, paddingVertical:12, paddingHorizontal:50, borderRadius:10, shadowColor:'#000', shadowOpacity:0.2, shadowRadius:4, shadowOffset:{width:0,height:2}, elevation:3 },
  deleteText: { color:'#fff', fontSize:16, fontWeight:'600' }
});

export default DeleteReadingScreen;
