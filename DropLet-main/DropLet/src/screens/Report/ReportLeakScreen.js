import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { reportApi } from '../../services/reportApi';
import { shadowStyles } from '../../utils/shadowUtils';

// Initial values - defined outside component to avoid recreation
const INITIAL_VALUES = {
  photo: null,
  location: '123 Water St, Aqua City',
  urgency: 'Medium',
  description: '',
  category: 'Pipe',
};

export default function ReportLeakScreen({ navigation, route }) {
  const [photo, setPhoto] = useState(INITIAL_VALUES.photo);
  const [location, setLocation] = useState(INITIAL_VALUES.location);
  const [isEditingLocation, setIsEditingLocation] = useState(false);
  const [urgency, setUrgency] = useState(INITIAL_VALUES.urgency);
  const [description, setDescription] = useState(INITIAL_VALUES.description);
  const [category, setCategory] = useState(INITIAL_VALUES.category);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const selected = route?.params?.selectedLocation;
    if (!selected) {
      return;
    }

    const { label, latitude, longitude } = selected;
    const formattedLabel =
      label && typeof label === 'string'
        ? label
        : `Lat ${latitude?.toFixed?.(5) ?? ''}, Lng ${longitude?.toFixed?.(5) ?? ''}`;

    setLocation(formattedLabel.trim());
    setIsEditingLocation(false);
    navigation.setParams({ selectedLocation: undefined });
  }, [navigation, route?.params?.selectedLocation]);

  // Check if form has been modified
  const formDirty = useMemo(() => (
    photo !== INITIAL_VALUES.photo ||
    location !== INITIAL_VALUES.location ||
    urgency !== INITIAL_VALUES.urgency ||
    description !== INITIAL_VALUES.description ||
    category !== INITIAL_VALUES.category
  ), [photo, location, urgency, description, category]);

  const urgencyOptions = ['Low', 'Medium', 'High'];
  const categoryOptions = ['Pipe', 'Tap', 'Meter', 'Street', 'Other'];

  const openCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Camera permission is required to take photos.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      setPhoto(result.assets[0].uri);
    }
  };

  const openGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Gallery permission is required to select photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      setPhoto(result.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    if (!description.trim()) {
      Alert.alert('Missing details', 'Please provide a description of what happened.');
      return;
    }

    const reportData = {
      photo,
      location,
      urgency,
      description: description.trim(),
      category,
      timestamp: new Date().toISOString(),
    };

    try {
      setSubmitting(true);
      const result = await reportApi.createReport(reportData);
      const createdReport = result?.data ?? result;

      resetForm();
      navigation.navigate('ReportSubmitted', {
        reportData: createdReport,
      });
    } catch (error) {
      console.error('Failed to submit report:', error);
      Alert.alert('Submission failed', error.message || 'Could not submit report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    resetForm();
    navigation.reset({
      index: 0,
      routes: [{ name: 'Dashboard' }],
    });
  };

  const resetForm = () => {
    console.log('Resetting form to initial values');
    console.log('Current values before reset:', { photo, location, urgency, description, category });
    
    setPhoto(INITIAL_VALUES.photo);
    setLocation(INITIAL_VALUES.location);
    setUrgency(INITIAL_VALUES.urgency);
    setDescription(INITIAL_VALUES.description);
    setCategory(INITIAL_VALUES.category);
    setIsEditingLocation(false);
    
    // Use setTimeout to log after state updates
    setTimeout(() => {
      console.log('Form reset completed');
      console.log('Current values after reset:', { 
        photo: INITIAL_VALUES.photo, 
        location: INITIAL_VALUES.location, 
        urgency: INITIAL_VALUES.urgency, 
        description: INITIAL_VALUES.description, 
        category: INITIAL_VALUES.category 
      });
    }, 100);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.contentWrapper}>
          {/* Header */}
          <View style={styles.headerContainer}>
            <View style={styles.headerRow}>
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                style={styles.backButton}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
              >
                <Ionicons name="arrow-back" size={20} color="#2979FF" />
              </TouchableOpacity>
            </View>
            <Text style={styles.headerTitle}>Report Leak</Text>
            <Text style={styles.headerSubtitle}>Help us identify and fix water leaks in your area</Text>
          </View>

          {/* Add Photo Section */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Add Photo</Text>
            
            {photo ? (
              <View style={styles.photoPreview}>
                <Image source={{ uri: photo }} style={styles.previewImage} />
                <TouchableOpacity
                  style={styles.removePhotoButton}
                  onPress={() => setPhoto(null)}
                >
                  <Ionicons name="close-circle" size={24} color="#ff4444" />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.photoPlaceholder}>
                <Ionicons name="camera-outline" size={48} color="#757575" />
                <Text style={styles.photoPlaceholderText}>No photo selected</Text>
              </View>
            )}

            <View style={styles.photoButtonRow}>
              <TouchableOpacity style={styles.photoButton} onPress={openCamera}>
                <Ionicons name="camera" size={20} color="#2979FF" />
                <Text style={styles.photoButtonText}>Camera</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.photoButton} onPress={openGallery}>
                <Ionicons name="images" size={20} color="#2979FF" />
                <Text style={styles.photoButtonText}>Gallery</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Location Section */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Location</Text>
            {isEditingLocation ? (
              <View>
                <TextInput
                  style={styles.input}
                  value={location}
                  onChangeText={setLocation}
                  placeholder="Enter location"
                  multiline
                />
                <View style={styles.locationButtonRow}>
                  <TouchableOpacity
                    style={styles.locationButton}
                    onPress={() => setIsEditingLocation(false)}
                  >
                    <Text style={styles.locationButtonText}>Save</Text>
                  </TouchableOpacity>
                </View>
                <TouchableOpacity
                  style={styles.mapSelectInlineButton}
                  onPress={() =>
                    navigation.navigate('SelectLocation', {
                      initialLocation: location,
                    })
                  }
                >
                  <Ionicons name="map-outline" size={14} color="#2979FF" />
                  <Text style={styles.mapSelectInlineText}>Select from map</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.locationDisplay}>
                <Text style={styles.locationText}>{location}</Text>
                <View style={styles.locationActions}>
                  <TouchableOpacity
                    style={styles.editLocationButton}
                    onPress={() => setIsEditingLocation(true)}
                  >
                    <Text style={styles.editLocationText}>Edit location</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.mapSelectButton}
                    onPress={() =>
                      navigation.navigate('SelectLocation', {
                        initialLocation: location,
                        returnScreen: 'Report',
                      })
                    }
                  >
                    <Ionicons name="map-outline" size={14} color="#2979FF" />
                    <Text style={styles.mapSelectText}>Select from map</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>

          {/* Urgency Section */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Urgency Level</Text>
            <View style={styles.toggleRow}>
              {urgencyOptions.map((option) => (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.toggleButton,
                    urgency === option && styles.toggleButtonActive,
                  ]}
                  onPress={() => setUrgency(option)}
                >
                  <Text
                    style={[
                      styles.toggleButtonText,
                      urgency === option && styles.toggleButtonTextActive,
                    ]}
                  >
                    {option}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Description Section */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Description</Text>
            <TextInput
              style={styles.textArea}
              value={description}
              onChangeText={setDescription}
              placeholder="What happened?"
              placeholderTextColor="#757575"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          {/* Category Section */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Category</Text>
            <View style={styles.categoryGrid}>
              {categoryOptions.map((option) => (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.categoryButton,
                    category === option && styles.categoryButtonActive,
                  ]}
                  onPress={() => setCategory(option)}
                >
                  <Text
                    style={[
                      styles.categoryButtonText,
                      category === option && styles.categoryButtonTextActive,
                    ]}
                  >
                    {option}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Submit Button */}
          <View style={styles.submitContainer}>
            <TouchableOpacity
              style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.submitButtonText}>Submit Report</Text>
              )}
            </TouchableOpacity>
            
            {/* Cancel button - appears when form is dirty */}
            {formDirty && (
              <TouchableOpacity 
                style={styles.cancelButtonBottom} 
                onPress={handleCancel}
                accessibilityRole="button"
                accessibilityLabel="Cancel report"
              >
                <Ionicons name="close" size={20} color="#ff4444" />
                <Text style={styles.cancelButtonBottomText}>Cancel Report</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#EAF2FF',
  },
  scrollView: {
    flex: 1,
  },
  contentWrapper: {
    paddingBottom: 20,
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
    ...shadowStyles.card,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 12,
  },
  photoPreview: {
    position: 'relative',
    marginBottom: 16,
  },
  previewImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#F5F7FA',
  },
  removePhotoButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#fff',
    borderRadius: 12,
  },
  photoPlaceholder: {
    height: 200,
    borderRadius: 12,
    backgroundColor: '#F5F7FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderStyle: 'dashed',
  },
  photoPlaceholderText: {
    fontSize: 14,
    color: '#757575',
    marginTop: 8,
  },
  photoButtonRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  photoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(41, 121, 255, 0.08)',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    flex: 0.45,
    justifyContent: 'center',
  },
  photoButtonText: {
    color: '#2979FF',
    fontSize: 15,
    fontWeight: '500',
    marginLeft: 8,
  },
  locationDisplay: {
    backgroundColor: '#F5F7FA',
    borderRadius: 8,
    padding: 12,
  },
  locationText: {
    fontSize: 15,
    color: '#212121',
    marginBottom: 8,
  },
  locationActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  editLocationButton: {
    alignSelf: 'flex-start',
  },
  editLocationText: {
    color: '#2979FF',
    fontSize: 14,
    fontWeight: '500',
  },
  mapSelectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mapSelectText: {
    color: '#2979FF',
    fontSize: 14,
    fontWeight: '500',
  },
  input: {
    backgroundColor: '#F5F7FA',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    color: '#212121',
    marginBottom: 8,
    minHeight: 44,
  },
  locationButtonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  locationButton: {
    backgroundColor: '#2979FF',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  locationButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  mapSelectInlineButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  mapSelectInlineText: {
    color: '#2979FF',
    fontSize: 14,
    fontWeight: '500',
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  toggleButton: {
    flex: 1,
    backgroundColor: '#F5F7FA',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  toggleButtonActive: {
    backgroundColor: '#2979FF',
  },
  toggleButtonText: {
    fontSize: 15,
    color: '#757575',
    fontWeight: '500',
  },
  toggleButtonTextActive: {
    color: '#fff',
  },
  textArea: {
    backgroundColor: '#F5F7FA',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    color: '#212121',
    minHeight: 100,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  categoryButton: {
    backgroundColor: '#F5F7FA',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 8,
    width: '30%',
    alignItems: 'center',
  },
  categoryButtonActive: {
    backgroundColor: '#2979FF',
  },
  categoryButtonText: {
    fontSize: 14,
    color: '#757575',
    fontWeight: '500',
  },
  categoryButtonTextActive: {
    color: '#fff',
  },
  submitContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  submitButton: {
    backgroundColor: '#2979FF',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    ...shadowStyles.button,
  },
  submitButtonDisabled: {
    opacity: 0.75,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButtonBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: '#ff4444',
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 12,
    ...shadowStyles.small,
  },
  cancelButtonBottomText: {
    color: '#ff4444',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  cancelButtonText: {
    color: '#ff4444',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
});
