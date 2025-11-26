import React, { useCallback, useMemo, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  View,
  Text,
  StyleSheet,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { fetchGoals, deleteGoal, updateGoal } from '../../services/goalApi';

export default function GoalsOverviewScreen({ navigation }) {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [activeMenuGoal, setActiveMenuGoal] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0 });
  const buttonRefs = React.useRef({});
  
  // Edit modal states
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [editDescription, setEditDescription] = useState('');
  const [editTarget, setEditTarget] = useState('');
  const [editDeadline, setEditDeadline] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [saving, setSaving] = useState(false);

  // Bottom navigation is handled globally by MainTabs

  const loadGoals = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchGoals();
      if (Array.isArray(data)) {
        setGoals(data);
      } else if (data && typeof data === 'object' && Array.isArray(data.data)) {
        setGoals(data.data);
      } else {
        setGoals([]);
      }
    } catch (err) {
      setError(err.message || 'Failed to load goals');
      setGoals([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadGoals();
    }, [loadGoals]),
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadGoals();
  }, [loadGoals]);

  const overallProgress = useMemo(() => {
    if (!goals.length) {
      return {
        value: 0,
        display: 0,
        isPositive: true,
      };
    }

    const total = goals.reduce(
      (sum, goal) => sum + (typeof goal.progressPercentage === 'number' ? goal.progressPercentage : 0),
      0,
    );

    const average = total / goals.length;
    const roundedAverage = Math.round(average);

    return {
      value: roundedAverage,
      display: Math.min(100, Math.abs(roundedAverage)),
      isPositive: roundedAverage >= 0,
    };
  }, [goals]);

  const latestGoals = useMemo(() => goals.slice(0, 5), [goals]);

  const formatDeadline = useCallback((value) => {
    if (!value) {
      return '—';
    }
    try {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) {
        return '—';
      }
      return date.toLocaleDateString();
    } catch (error) {
      return '—';
    }
  }, []);

  const formatProgressValue = useCallback((value) => {
    if (typeof value !== 'number' || Number.isNaN(value)) {
      return '0%';
    }

    const rounded = Math.round(value);
    const sign = rounded >= 0 ? '+' : '';

    return `${sign}${rounded}%`;
  }, []);

  const statusStyles = useMemo(
    () => ({
      active: styles.statusActive,
      completed: styles.statusCompleted,
      expired: styles.statusExpired,
    }),
    [],
  );

  const handleEditGoal = useCallback((goal) => {
    setActiveMenuGoal(null);
    setEditingGoal(goal);
    setEditDescription(goal.description || '');
    setEditTarget(goal.targetLiters ? goal.targetLiters.toString() : '');
    setEditDeadline(goal.deadline ? new Date(goal.deadline) : new Date());
    setShowEditModal(true);
  }, []);

  const handleDeleteGoal = useCallback(async (goal) => {
    setActiveMenuGoal(null);
    Alert.alert(
      'Delete Goal',
      'Are you sure you want to delete this goal? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteGoal(goal.id || goal._id);
              await loadGoals(); // Refresh the list
            } catch (error) {
              Alert.alert('Delete Failed', error.message || 'Could not delete goal. Try again.');
            }
          },
        },
      ]
    );
  }, [loadGoals]);

  const openMenu = useCallback((goal, goalId) => {
    const buttonRef = buttonRefs.current[goalId];
    if (buttonRef) {
      buttonRef.measure((fx, fy, width, height, px, py) => {
        setMenuPosition({
          x: px - 100, // Position dropdown to the left of button (accounting for menu width)
          y: py + height + 5, // Position dropdown below the button
        });
        setActiveMenuGoal(goal);
      });
    } else {
      // Fallback if ref is not available
      setActiveMenuGoal(goal);
    }
  }, []);

  const closeMenu = useCallback(() => {
    setActiveMenuGoal(null);
  }, []);

  const closeEditModal = useCallback(() => {
    setShowEditModal(false);
    setEditingGoal(null);
    setEditDescription('');
    setEditTarget('');
    setEditDeadline(new Date());
    setShowDatePicker(false);
    setSaving(false);
  }, []);

  const handleDateChange = useCallback((event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setEditDeadline(selectedDate);
    }
  }, []);

  const handleUpdateGoal = useCallback(async () => {
    if (!editingGoal) return;
    
    if (!editDescription.trim()) {
      Alert.alert('Validation Error', 'Please enter a goal description.');
      return;
    }
    
    if (!editTarget.trim()) {
      Alert.alert('Validation Error', 'Please enter a target amount.');
      return;
    }
    
    const targetNum = parseFloat(editTarget);
    if (isNaN(targetNum) || targetNum <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid target amount.');
      return;
    }

    try {
      setSaving(true);
      const goalId = editingGoal.id || editingGoal._id;
      
      await updateGoal(goalId, {
        description: editDescription.trim(),
        targetLiters: targetNum,
        deadline: editDeadline.toISOString(),
      });

      await loadGoals(); // Refresh the goals list
      closeEditModal();
      Alert.alert('Success', 'Goal updated successfully!');
    } catch (error) {
      Alert.alert('Update failed', error.message || 'Please try again later.');
    } finally {
      setSaving(false);
    }
  }, [editingGoal, editDescription, editTarget, editDeadline, loadGoals, closeEditModal]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.contentWrapper}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#2979FF" />}
      >
        <View style={styles.headerContainer}>
          <View style={styles.placeholder} />

          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>Water Conservation Goals</Text>
            <Text style={styles.headerSubtitle}>Track your progress towards saving water</Text>
          </View>

          <TouchableOpacity
            style={styles.chartButton}
            onPress={() => navigation.navigate('GoalProgressChart')}
          >
            <Ionicons name="bar-chart" size={24} color="#4A90E2" />
          </TouchableOpacity>
        </View>

        <View style={[styles.card, { marginTop: 20 }]}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Overall Progress</Text>
            <Text
              style={[
                styles.percentText,
                overallProgress.isPositive ? styles.progressPositiveText : styles.progressNegativeText,
              ]}
            >
              {formatProgressValue(overallProgress.value)}
            </Text>
          </View>
          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.progressBarFill,
                overallProgress.isPositive ? styles.progressBarPositive : styles.progressBarNegative,
                { width: `${overallProgress.display}%` },
              ]}
            />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Your Achievements</Text>
          <View style={styles.achievementsRow}>
            {[
              { icon: 'water-outline', color: '#2979FF', text: '25%\nProgress\nAchieved' },
              { icon: 'medal-outline', color: '#3F51B5', text: '50%\nProgress\nAchieved' },
              { icon: 'trophy-outline', color: '#9C27B0', text: '75%\nProgress\nAchieved' },
              { icon: 'star-outline', color: '#FFB300', text: 'Goal\nCompleted!' },
            ].map((a, idx) => (
              <View key={idx} style={styles.achievementItem}>
                <View style={[styles.achIconWrap, { backgroundColor: 'rgba(41,121,255,0.06)' }]}>
                  <Ionicons name={a.icon} size={22} color={a.color} />
                </View>
                <Text style={styles.achText}>{a.text}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={styles.sectionLabel}>Your Goals</Text>

        {loading ? (
          <ActivityIndicator style={styles.loader} color="#2979FF" />
        ) : error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : latestGoals.length === 0 ? (
          <Text style={styles.emptyText}>No goals yet. Tap the + button to create one.</Text>
        ) : (
          latestGoals.map((goal) => {
            const rawProgress =
              typeof goal.progressPercentage === 'number' ? goal.progressPercentage : 0;
            const roundedProgress = Math.round(rawProgress);
            const progressMagnitude = Math.min(100, Math.abs(roundedProgress));
            const progressIsPositive = roundedProgress >= 0;
            const status = (goal.status || 'active').toLowerCase();
            return (
              <View key={goal.id ?? goal._id} style={styles.goalCard}>
                <View style={styles.goalHeaderRow}>
                  <Text style={styles.goalTitle}>{goal.description}</Text>
                  <View style={styles.goalHeaderActions}>
                    <View style={[styles.statusBadge, statusStyles[status] || styles.statusActive]}>
                      <Text style={styles.statusText}>{status}</Text>
                    </View>
                    <TouchableOpacity
                      ref={(ref) => {
                        const goalId = goal.id ?? goal._id;
                        buttonRefs.current[goalId] = ref;
                      }}
                      style={styles.menuButton}
                      onPress={() => openMenu(goal, goal.id ?? goal._id)}
                      hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
                    >
                      <Ionicons name="ellipsis-horizontal" size={18} color="#757575" />
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={styles.goalProgressHeader}>
                  <Text style={styles.progressLabel}>Progress change</Text>
                  <Text
                    style={[
                      styles.progressValue,
                      progressIsPositive ? styles.progressPositiveText : styles.progressNegativeText,
                    ]}
                  >
                    {formatProgressValue(rawProgress)}
                  </Text>
                </View>
                <View style={styles.progressBarBgLight}>
                  <View
                    style={[
                      styles.progressBarFillBlue,
                      progressIsPositive ? styles.progressBarPositive : styles.progressBarNegative,
                      { width: `${progressMagnitude}%` },
                    ]}
                  />
                </View>
                <View style={styles.goalMetaRow}>
                  <Text style={styles.goalMeta}>
                    <Text style={styles.metaLabel}>Target:</Text> {goal.targetLiters ?? '—'} L
                  </Text>
                  <Text style={styles.goalMeta}>
                    <Text style={styles.metaLabel}>Deadline:</Text> {formatDeadline(goal.deadline)}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Floating Add Button */}
      <View style={styles.fab}>
        <Ionicons name="add" size={26} color="#fff" onPress={() => navigation.navigate('SetGoal')} />
      </View>
      {/* Action Menu Dropdown */}
      {activeMenuGoal && (
        <>
          <TouchableOpacity 
            style={styles.dropdownOverlay} 
            activeOpacity={1} 
            onPress={closeMenu}
          />
          <View 
            style={[
              styles.dropdownMenu,
              {
                top: menuPosition.y,
                left: Math.max(10, menuPosition.x), // Ensure it stays within screen bounds
              }
            ]}
          >
            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={() => handleEditGoal(activeMenuGoal)}
            >
              <View style={styles.dropdownItemContent}>
                <View style={[styles.dropdownIcon, { backgroundColor: 'rgba(41, 121, 255, 0.1)' }]}>
                  <Ionicons name="create-outline" size={16} color="#2979FF" />
                </View>
                <Text style={styles.dropdownItemText}>Edit</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.dropdownItem, styles.dropdownItemLast]}
              onPress={() => handleDeleteGoal(activeMenuGoal)}
            >
              <View style={styles.dropdownItemContent}>
                <View style={[styles.dropdownIcon, { backgroundColor: 'rgba(211, 47, 47, 0.1)' }]}>
                  <Ionicons name="trash-outline" size={16} color="#D32F2F" />
                </View>
                <Text style={[styles.dropdownItemText, styles.dropdownItemTextDelete]}>Delete</Text>
              </View>
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* Edit Goal Modal */}
      <Modal
        visible={showEditModal}
        transparent
        animationType="slide"
        onRequestClose={closeEditModal}
      >
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalContainer}
          >
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Edit Goal</Text>
                <TouchableOpacity
                  style={styles.modalCloseButton}
                  onPress={closeEditModal}
                >
                  <Ionicons name="close" size={24} color="#666" />
                </TouchableOpacity>
              </View>

              <View style={styles.modalForm}>
                <View style={styles.inputSection}>
                  <View style={styles.labelContainer}>
                    <View style={styles.iconWrapper}>
                      <Ionicons name="target" size={20} color="#4A90E2" />
                    </View>
                    <Text style={styles.inputLabel}>Goal Description</Text>
                  </View>
                  <View style={styles.inputWrapper}>
                    <TextInput
                      style={[styles.modalInput, styles.textArea]}
                      placeholder="Describe your water saving goal..."
                      value={editDescription}
                      onChangeText={setEditDescription}
                      placeholderTextColor="#A0A0A0"
                      multiline
                      numberOfLines={2}
                    />
                  </View>
                </View>

                <View style={styles.inputSection}>
                  <View style={styles.labelContainer}>
                    <View style={styles.iconWrapper}>
                      <Ionicons name="water" size={20} color="#4A90E2" />
                    </View>
                    <Text style={styles.inputLabel}>Daily Target (Liters)</Text>
                  </View>
                  <View style={styles.inputWrapper}>
                    <TextInput
                      style={styles.modalInput}
                      placeholder="Enter target amount"
                      value={editTarget}
                      onChangeText={setEditTarget}
                      keyboardType="numeric"
                      placeholderTextColor="#A0A0A0"
                    />
                    <View style={styles.unitLabel}>
                      <Text style={styles.unitText}>L/day</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.inputSection}>
                  <View style={styles.labelContainer}>
                    <View style={styles.iconWrapper}>
                      <Ionicons name="calendar-outline" size={20} color="#4A90E2" />
                    </View>
                    <Text style={styles.inputLabel}>Target Deadline</Text>
                  </View>
                  <TouchableOpacity 
                    style={styles.datePickerWrapper} 
                    onPress={() => setShowDatePicker(true)}
                  >
                    <View style={styles.datePickerContent}>
                      <Text style={styles.dateText}>
                        {editDeadline.toLocaleDateString('en-US', {
                          weekday: 'short',
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </Text>
                      <View style={styles.calendarIcon}>
                        <Ionicons name="chevron-down" size={16} color="#4A90E2" />
                      </View>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.primaryButton, saving && styles.buttonDisabled]}
                  onPress={handleUpdateGoal}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle" size={20} color="#fff" />
                      <Text style={styles.primaryButtonText}>Update Goal</Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.modalButton, styles.secondaryButton]}
                  onPress={closeEditModal}
                >
                  <Ionicons name="close" size={18} color="#666" />
                  <Text style={styles.secondaryButtonText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
        
        {showDatePicker && (
          <DateTimePicker
            value={editDeadline}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleDateChange}
            minimumDate={new Date()}
          />
        )}
      </Modal>

      {/* Global bottom tabs provided by MainTabs; no local tab bar here */}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFE', position: 'relative' },
  contentWrapper: { flexGrow: 1, paddingBottom: 80, paddingTop: 0 },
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
  headerTextContainer: { 
    flex: 1 
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#2C3E50', marginBottom: 2 },
  headerSubtitle: { fontSize: 14, color: '#7B8794', fontWeight: '500' },
  chartButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F0F7FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: {
    width: 44,
  },
  card: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    marginBottom: 12,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  cardTitle: { fontSize: 18, fontWeight: '700', color: '#2C3E50' },
  percentText: { fontWeight: '700', fontSize: 18 },
  progressPositiveText: { color: '#FF6B6B' },
  progressNegativeText: { color: '#28A745' },
  progressBarBg: { height: 12, backgroundColor: '#F0F4F8', borderRadius: 6 },
  progressBarFill: { height: '100%', borderRadius: 6 },
  progressBarPositive: { backgroundColor: '#FF6B6B' },
  progressBarNegative: { backgroundColor: '#28A745' },

  achievementsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, gap: 8 },
  achievementItem: { flex: 1, alignItems: 'center', paddingVertical: 16, borderRadius: 12, backgroundColor: '#F8FAFE', borderWidth: 1, borderColor: '#E8F2FF' },
  achIconWrap: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 12, backgroundColor: '#F0F7FF' },
  achText: { fontSize: 11, color: '#2C3E50', textAlign: 'center', lineHeight: 14, fontWeight: '500' },

  sectionLabel: { marginTop: 20, marginHorizontal: 20, fontSize: 18, fontWeight: '700', color: '#2C3E50', marginBottom: 8 },
  goalCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  goalHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  goalTitle: { fontSize: 16, fontWeight: '700', color: '#2C3E50', flex: 1, marginRight: 12 },
  goalHeaderActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  menuButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(117, 117, 117, 0.08)',
  },
  goalProgressHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  progressLabel: { fontSize: 12, color: '#7B8794', fontWeight: '600' },
  progressValue: { fontSize: 14, fontWeight: '700' },
  progressBarBgLight: { height: 8, backgroundColor: '#F0F4F8', borderRadius: 4, marginBottom: 12 },
  progressBarFillBlue: { height: '100%', borderRadius: 4 },
  goalMetaRow: { flexDirection: 'row', justifyContent: 'space-between' },
  goalMeta: { fontSize: 14, color: '#7B8794', fontWeight: '500' },
  metaLabel: { color: '#2C3E50', fontWeight: '600' },
  loader: { marginTop: 24 },
  errorText: { textAlign: 'center', color: '#FF6B6B', marginTop: 24, paddingHorizontal: 20, fontSize: 16, fontWeight: '500' },
  emptyText: { textAlign: 'center', color: '#7B8794', marginTop: 24, paddingHorizontal: 20, fontSize: 16, fontWeight: '500' },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#E3F2FD',
  },
  statusText: { textTransform: 'capitalize', fontSize: 12, fontWeight: '600', color: '#1E88E5' },
  statusActive: { backgroundColor: 'rgba(30, 136, 229, 0.12)' },
  statusCompleted: { backgroundColor: 'rgba(56, 142, 60, 0.16)' },
  statusExpired: { backgroundColor: 'rgba(244, 67, 54, 0.16)' },

  dropdownOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
    zIndex: 999,
  },
  dropdownMenu: {
    position: 'absolute',
    backgroundColor: '#fff',
    borderRadius: 16,
    width: 140,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    borderWidth: 1,
    borderColor: '#F0F4F8',
    zIndex: 1000,
  },
  dropdownItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F4F8',
  },
  dropdownItemLast: {
    borderBottomWidth: 0,
  },
  dropdownItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dropdownIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  dropdownItemText: {
    fontSize: 14,
    color: '#2C3E50',
    fontWeight: '600',
    flex: 1,
  },
  dropdownItemTextDelete: {
    color: '#D32F2F',
  },

  fab: {
    position: 'absolute', right: 20, bottom: 80, width: 56, height: 56, borderRadius: 28,
    backgroundColor: '#4A90E2', alignItems: 'center', justifyContent: 'center', elevation: 6,
    shadowColor: '#4A90E2', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8,
  },
  bottomBarWrapper: { /* removed: using global bottom tabs */ },

  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    width: '100%',
    maxWidth: 400,
  },
  modalContent: {
    backgroundColor: '#F8FAFE',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F4F8',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2C3E50',
    letterSpacing: -0.5,
  },
  modalCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F0F4F8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalForm: {
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  inputSection: {
    marginBottom: 16,
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconWrapper: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F0F7FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C3E50',
    flex: 1,
  },
  inputWrapper: {
    position: 'relative',
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E8F2FF',
    shadowColor: '#4A90E2',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  modalInput: {
    fontSize: 16,
    color: '#2C3E50',
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontWeight: '500',
  },
  textArea: {
    minHeight: 60,
    textAlignVertical: 'top',
    paddingTop: 16,
  },
  unitLabel: {
    position: 'absolute',
    right: 16,
    top: '50%',
    transform: [{ translateY: -10 }],
    backgroundColor: '#F0F7FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  unitText: {
    fontSize: 12,
    color: '#4A90E2',
    fontWeight: '600',
  },
  datePickerWrapper: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E8F2FF',
    shadowColor: '#4A90E2',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  datePickerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  dateText: {
    fontSize: 16,
    color: '#2C3E50',
    fontWeight: '500',
    flex: 1,
  },
  calendarIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F0F7FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalActions: {
    paddingHorizontal: 24,
    paddingBottom: 20,
    paddingTop: 8,
    gap: 10,
  },
  modalButton: {
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButton: {
    backgroundColor: '#4A90E2',
    shadowColor: '#4A90E2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  secondaryButton: {
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  secondaryButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
});
