import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet, Alert, Platform, ActivityIndicator } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import TrackingTabs from '../../components/tracking/TrackingTabs';
import AnimatedPressable from '../../components/tracking/AnimatedPressable';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import HeaderBar from '../../components/HeaderBar';
// Removed local BottomTabBar in favor of global bottom tabs
import { getApiRoot } from '../../services/goalApi';

const COLORS = {
  primary: '#1976D2',
  bg: '#F7F7F7',
  text: '#222',
  border: '#e4e7ee',
};

// Use unified API root from goalApi
const API_ROOT = getApiRoot();
const API_URL = `${API_ROOT}/readings`;
const OCR_API_URL = `${API_ROOT}/readings/image`; // Backend OCR endpoint

const WaterScannerScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const [selectedTab, setSelectedTab] = useState(route.params?.selectedTab || 'reading');
  const [meterReading, setMeterReading] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [ocrReadingId, setOcrReadingId] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [loadingOCR, setLoadingOCR] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);

  // Mobile OCR: upload image to backend OCR endpoint
  const scanImageForDigitsMobile = async (uri) => {
    if (Platform.OS === 'web') return '';

    setLoadingOCR(true);
    setOcrProgress(0);

    try {
      let fileUri = uri;
  if (!uri.startsWith('file://') && uri.startsWith('content:')) {
        // copy content uri to cache
        try {
          const localPath = FileSystem.cacheDirectory + `scan_${Date.now()}.jpg`;
          await FileSystem.copyAsync({ from: uri, to: localPath });
          fileUri = localPath;
        } catch (copyErr) {
          console.warn('Could not copy content uri to cache:', copyErr.message || copyErr);
        }
      }

      const formData = new FormData();
      const filename = fileUri.split('/').pop() || `scan_${Date.now()}.jpg`;
      formData.append('image', { uri: fileUri, name: filename, type: 'image/jpeg' });

      // Let the runtime set Content-Type/boundary
  let response = await axios.post(OCR_API_URL, formData);
  let digits = response.data.data?.value || response.data.digits || '';
  let readingId = response.data.data?._id || response.data.data?.id || response.data.data?.readingId || null;

      // Retry once if empty (server might be temporarily unreliable)
      if (!digits) {
        try {
          // small backoff
          await new Promise(r => setTimeout(r, 600));
          response = await axios.post(OCR_API_URL, formData);
          digits = response.data.data?.value || response.data.digits || '';
          readingId = response.data.data?._id || response.data.data?.id || response.data.data?.readingId || readingId || null;
        } catch (retryErr) {
          console.warn('Retry OCR upload failed', retryErr.message || retryErr);
        }
      }

      return { digits, readingId };
    } catch (err) {
      console.error('Mobile OCR error:', err.message || err);
      return { digits: '', readingId: null };
    } finally {
      setLoadingOCR(false);
      setOcrProgress(0);
    }
  };

  // Request camera permission (mobile)
  useEffect(() => {
    (async () => {
      if (Platform.OS !== 'web') {
        const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
        const { status: mediaStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (cameraStatus !== 'granted') Alert.alert('Permission required', 'Camera permission is required!');
        if (mediaStatus !== 'granted') Alert.alert('Permission required', 'Media library permission is required to pick photos from gallery!');
      }
    })();
  }, []);

  // Pick image from gallery
  const handlePickFromGallery = async () => {
    try {
  const result = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [4,3], quality: 0.8, mediaTypes: ImagePicker.MediaTypeOptions.Images });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const uri = result.assets[0].uri;
        setSelectedImage(uri);
        setLoadingOCR(true);
        const { digits, readingId } = await scanImageForDigitsMobile(uri);
        // Store OCR-created reading id (if any) so we don't duplicate
        if (readingId) setOcrReadingId(readingId);
        // Only overwrite the input if the user is not actively editing
        if (!isEditing && digits) setMeterReading(digits);
        handleDetectedDigits(digits, readingId);
      }
    } catch (err) {
      console.error('Gallery pick error:', err);
      Alert.alert('Error', 'Failed to pick or scan image from gallery.');
    } finally {
      setLoadingOCR(false);
    }
  };

  // Handle camera/file press
  const handleCameraPress = async () => {
    try {
      if (Platform.OS === 'web') {
        // Web: upload image to backend OCR
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = async (e) => {
          const file = e.target.files[0];
          if (!file) return;
          const uri = URL.createObjectURL(file);
          setSelectedImage(uri);
          setLoadingOCR(true);
          try {
            const formData = new FormData();
            formData.append('image', file);
            const response = await axios.post(OCR_API_URL, formData, {
              headers: { 'Content-Type': 'multipart/form-data' },
            });
            // Backend returns { message, data: reading } on success or { message, digits } on partial failure
            const digits = response.data.data?.value || response.data.digits || '';
            const readingId = response.data.data?._id || response.data.data?.id || response.data.data?.readingId || null;
            if (readingId) setOcrReadingId(readingId);
            // Only overwrite if user not editing
            if (!isEditing && digits) setMeterReading(digits);
            if (digits.length === 8) {
              Alert.alert('OCR Success', `Detected reading: ${digits}. You can edit before saving.`);
            } else {
              Alert.alert('OCR Warning', 'Could not detect 8-digit reading. Please edit manually.');
            }
          } catch (err) {
            console.error('Web OCR error:', err);
            // Try to extract digits from error response if available
            const digits = err.response?.data?.digits || '';
            if (digits) {
              // Use the same user prompt flow so we don't overwrite while editing
              handleDetectedDigits(digits, null);
            } else {
              Alert.alert('OCR Failed', 'Could not read image. Please enter manually.');
            }
          } finally {
            setLoadingOCR(false);
          }
        };
        input.click();
      } else {
  // Mobile: launch camera (allow simple cropping)
  const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [4,3], quality: 0.8 });
        // Support both expo response shapes: { canceled } or { cancelled } and legacy uri/assets
        const wasCanceled = result?.canceled === true || result?.cancelled === true;
        const uri = result?.assets && result.assets.length > 0 ? result.assets[0].uri : result?.uri;
        if (!wasCanceled && uri) {
          setSelectedImage(uri);
          setLoadingOCR(true);
          try {
            const { digits, readingId } = await scanImageForDigitsMobile(uri);
            // Store OCR-created reading id (if any)
            if (readingId) setOcrReadingId(readingId);
            // Respect user editing
            if (!isEditing && digits) setMeterReading(digits);
            handleDetectedDigits(digits, readingId);
          } catch (err) {
            console.error('Camera OCR error:', err);
            Alert.alert('Error', 'Failed to scan image from camera.');
          } finally {
            setLoadingOCR(false);
          }
        }
      }
    } catch (err) {
      console.error(err);
      setLoadingOCR(false);
      Alert.alert('Error', 'Failed to capture or scan image.');
    }
  };

  // Confirm reading
  const handleConfirm = async () => {
    // Allow saving even if not 8 digits, but warn the user
    if (!meterReading) {
      Alert.alert('Validation', 'Please enter or scan a reading.');
      return;
    }

    // If length not 8, confirm with user
    if (meterReading.length !== 8) {
      Alert.alert('Confirm reading', `Detected reading is "${meterReading}". Do you want to save this value?`, [
        { text: 'Edit', style: 'cancel' },
        { text: 'Save', onPress: () => postReading(meterReading) }
      ]);
      return;
    }

    // Normal save
    await postReading(meterReading);
  };

  const postReading = async (value) => {
    try {
      // If we have an OCR-created id, update that resource instead of creating a duplicate
      if (ocrReadingId) {
        const response = await axios.put(`${API_URL}/${ocrReadingId}`, { value });
        if (response.status === 200) {
          Alert.alert('Success', 'Reading updated successfully!');
          setMeterReading('');
          setSelectedImage(null);
          setOcrReadingId(null);
          navigation.navigate('Analysis');
        }
        return;
      }

      const response = await axios.post(API_URL, { value });
      if (response.status === 201) {
        Alert.alert('Success', 'Reading saved successfully!');
        setMeterReading('');
        setSelectedImage(null);
        navigation.navigate('Analysis');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', error.response?.data?.message || 'Server error.');
    }
  };

  const handleDetectedDigits = (digits, readingId = null) => {
    if (!digits) {
      Alert.alert('OCR Failed', 'No digits detected. Please enter manually.');
      return;
    }

    // Offer the user a choice: use OCR result or continue editing
    Alert.alert('OCR Detected', `Detected: ${digits}. Do you want to use this value or keep editing?`, [
      { text: 'Keep Editing', style: 'cancel' },
      { text: 'Use OCR', onPress: () => {
        setMeterReading(digits);
        // Keep the readingId so Confirm will update the same record instead of creating a duplicate
        if (readingId) setOcrReadingId(readingId);
      } }
    ]);
  };


  // Local bottom tab removed; global bottom tabs handle navigation

  return (
    <View style={styles.container}>
      <HeaderBar title="Scan Your Meter" navigation={navigation} />
      <TrackingTabs onChange={setSelectedTab} />

      <Text style={styles.sectionTitle}>New Water Meter Reading</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter 8-digit reading"
        placeholderTextColor="#888"
        keyboardType="numeric"
        maxLength={8}
        value={meterReading}
        onFocus={() => setIsEditing(true)}
        onBlur={() => setIsEditing(false)}
        onChangeText={(text) => {
          // allow only digits
          const sanitized = (text || '').replace(/[^0-9]/g, '');
          setMeterReading(sanitized);
        }}
      />

      <Text style={styles.uploadLabel}>Or scan / upload a photo of your meter</Text>
      {loadingOCR && (
        <View style={{ alignItems: 'center', marginBottom: 12 }}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      )}
      <View style={styles.rowButtons}>
        <TouchableOpacity style={[styles.uploadBox, styles.smallBox]} onPress={handleCameraPress}>
          <Ionicons name="camera" size={28} color={COLORS.primary} />
          <Text style={styles.uploadText}>{loadingOCR ? `Scanning... ${ocrProgress}%` : 'Scan'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.uploadBox, styles.smallBox]} onPress={handlePickFromGallery}>
          <Ionicons name="images" size={28} color={COLORS.primary} />
          <Text style={styles.uploadText}>Gallery</Text>
        </TouchableOpacity>
      </View>

      {selectedImage && <Image source={{ uri: selectedImage }} style={styles.previewImage} />}

      <AnimatedPressable style={styles.confirmButton} onPress={handleConfirm}>
        <Text style={styles.confirmButtonText}>Confirm & Save Reading</Text>
      </AnimatedPressable>

      {/* Local BottomTabBar removed to avoid duplicate navigation bars */}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, padding: 20, paddingTop: 40 },
  pageTitle: { fontSize: 24, fontWeight: 'bold', alignSelf: 'center', color: COLORS.primary, marginBottom: 30 },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginBottom: 15, color: COLORS.text },
  input: { backgroundColor: '#fff', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, fontSize: 16, marginBottom: 20 },
  uploadLabel: { fontSize: 16, color: COLORS.text, marginBottom: 15 },
  uploadBox: {
    backgroundColor: '#E3EAFD',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    height: 200,
    marginBottom: 20,
  },
  rowButtons: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 20 },
  smallBox: { flex: 1, height: 120 },
  uploadText: { color: COLORS.primary, fontSize: 16, marginTop: 8 },
  previewImage: { width: 160, height: 160, borderRadius: 12, alignSelf: 'center', marginBottom: 20 },
  confirmButton: { backgroundColor: COLORS.primary, paddingVertical: 14, borderRadius: 24, alignItems: 'center', width: 300, alignSelf: 'center', marginTop: 10 },
  confirmButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});

export default WaterScannerScreen;
