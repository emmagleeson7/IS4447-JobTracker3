// IS4447 code - edit (same pattern skeleton)
import { MaterialIcons } from '@expo/vector-icons';
import { eq } from 'drizzle-orm';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {KeyboardAvoidingView,Platform,Pressable,ScrollView,StyleSheet,Text,TextInput,View,
} from 'react-native';
import { db } from '../../../db/client';
import { applicationsTable } from '../../../db/schema';
import { useAppContext } from '../../_layout';

export default function EditApplicationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { applications, categories, refreshData } = useAppContext();

  const appId = Number(id);
  const app = applications.find((a) => a.id === appId);

  const [company, setCompany] = useState(app?.company ?? '');
  const [role, setRole] = useState(app?.role ?? '');
  const [dateApplied, setDateApplied] = useState(app?.dateApplied ?? '');
  const [categoryId, setCategoryId] = useState<number | null>(app?.categoryId ?? null);
  const [notes, setNotes] = useState(app?.notes ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  if (!app) {
    return (
      <View style={styles.centered}>
        <Text style={styles.notFound}>Application not found.</Text>
      </View>
    );
  }

  const validate = () => {
    const e: Record<string, string> = {};
    if (!company.trim()) e.company = 'Company name is required.';
    if (!role.trim()) e.role = 'Role is required.';
    if (!dateApplied.match(/^\d{4}-\d{2}-\d{2}$/)) e.date = 'Date must be YYYY-MM-DD.';
    if (!categoryId) e.category = 'Please select a category.';
    return e;
  };

  // saves the updated fields to the db
  const handleSave = async () => {
    const e = validate();
    if (Object.keys(e).length > 0) { setErrors(e); return; }
    setSaving(true);
    try {
      await db
        .update(applicationsTable)
        .set({
          company: company.trim(),
          role: role.trim(),
          categoryId: categoryId!,
          dateApplied,
          notes: notes.trim() || null,
        })
        .where(eq(applicationsTable.id, appId));
      await refreshData();
      router.back();
    } catch {
      setErrors({ general: 'Failed to save. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {errors.general && (
          <View style={styles.errorBox} accessibilityRole="alert">
            <Text style={styles.errorText}>{errors.general}</Text>
          </View>
        )}

        <Field label="Company *" error={errors.company}>
          <TextInput
            style={[styles.input, errors.company && styles.inputError]}
            value={company}
            onChangeText={(t) => { setCompany(t); setErrors((e) => ({ ...e, company: '' })); }}
            placeholder="e.g. Google"
            placeholderTextColor="#aaa"
            accessibilityLabel="Company name input"
          />
        </Field>

        <Field label="Role *" error={errors.role}>
          <TextInput
            style={[styles.input, errors.role && styles.inputError]}
            value={role}
            onChangeText={(t) => { setRole(t); setErrors((e) => ({ ...e, role: '' })); }}
            placeholder="e.g. Software Engineer"
            placeholderTextColor="#aaa"
            accessibilityLabel="Role input"
          />
        </Field>

        <Field label="Date Applied * (YYYY-MM-DD)" error={errors.date}>
          <TextInput
            style={[styles.input, errors.date && styles.inputError]}
            value={dateApplied}
            onChangeText={(t) => { setDateApplied(t); setErrors((e) => ({ ...e, date: '' })); }}
            placeholder="2026-04-14"
            placeholderTextColor="#aaa"
            accessibilityLabel="Date applied input"
          />
        </Field>

        <Field label="Category *" error={errors.category}>
          <View style={styles.catGrid}>
            {categories.map((cat) => (
              <Pressable
                key={cat.id}
                style={[styles.catChip, { borderColor: cat.color }, categoryId === cat.id && { backgroundColor: cat.color }]}
                onPress={() => { setCategoryId(cat.id); setErrors((e) => ({ ...e, category: '' })); }}
                accessibilityLabel={`Select category ${cat.name}`}
                accessibilityRole="button"
              >
                <Text style={[styles.catChipText, categoryId === cat.id && { color: '#fff' }]}>{cat.name}</Text>
              </Pressable>
            ))}
          </View>
        </Field>

        <Field label="Notes (optional)">
          <TextInput
            style={[styles.input, styles.notesInput]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Any additional notes…"
            placeholderTextColor="#aaa"
            multiline
            numberOfLines={4}
            accessibilityLabel="Notes input"
          />
        </Field>

        <Pressable
          style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={saving}
          accessibilityLabel="Save changes"
          accessibilityRole="button"
        >
          <MaterialIcons name="check" size={20} color="#fff" style={{ marginRight: 6 }} />
          <Text style={styles.saveBtnText}>{saving ? 'Saving…' : 'Save Changes'}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#E8F0FA' },
  container: { padding: 20, paddingBottom: 40 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  notFound: { fontSize: 16, color: '#687076' },
  errorBox: { backgroundColor: '#FFEBEE', borderRadius: 8, padding: 12, marginBottom: 16 },
  errorText: { color: '#C62828', fontSize: 14 },
  field: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#1A1A2E', marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    color: '#1A1A2E',
  },
  inputError: { borderColor: '#FF4444' },
  notesInput: { minHeight: 100, textAlignVertical: 'top' },
  fieldError: { color: '#FF4444', fontSize: 12, marginTop: 4 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 2,
    backgroundColor: '#fff',
  },
  catChipText: { fontSize: 13, fontWeight: '600', color: '#1A1A2E' },
  saveBtn: {
    flexDirection: 'row',
    backgroundColor: '#4A90D9',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    shadowColor: '#4A90D9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
