// add or edit a category screen
// code from FYP
import { MaterialIcons } from '@expo/vector-icons';
import { eq } from 'drizzle-orm';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {KeyboardAvoidingView,Platform,Pressable,ScrollView,StyleSheet,Text,TextInput,View,
} from 'react-native';
import { db } from '../../db/client';
import { categoriesTable } from '../../db/schema';
import { useAppContext } from '../_layout';

const PRESET_COLORS = [
  '#4A90D9', '#7B68EE', '#50C878', '#FFA500',
  '#FF4444', '#FF69B4', '#20B2AA', '#D4A017',
];

const PRESET_ICONS: { name: string; icon: keyof typeof MaterialIcons.glyphMap }[] = [
  { name: 'code-slash', icon: 'code' },
  { name: 'analytics', icon: 'bar-chart' },
  { name: 'bulb', icon: 'lightbulb' },
  { name: 'briefcase', icon: 'work' },
  { name: 'design', icon: 'design-services' },
  { name: 'finance', icon: 'attach-money' },
  { name: 'science', icon: 'science' },
  { name: 'people', icon: 'people' },
];

export default function AddCategoryScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { categories, refreshData } = useAppContext();

  // load existing category if editing
  const existing = id ? categories.find((c) => c.id === Number(id)) : null;
  const isEdit = !!existing;

  // form state
  const [name, setName] = useState(existing?.name ?? '');
  const [color, setColor] = useState(existing?.color ?? PRESET_COLORS[0]);
  const [icon, setIcon] = useState(existing?.icon ?? PRESET_ICONS[0].name);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // validation
  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Category name is required.';
    return e;
  };

  const handleSave = async () => {
    const e = validate();
    if (Object.keys(e).length > 0) { setErrors(e); return; }
    setSaving(true);
    try {
      if (isEdit) {
        await db.update(categoriesTable)
          .set({ name: name.trim(), color, icon })
          .where(eq(categoriesTable.id, Number(id)));
      } else {
        await db.insert(categoriesTable).values({ name: name.trim(), color, icon });
      }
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

        {/* live preview of the category */}
        <View style={[styles.preview, { backgroundColor: color + '15', borderColor: color }]}>
          <View style={[styles.previewSwatch, { backgroundColor: color }]}>
            <MaterialIcons name={PRESET_ICONS.find((i) => i.name === icon)?.icon ?? 'work'} size={24} color="#fff" />
          </View>
          <Text style={[styles.previewName, { color }]}>{name || 'Category Name'}</Text>
        </View>

        {/* name input */}
        <View style={styles.field}>
          <Text style={styles.label}>Name *</Text>
          <TextInput
            style={[styles.input, errors.name && styles.inputError]}
            value={name}
            onChangeText={(t) => { setName(t); setErrors((e) => ({ ...e, name: '' })); }}
            placeholder="e.g. Software Engineering"
            placeholderTextColor="#aaa"
            accessibilityLabel="Category name input"
          />
          {errors.name ? <Text style={styles.fieldError}>{errors.name}</Text> : null}
        </View>

        {/* colour picker */}
        <View style={styles.field}>
          <Text style={styles.label}>Colour</Text>
          <View style={styles.swatchRow}>
            {PRESET_COLORS.map((c) => (
              <Pressable
                key={c}
                style={[styles.swatch, { backgroundColor: c }, color === c && styles.swatchSelected]}
                onPress={() => setColor(c)}
                accessibilityLabel={`Select colour ${c}`}
                accessibilityRole="button"
              >
                {color === c && <MaterialIcons name="check" size={16} color="#fff" />}
              </Pressable>
            ))}
          </View>
        </View>

        {/* icon picker */}
        <View style={styles.field}>
          <Text style={styles.label}>Icon</Text>
          <View style={styles.iconRow}>
            {PRESET_ICONS.map((preset) => (
              <Pressable
                key={preset.name}
                style={[styles.iconChip, icon === preset.name && { backgroundColor: color, borderColor: color }]}
                onPress={() => setIcon(preset.name)}
                accessibilityLabel={`Select icon ${preset.name}`}
                accessibilityRole="button"
              >
                <MaterialIcons
                  name={preset.icon}
                  size={22}
                  color={icon === preset.name ? '#fff' : '#687076'}
                />
              </Pressable>
            ))}
          </View>
        </View>

        {/* save button */}
        <Pressable
          style={[styles.saveBtn, { backgroundColor: color }, saving && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={saving}
          accessibilityLabel={isEdit ? 'Save changes' : 'Create category'}
          accessibilityRole="button"
        >
          <MaterialIcons name="check" size={20} color="#fff" style={{ marginRight: 6 }} />
          <Text style={styles.saveBtnText}>{saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Category'}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// styles
const styles = StyleSheet.create({
  // layout
  flex: { flex: 1, backgroundColor: '#E8F0FA' },
  container: { padding: 20, paddingBottom: 40 },
  errorBox: { backgroundColor: '#FFEBEE', borderRadius: 4, padding: 12, marginBottom: 16 },
  errorText: { color: '#C62828', fontSize: 14 },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 2,
    padding: 16,
    marginBottom: 24,
    gap: 14,
  },
  previewSwatch: { width: 48, height: 48, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  previewName: { fontSize: 18, fontWeight: '700' },
  field: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#1A1A2E', marginBottom: 8 },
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
  fieldError: { color: '#FF4444', fontSize: 12, marginTop: 4 },
  swatchRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  swatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'transparent',
  },
  swatchSelected: { borderColor: '#1A1A2E' },
  iconRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  iconChip: {
    width: 48,
    height: 48,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#E0E0E0',
  },
  saveBtn: {
    flexDirection: 'row',
    borderRadius: 4,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
