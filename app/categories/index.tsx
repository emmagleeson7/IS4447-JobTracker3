// categories list screen
import { MaterialIcons } from '@expo/vector-icons';
import { eq } from 'drizzle-orm';
import { useRouter } from 'expo-router';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { db } from '../../db/client';
import { categoriesTable } from '../../db/schema';
import { useAppContext } from '../_layout';

export default function CategoriesScreen() {
  const router = useRouter();
  const { categories, applications, refreshData } = useAppContext();

  // blocks deletion if the category is still used by applications
  const handleDelete = (catId: number, catName: string) => {
    const inUse = applications.some((a) => a.categoryId === catId);
    if (inUse) {
      Alert.alert(
        'Cannot Delete',
        `"${catName}" is used by ${applications.filter((a) => a.categoryId === catId).length} application(s). Remove those applications first.`
      );
      return;
    }
    Alert.alert('Delete Category', `Delete "${catName}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await db.delete(categoriesTable).where(eq(categoriesTable.id, catId));
          await refreshData();
        },
      },
    ]);
  };

  return (
    <View style={styles.flex}>
      <FlatList
        data={categories}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={categories.length === 0 ? styles.emptyContainer : { padding: 16, gap: 10 }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🏷️</Text>
            <Text style={styles.emptyTitle}>No categories yet</Text>
            <Text style={styles.emptyMsg}>Categories help organise your applications.</Text>
            <Pressable
              style={styles.emptyBtn}
              onPress={() => router.push('/categories/add')}
              accessibilityLabel="Add first category"
              accessibilityRole="button"
            >
              <Text style={styles.emptyBtnText}>Add Category</Text>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => {
          // count how many apps use this category
          const count = applications.filter((a) => a.categoryId === item.id).length;
          // category list row
          return (
            <View style={styles.row}>
              {/* colour */}
              <View style={[styles.colorSwatch, { backgroundColor: item.color }]} />
              <View style={styles.rowInfo}>
                <Text style={styles.rowName}>{item.name}</Text>
                <Text style={styles.rowCount}>{count} application{count !== 1 ? 's' : ''}</Text>
              </View>
              {/* edit button */}
              <Pressable
                style={styles.editBtn}
                onPress={() => router.push({ pathname: '/categories/add', params: { id: item.id } })}
                accessibilityLabel={`Edit ${item.name}`}
                accessibilityRole="button"
              >
                <MaterialIcons name="edit" size={18} color="#7B68EE" />
              </Pressable>
              {/* delete button */}
              <Pressable
                style={styles.deleteBtn}
                onPress={() => handleDelete(item.id, item.name)}
                accessibilityLabel={`Delete ${item.name}`}
                accessibilityRole="button"
              >
                <MaterialIcons name="delete-outline" size={18} color="#FF4444" />
              </Pressable>
            </View>
          );
        }}
      />

      {/* floating add button */}
      <Pressable
        style={styles.fab}
        onPress={() => router.push('/categories/add')}
        accessibilityLabel="Add category"
        accessibilityRole="button"
      >
        <MaterialIcons name="add" size={28} color="#fff" />
      </Pressable>
    </View>
  );
}

// styles
const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#E8F0FA' },
  // category row card
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 6,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  colorSwatch: { width: 32, height: 32, borderRadius: 8, marginRight: 12 },
  rowInfo: { flex: 1 },
  rowName: { fontSize: 15, fontWeight: '700', color: '#1A1A2E' },
  rowCount: { fontSize: 12, color: '#687076', marginTop: 2 },
  editBtn: { padding: 8, marginRight: 4 },
  deleteBtn: { padding: 8 },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#4A90D9',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4A90D9',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  // empty state
  emptyContainer: { flex: 1, justifyContent: 'center', padding: 24 },
  emptyState: { alignItems: 'center', paddingVertical: 32 },
  emptyIcon: { fontSize: 56, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: '#1A1A2E', marginBottom: 8 },
  emptyMsg: { fontSize: 14, color: '#687076', textAlign: 'center', paddingHorizontal: 24, marginBottom: 24 },
  emptyBtn: { backgroundColor: '#4A90D9', borderRadius: 4, paddingHorizontal: 24, paddingVertical: 12 },
  emptyBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
