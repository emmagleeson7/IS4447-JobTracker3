// targets screen - set and track weekly/monthly application goals
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {Alert,FlatList,KeyboardAvoidingView,Modal,Platform,Pressable,ScrollView,StyleSheet,Text,TextInput,View,} from 'react-native';
import { eq } from 'drizzle-orm';
import { db } from '../db/client';
import { targetsTable } from '../db/schema';
import { useAppContext } from './_layout';

// returns the start of the current week - obvs monday
function getWeekStart() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  const day = d.getDay() || 7;
  d.setDate(d.getDate() - day + 1);
  return d.toISOString().slice(0, 10);
}

function getMonthStr() {
  return new Date().toISOString().slice(0, 7);
}

// picks a colour based on how close user is to their goal
function progressColor(pct: number): string {
  if (pct >= 100) return '#50C878';
  if (pct >= 75) return '#FFA500';
  return '#FF4444';
}

export default function TargetsScreen() {
  const { targets, applications, categories, refreshData } = useAppContext();
  // modal and form state
  const [modalVisible, setModalVisible] = useState(false);
  const [period, setPeriod] = useState<'weekly' | 'monthly'>('weekly');
  const [catId, setCatId] = useState<number | null>(null);
  const [goal, setGoal] = useState('');
  const [goalError, setGoalError] = useState('');
  const [saving, setSaving] = useState(false);

  // current period strings used when counting apps
  const weekStart = getWeekStart();
  const monthStr = getMonthStr();
  const todayStr = new Date().toISOString().slice(0, 10);

  // count apps that fall within a given period and optional category
  function countFor(period: string, catId: number | null) {
    let apps = applications;
    if (catId !== null) apps = apps.filter((a) => a.categoryId === catId);
    if (period === 'weekly') return apps.filter((a) => a.dateApplied >= weekStart && a.dateApplied <= todayStr).length;
    return apps.filter((a) => a.dateApplied.startsWith(monthStr)).length;
  }

  const handleAdd = async () => {
    const g = parseInt(goal, 10);
    if (!goal || isNaN(g) || g < 1) { setGoalError('Enter a valid goal (≥ 1).'); return; }
    setSaving(true);
    try {
      await db.insert(targetsTable).values({ period, categoryId: catId, goal: g });
      await refreshData();
      setModalVisible(false);
      setGoal('');
      setCatId(null);
      setPeriod('weekly');
    } catch {
      setGoalError('Failed to save target.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (targetId: number) => {
    Alert.alert('Delete Target', 'Remove this target?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          await db.delete(targetsTable).where(eq(targetsTable.id, targetId));
          await refreshData();
        },
      },
    ]);
  };

  return (
    <View style={styles.flex}>
      <FlatList
        data={targets}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={targets.length === 0 ? styles.emptyContainer : { padding: 16, gap: 12, paddingBottom: 100 }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🎯</Text>
            <Text style={styles.emptyTitle}>No targets yet</Text>
            <Text style={styles.emptyMsg}>Set weekly or monthly goals to stay on track.</Text>
            <Pressable style={styles.emptyBtn} onPress={() => setModalVisible(true)} accessibilityLabel="Add target" accessibilityRole="button">
              <Text style={styles.emptyBtnText}>Add Target</Text>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => {
          // calculate progress for this target
          const cat = categories.find((c) => c.id === item.categoryId);
          const current = countFor(item.period, item.categoryId);
          const pct = Math.min(100, Math.round((current / item.goal) * 100));
          const color = progressColor(pct);
          const remaining = Math.max(0, item.goal - current);

          return (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View>
                  <Text style={styles.cardPeriod}>{item.period.charAt(0).toUpperCase() + item.period.slice(1)} Target</Text>
                  {cat ? (
                    <View style={[styles.catBadge, { backgroundColor: cat.color + '20' }]}>
                      <Text style={[styles.catBadgeText, { color: cat.color }]}>{cat.name}</Text>
                    </View>
                  ) : (
                    <Text style={styles.globalLabel}>All categories</Text>
                  )}
                </View>
                <View style={styles.cardRight}>
                  <Text style={[styles.pctText, { color }]}>{pct}%</Text>
                  <Pressable onPress={() => handleDelete(item.id)} accessibilityLabel="Delete target" style={styles.deleteBtn}>
                    <MaterialIcons name="close" size={16} color="#9BA1A6" />
                  </Pressable>
                </View>
              </View>

              {/* progress bar */}
              <View style={styles.progressBg}>
                <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: color }]} />
              </View>

              <View style={styles.cardFooter}>
                <Text style={styles.progressText}>
                  <Text style={{ fontWeight: '700', color }}>{current}</Text> / {item.goal} applications
                </Text>
                {pct >= 100 ? (
                  <Text style={[styles.statusChip, { backgroundColor: '#E8F8EE', color: '#50C878' }]}>
                    ✓ Goal met!
                  </Text>
                ) : (
                  <Text style={styles.remainingText}>{remaining} more to go</Text>
                )}
              </View>
            </View>
          );
        }}
      />

      {/* floating add button */}
      <Pressable style={styles.fab} onPress={() => setModalVisible(true)} accessibilityLabel="Add target" accessibilityRole="button">
        <MaterialIcons name="add" size={28} color="#fff" />
      </Pressable>

      {/* add target modal */}
      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)} accessibilityViewIsModal>
        <KeyboardAvoidingView style={styles.modalFlex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={styles.modalOverlay} onPress={() => setModalVisible(false)} />
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>New Target</Text>

            <Text style={styles.modalLabel}>Period</Text>
            <View style={styles.toggle}>
              {(['weekly', 'monthly'] as const).map((p) => (
                <Pressable
                  key={p}
                  style={[styles.toggleBtn, period === p && styles.toggleBtnActive]}
                  onPress={() => setPeriod(p)}
                  accessibilityLabel={`Select ${p} period`}
                >
                  <Text style={[styles.toggleText, period === p && styles.toggleTextActive]}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.modalLabel}>Category (optional)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable
                  style={[styles.pill, catId === null && styles.pillActive]}
                  onPress={() => setCatId(null)}
                  accessibilityLabel="All categories"
                >
                  <Text style={[styles.pillText, catId === null && styles.pillTextActive]}>All</Text>
                </Pressable>
                {categories.map((cat) => (
                  <Pressable
                    key={cat.id}
                    style={[styles.pill, catId === cat.id && { backgroundColor: cat.color, borderColor: cat.color }]}
                    onPress={() => setCatId(catId === cat.id ? null : cat.id)}
                    accessibilityLabel={`Select ${cat.name}`}
                  >
                    <Text style={[styles.pillText, catId === cat.id && styles.pillTextActive]}>{cat.name}</Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            <Text style={styles.modalLabel}>Goal (number of applications)</Text>
            <TextInput
              style={[styles.input, goalError && styles.inputError]}
              value={goal}
              onChangeText={(t) => { setGoal(t); setGoalError(''); }}
              keyboardType="number-pad"
              placeholder="e.g. 5"
              placeholderTextColor="#aaa"
              accessibilityLabel="Goal number input"
            />
            {goalError ? <Text style={styles.fieldError}>{goalError}</Text> : null}

            <Pressable
              style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
              onPress={handleAdd}
              disabled={saving}
              accessibilityLabel="Save target"
              accessibilityRole="button"
            >
              <Text style={styles.saveBtnText}>{saving ? 'Saving…' : 'Add Target'}</Text>
            </Pressable>
            <Pressable style={styles.cancelBtn} onPress={() => setModalVisible(false)} accessibilityLabel="Cancel">
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

// styles
const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#E8F0FA' },
  // target card
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 3,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 },
  cardPeriod: { fontSize: 16, fontWeight: '700', color: '#1A1A2E', marginBottom: 4 },
  catBadge: { borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  catBadgeText: { fontSize: 12, fontWeight: '700' },
  globalLabel: { fontSize: 12, color: '#9BA1A6', fontWeight: '600' },
  cardRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pctText: { fontSize: 18, fontWeight: '800' },
  deleteBtn: { padding: 4 },
  progressBg: { height: 10, backgroundColor: '#F0F0F0', borderRadius: 5, overflow: 'hidden', marginBottom: 10 },
  progressFill: { height: '100%', borderRadius: 5 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressText: { fontSize: 13, color: '#687076' },
  statusChip: { fontSize: 12, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4 },
  remainingText: { fontSize: 12, color: '#9BA1A6' },
  fab: {
    position: 'absolute', bottom: 24, right: 24,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: '#4A90D9', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#4A90D9', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35, shadowRadius: 10, elevation: 6,
  },
  emptyContainer: { flex: 1, justifyContent: 'center', padding: 24 },
  emptyState: { alignItems: 'center', paddingVertical: 32 },
  emptyIcon: { fontSize: 56, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: '#1A1A2E', marginBottom: 8 },
  emptyMsg: { fontSize: 14, color: '#687076', textAlign: 'center', paddingHorizontal: 24, marginBottom: 24 },
  emptyBtn: { backgroundColor: '#4A90D9', borderRadius: 4, paddingHorizontal: 24, paddingVertical: 12 },
  emptyBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  // add target modal
  modalFlex: { flex: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  modalSheet: {
    backgroundColor: '#fff', borderTopLeftRadius: 8, borderTopRightRadius: 8,
    padding: 24, paddingBottom: 40,
  },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#1A1A2E', marginBottom: 20, textAlign: 'center' },
  modalLabel: { fontSize: 13, fontWeight: '600', color: '#687076', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  toggle: { flexDirection: 'row', backgroundColor: '#F0F0F0', borderRadius: 4, padding: 3, marginBottom: 20 },
  toggleBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 4 },
  toggleBtnActive: { backgroundColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3, elevation: 2 },
  toggleText: { fontSize: 14, color: '#687076', fontWeight: '600' },
  toggleTextActive: { color: '#4A90D9' },
  pill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#E8F0FA', borderWidth: 1, borderColor: '#E0E0E0' },
  pillActive: { backgroundColor: '#4A90D9', borderColor: '#4A90D9' },
  pillText: { fontSize: 13, color: '#687076', fontWeight: '600' },
  pillTextActive: { color: '#fff' },
  input: {
    backgroundColor: '#E8F0FA', borderWidth: 1.5, borderColor: '#E0E0E0',
    borderRadius: 4, padding: 12, fontSize: 15, color: '#1A1A2E', marginBottom: 4,
  },
  inputError: { borderColor: '#FF4444' },
  fieldError: { color: '#FF4444', fontSize: 12, marginBottom: 8 },
  saveBtn: { backgroundColor: '#4A90D9', borderRadius: 4, padding: 15, alignItems: 'center', marginTop: 16 },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  cancelBtn: { alignItems: 'center', paddingVertical: 12 },
  cancelText: { color: '#687076', fontSize: 15, fontWeight: '600' },
});
