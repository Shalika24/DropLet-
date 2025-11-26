import React, { useEffect, useState } from 'react';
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

export default function EditReportScreen({ navigation, route }) {
  const reportData = route?.params?.reportData || {};
  const resolvedId = route?.params?.reportId || reportData._id || reportData.id || null;
  const [reportId] = useState(resolvedId ? String(resolvedId) : null);
  
  // Pre-fill form with existing data
  const [photo, setPhoto] = useState(reportData.photo || null);
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState(reportData.location || '');
  const [isEditingLocation, setIsEditingLocation] = useState(false);
  const [urgency, setUrgency] = useState(reportData.urgency || 'Medium');
  const [description, setDescription] = useState(reportData.description || '');
  const [category, setCategory] = useState(reportData.category || 'Pipe');

  const urgencyOptions = ['Low', 'Medium', 'High'];
  const categoryOptions = ['Pipe', 'Tap', 'Meter', 'Street', 'Other'];

  useEffect(() => {
    if (route?.params?.selectedLocation) {
      const { label, latitude, longitude } = route.params.selectedLocation;
      const formattedLabel =
        label && typeof label === 'string'
          ? label
          : `Lat ${latitude?.toFixed?.(5) ?? ''}, Lng ${longitude?.toFixed?.(5) ?? ''}`;

      setLocation(formattedLabel.trim());
      setIsEditingLocation(false);
      navigation.setParams({ selectedLocation: undefined });
    }
  }, [navigation, route?.params?.selectedLocation]);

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
  const handleSaveChanges = async () => {
    if (!description.trim()) {
      Alert.alert('Validation error', 'Please enter a description');
      return;
    }

    if (!location.trim()) {
      Alert.alert('Validation error', 'Please enter a location');
      return;
    }

    if (!reportId) {
      Alert.alert('Error', 'Missing report identifier.');
      return;
    }

    try {
      setLoading(true);

      const updatePayload = {
        photo: photo || null,
        location: location.trim(),
        urgency,
        description: description.trim(),
        category,
      };

      const response = await reportApi.editReport(reportId, updatePayload);
      const updatedReport = response?.data ?? response;

      if (!updatedReport || typeof updatedReport !== 'object') {
        throw new Error('Unexpected response from the server');
      }

      const enrichedReport = {
        ...reportData,
        ...updatedReport,
        photo: updatePayload.photo,
      };

      navigation.navigate({
        name: 'Reports',
        params: {
          refreshToken: Date.now(),
          toast: {
            title: 'Report updated',
            message: 'Your report changes have been saved.',
          },
        },
        merge: true,
      });

      navigation.navigate({
        name: 'ReportDetails',
        params: {
          reportId,
          updatedReport: enrichedReport,
          refreshToken: Date.now(),
          toast: {
            title: 'Report updated',
            message: 'Latest changes are now visible.',
          },
        },
        merge: true,
      });

      Alert.alert('Success', 'Report updated successfully.');
      navigation.goBack();
    } catch (error) {
      console.error('Error saving changes:', error);
      Alert.alert('Error', error.message || 'Failed to save changes. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigation.navigate('Reports');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.contentWrapper}>
          {/* Header */}
          <View style={styles.headerContainer}>
            <View style={styles.headerRow}>
              <TouchableOpacity
                onPress={handleCancel}
                style={styles.backButton}
                accessibilityRole="button"
                accessibilityLabel="Cancel editing"
              >
                <Ionicons name="arrow-back" size={20} color="#2979FF" />
              </TouchableOpacity>
            </View>
            <Text style={styles.headerTitle}>Edit Report</Text>
            <Text style={styles.headerSubtitle}>Make changes to your water leak report</Text>
          </View>

          {/* Add Photo Section */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Update Photo</Text>
            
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
                      returnScreen: 'EditReport',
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
                        returnScreen: 'EditReport',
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

          {/* Action Buttons */}
          <View style={styles.submitContainer}>
            <TouchableOpacity 
              style={[styles.saveButton, loading && styles.disabledButton]} 
              onPress={handleSaveChanges}
              disabled={loading}
            >
              {loading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                  <Text style={[styles.saveButtonText, { marginLeft: 8 }]}>Saving...</Text>
                </View>
              ) : (
                <Text style={styles.saveButtonText}>Save Changes</Text>
              )}
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.cancelButton} 
              onPress={handleCancel}
              disabled={loading}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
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
    gap: 12,
  },
  saveButton: {
    backgroundColor: '#2979FF',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    ...shadowStyles.button,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#ff4444',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#ff4444',
    fontSize: 16,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.7,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
