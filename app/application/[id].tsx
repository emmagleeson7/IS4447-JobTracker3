// application detail screen
import { MaterialIcons } from '@expo/vector-icons';
import { eq } from 'drizzle-orm';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { db } from '../../db/client';
import { applicationsTable, statusLogsTable } from '../../db/schema';
import { useAppContext } from '../_layout';

const STATUS_COLORS: Record<string, string> = {
  applied: '#4A90D9',
  interviewing: '#FFA500',
  offered: '#50C878',
  rejected: '#FF4444',
};

const ALL_STATUSES = ['applied', 'interviewing', 'offered', 'rejected'] as const;

export default function ApplicationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { applications, categories, statusLogs, refreshData } = useAppContext();
  const [statusModalVisible, setStatusModalVisible] = useState(false);

  // find the app, category and status logs from context
  const appId = Number(id);
  const app = applications.find((a) => a.id === appId);
  const cat = categories.find((c) => c.id === app?.categoryId);
  const logs = [...statusLogs]
    .filter((l) => l.applicationId === appId)
    .sort((a, b) => b.changedAt.localeCompare(a.changedAt));
  // most recent log entry is the current status
  const currentStatus = logs[0]?.status ?? 'applied';

  if (!app) {
    return (
      <View style={styles.centered}>
        <Text style={styles.notFound}>Application not found.</Text>
        <Pressable onPress={() => router.back()} accessibilityLabel="Go back">
          <Text style={styles.backLink}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  // adds a new status log entry when the user changes the status
  const handleUpdateStatus = async (newStatus: string) => {
    setStatusModalVisible(false);
    if (newStatus === currentStatus) return;
    await db.insert(statusLogsTable).values({
      applicationId: appId,
      status: newStatus,
      changedAt: new Date().toISOString(),
    });
    await refreshData();
  };

  // deletes the application and all its status logs
  const handleDelete = () => {
    Alert.alert(
      'Delete Application',
      `Delete ${app.company} - ${app.role}? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await db.delete(statusLogsTable).where(eq(statusLogsTable.applicationId, appId));
            await db.delete(applicationsTable).where(eq(applicationsTable.id, appId));
            await refreshData();
            router.back();
          },
        },
      ]
    );
  };

  return (
    <>
      <ScrollView style={styles.bg} contentContainerStyle={styles.container}>
        {/* company, role and current status */}
        <View style={styles.headerCard}>
          <View style={styles.headerTop}>
            {cat && (
              <View style={[styles.catBadge, { backgroundColor: cat.color + '20' }]}>
                <View style={[styles.catDot, { backgroundColor: cat.color }]} />
                <Text style={[styles.catBadgeText, { color: cat.color }]}>{cat.name}</Text>
              </View>
            )}
            <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[currentStatus] + '20' }]}>
              <Text style={[styles.statusText, { color: STATUS_COLORS[currentStatus] }]}>
                {currentStatus.charAt(0).toUpperCase() + currentStatus.slice(1)}
              </Text>
            </View>
          </View>
          <Text style={styles.company}>{app.company}</Text>
          <Text style={styles.role}>{app.role}</Text>
          <View style={styles.metaRow}>
            <MaterialIcons name="event" size={14} color="#687076" />
            <Text style={styles.metaText}>Applied {app.dateApplied}</Text>
          </View>
        </View>

        {/* notes section */}
        {app.notes ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <Text style={styles.notes}>{app.notes}</Text>
          </View>
        ) : null}

        {/* timeline of status changes */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Status History</Text>
          {logs.map((log, i) => (
            <View key={log.id} style={styles.timelineRow}>
              <View style={styles.timelineLeft}>
                <View style={[styles.timelineDot, { backgroundColor: STATUS_COLORS[log.status] }]} />
                {i < logs.length - 1 && <View style={styles.timelineLine} />}
              </View>
              <View style={styles.timelineContent}>
                <Text style={[styles.timelineStatus, { color: STATUS_COLORS[log.status] }]}>
                  {log.status.charAt(0).toUpperCase() + log.status.slice(1)}
                </Text>
                <Text style={styles.timelineDate}>{log.changedAt.slice(0, 16).replace('T', ' ')}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* update, edit and delete buttons */}
        <View style={styles.actions}>
          <Pressable
            style={[styles.actionBtn, { backgroundColor: '#4A90D9' }]}
            onPress={() => setStatusModalVisible(true)}
            accessibilityLabel="Update status"
            accessibilityRole="button"
          >
            <MaterialIcons name="update" size={18} color="#fff" />
            <Text style={styles.actionBtnText}>Update Status</Text>
          </Pressable>

          <Pressable
            style={[styles.actionBtn, { backgroundColor: '#7B68EE' }]}
            onPress={() => router.push({ pathname: '/application/[id]/edit', params: { id: appId } })}
            accessibilityLabel="Edit application"
            accessibilityRole="button"
          >
            <MaterialIcons name="edit" size={18} color="#fff" />
            <Text style={styles.actionBtnText}>Edit</Text>
          </Pressable>

          <Pressable
            style={[styles.actionBtn, { backgroundColor: '#FF4444' }]}
            onPress={handleDelete}
            accessibilityLabel="Delete application"
            accessibilityRole="button"
          >
            <MaterialIcons name="delete" size={18} color="#fff" />
            <Text style={styles.actionBtnText}>Delete</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* status picker modal */}
      <Modal
        visible={statusModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setStatusModalVisible(false)}
        accessibilityViewIsModal
      >
        <Pressable style={styles.modalOverlay} onPress={() => setStatusModalVisible(false)}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Update Status</Text>
            {ALL_STATUSES.map((s) => (
              <Pressable
                key={s}
                style={[styles.modalOption, s === currentStatus && styles.modalOptionActive]}
                onPress={() => handleUpdateStatus(s)}
                accessibilityLabel={`Set status to ${s}`}
                accessibilityRole="button"
              >
                <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[s] }]} />
                <Text style={[styles.modalOptionText, s === currentStatus && { color: STATUS_COLORS[s], fontWeight: '700' }]}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </Text>
                {s === currentStatus && <MaterialIcons name="check" size={18} color={STATUS_COLORS[s]} />}
              </Pressable>
            ))}
            <Pressable style={styles.modalCancel} onPress={() => setStatusModalVisible(false)} accessibilityLabel="Cancel">
              <Text style={styles.modalCancelText}>Cancel</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

// styles
const styles = StyleSheet.create({
  // layout
  bg: { flex: 1, backgroundColor: '#E8F0FA' },
  container: { padding: 16, paddingBottom: 40 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  notFound: { fontSize: 16, color: '#687076' },
  backLink: { color: '#4A90D9', fontSize: 15, marginTop: 8 },
  // header card (company, role, status)
  headerCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  catBadge: { flexDirection: 'row', alignItems: 'center', borderRadius: 4, paddingHorizontal: 10, paddingVertical: 4, gap: 6 },
  catDot: { width: 8, height: 8, borderRadius: 4 },
  catBadgeText: { fontSize: 12, fontWeight: '700' },
  statusBadge: { borderRadius: 4, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 12, fontWeight: '700' },
  company: { fontSize: 24, fontWeight: '800', color: '#1A1A2E', marginBottom: 4 },
  role: { fontSize: 16, color: '#687076', marginBottom: 12 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 13, color: '#687076' },
  section: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#1A1A2E', marginBottom: 12 },
  notes: { fontSize: 15, color: '#687076', lineHeight: 22 },
  timelineRow: { flexDirection: 'row', marginBottom: 4 },
  timelineLeft: { width: 24, alignItems: 'center' },
  timelineDot: { width: 12, height: 12, borderRadius: 6, marginTop: 3 },
  timelineLine: { width: 2, flex: 1, backgroundColor: '#E0E0E0', marginTop: 4 },
  timelineContent: { flex: 1, paddingLeft: 12, paddingBottom: 16 },
  timelineStatus: { fontSize: 14, fontWeight: '700' },
  timelineDate: { fontSize: 12, color: '#9BA1A6', marginTop: 2 },
  // action buttons row
  actions: { flexDirection: 'row', gap: 10 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 4,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  actionBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  // status picker modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    padding: 24,
    paddingBottom: 40,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#1A1A2E', marginBottom: 16, textAlign: 'center' },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E8F0FA',
    gap: 12,
  },
  modalOptionActive: { backgroundColor: '#E8F0FA', borderRadius: 4, paddingHorizontal: 8 },
  statusDot: { width: 12, height: 12, borderRadius: 6 },
  modalOptionText: { flex: 1, fontSize: 16, color: '#1A1A2E' },
  modalCancel: { marginTop: 16, alignItems: 'center', paddingVertical: 12 },
  modalCancelText: { fontSize: 16, color: '#687076', fontWeight: '600' },
});
