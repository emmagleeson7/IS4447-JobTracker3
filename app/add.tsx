// add new application screen
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {KeyboardAvoidingView,Platform,Pressable,ScrollView,StyleSheet,Text,TextInput,View,} from 'react-native';
import { db } from '../db/client';
import { applicationsTable, statusLogsTable } from '../db/schema';
import { useAppContext } from './_layout';

export default function AddApplicationScreen() {
  const router = useRouter();
  const { categories, refreshData } = useAppContext();

  // form state
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [dateApplied, setDateApplied] = useState(new Date().toISOString().slice(0, 10));
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // makes sure all required fields are filled in before saving
  const validate = () => {
    const e: Record<string, string> = {};
    if (!company.trim()) e.company = 'Company name is required.';
    if (!role.trim()) e.role = 'Role is required.';
    if (!dateApplied.match(/^\d{4}-\d{2}-\d{2}$/)) e.date = 'Date must be YYYY-MM-DD.';
    if (!categoryId) e.category = 'Please select a category.';
    return e;
  };

  // saves the application and an initial 'applied' status log
  const handleSave = async () => {
    const e = validate();
    if (Object.keys(e).length > 0) { setErrors(e); return; }
    setSaving(true);
    try {
      await db.insert(applicationsTable).values({
        company: company.trim(),
        role: role.trim(),
        categoryId: categoryId!,
        dateApplied,
        notes: notes.trim() || null,
      });
      const apps = await db.select().from(applicationsTable);
      const newApp = apps[apps.length - 1];
      await db.insert(statusLogsTable).values({
        applicationId: newApp.id,
        status: 'applied',
        changedAt: new Date().toISOString(),
      });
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

        {/* company field */}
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

        {/* role field */}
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

        {/* date applied field */}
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

        {/* category picker */}
        <Field label="Category *" error={errors.category}>
          {categories.length === 0 ? (
            <View style={styles.noCategories}>
              <Text style={styles.noCategoriesText}>No categories yet. </Text>
              <Pressable onPress={() => router.push('/categories')} accessibilityLabel="Add a category">
                <Text style={styles.noCategoriesLink}>Add one first →</Text>
              </Pressable>
            </View>
          ) : (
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
          )}
        </Field>

        {/* notes field */}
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

        {/* save button */}
        <Pressable
          style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={saving}
          accessibilityLabel="Save application"
          accessibilityRole="button"
        >
          <MaterialIcons name="check" size={20} color="#fff" style={{ marginRight: 6 }} />
          <Text style={styles.saveBtnText}>{saving ? 'Saving…' : 'Save Application'}</Text>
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

// styles
const styles = StyleSheet.create({
  // layout
  flex: { flex: 1, backgroundColor: '#E8F0FA' },
  container: { padding: 20, paddingBottom: 40 },
  // error banner
  errorBox: { backgroundColor: '#FFEBEE', borderRadius: 4, padding: 12, marginBottom: 16 },
  errorText: { color: '#C62828', fontSize: 14 },
  // form fields
  field: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#1A1A2E', marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: 4,
    padding: 12,
    fontSize: 15,
    color: '#1A1A2E',
  },
  inputError: { borderColor: '#FF4444' },
  notesInput: { minHeight: 100, textAlignVertical: 'top' },
  fieldError: { color: '#FF4444', fontSize: 12, marginTop: 4 },
  // category chips
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 2,
    backgroundColor: '#fff',
  },
  catChipText: { fontSize: 13, fontWeight: '600', color: '#1A1A2E' },
  noCategories: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  noCategoriesText: { fontSize: 14, color: '#687076' },
  noCategoriesLink: { fontSize: 14, color: '#4A90D9', fontWeight: '600' },
  saveBtn: {
    flexDirection: 'row',
    backgroundColor: '#4A90D9',
    borderRadius: 4,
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
