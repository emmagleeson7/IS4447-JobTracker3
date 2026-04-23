// applications list screen with search, category filter and date range
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {FlatList,Pressable,StyleSheet,Text,TextInput,View,} from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { useAppContext } from '../_layout';

const STATUS_COLORS: Record<string, string> = {
  applied: '#4A90D9',
  interviewing: '#FFA500',
  offered: '#50C878',
  rejected: '#FF4444',
};

function getLatestStatus(appId: number, logs: ReturnType<typeof useAppContext>['statusLogs']) {
  return (
    [...logs]
      .filter((l) => l.applicationId === appId)
      .sort((a, b) => b.changedAt.localeCompare(a.changedAt))[0]?.status ?? 'applied'
  );
}

export default function ApplicationsScreen() {
  const router = useRouter();
  const { applications, categories, statusLogs } = useAppContext();
  const { colors } = useTheme();

  // filter state
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState<number | null>(null);
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');
  const [catOpen, setCatOpen] = useState(false);

  const getCat = (id: number) => categories.find((c) => c.id === id);

  // apply search, category and date filters
  const filtered = useMemo(() => {
    return [...applications]
      .filter((a) => {
        if (search.trim()) {
          const q = search.toLowerCase();
          if (!a.company.toLowerCase().includes(q) && !a.role.toLowerCase().includes(q)) return false;
        }
        if (filterCat !== null && a.categoryId !== filterCat) return false;
        if (filterFrom && a.dateApplied < filterFrom) return false;
        if (filterTo && a.dateApplied > filterTo) return false;
        return true;
      })
      .sort((a, b) => b.dateApplied.localeCompare(a.dateApplied));
  }, [applications, search, filterCat, filterFrom, filterTo]);

  const hasFilters = search.trim() !== '' || filterCat !== null || filterFrom !== '' || filterTo !== '';

  return (
    <View style={[styles.flex, { backgroundColor: colors.bg }]}>
      {/* Search bar */}
      <View style={[styles.searchRow, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={[styles.searchBox, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
          <MaterialIcons name="search" size={18} color={colors.subtext} style={{ marginRight: 6 }} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            value={search}
            onChangeText={setSearch}
            placeholder="Search company or role…"
            placeholderTextColor={colors.subtext}
          />
          {search !== '' && (
            <Pressable onPress={() => setSearch('')}>
              <MaterialIcons name="close" size={16} color={colors.subtext} />
            </Pressable>
          )}
        </View>
        <Pressable style={[styles.addBtn, { backgroundColor: colors.primary }]} onPress={() => router.push('/add')}>
          <MaterialIcons name="add" size={22} color="#fff" />
        </Pressable>
      </View>

      {/* Category dropdown */}
      <View style={[styles.selectorWrapper, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Pressable
          style={[styles.selectorBtn, { backgroundColor: colors.inputBg, borderColor: colors.border }]}
          onPress={() => setCatOpen((o) => !o)}
        >
          <Text style={[styles.selectorText, { color: colors.text }]}>
            {filterCat === null ? 'All Categories' : (categories.find((c) => c.id === filterCat)?.name ?? 'All Categories')}
          </Text>
          <MaterialIcons name={catOpen ? 'keyboard-arrow-up' : 'keyboard-arrow-down'} size={20} color={colors.subtext} />
        </Pressable>
        {catOpen && (
          <View style={[styles.dropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Pressable
              style={[styles.dropdownItem, { borderBottomColor: colors.border }]}
              onPress={() => { setFilterCat(null); setCatOpen(false); }}
            >
              <Text style={[styles.dropdownText, { color: filterCat === null ? colors.primary : colors.text }]}>All Categories</Text>
            </Pressable>
            {categories.map((cat) => (
              <Pressable
                key={cat.id}
                style={[styles.dropdownItem, { borderBottomColor: colors.border }]}
                onPress={() => { setFilterCat(cat.id); setCatOpen(false); }}
              >
                <Text style={[styles.dropdownText, { color: filterCat === cat.id ? cat.color : colors.text }]}>{cat.name}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {/* Date range */}
      <View style={[styles.dateRow, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={[styles.dateInput, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
          <MaterialIcons name="event" size={14} color={colors.subtext} />
          <TextInput
            style={[styles.dateText, { color: colors.text }]}
            value={filterFrom}
            onChangeText={setFilterFrom}
            placeholder="From (YYYY-MM-DD)"
            placeholderTextColor={colors.subtext}
          />
        </View>
        <View style={[styles.dateInput, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
          <MaterialIcons name="event" size={14} color={colors.subtext} />
          <TextInput
            style={[styles.dateText, { color: colors.text }]}
            value={filterTo}
            onChangeText={setFilterTo}
            placeholder="To (YYYY-MM-DD)"
            placeholderTextColor={colors.subtext}
          />
        </View>
        {hasFilters && (
          <Pressable onPress={() => { setSearch(''); setFilterCat(null); setFilterFrom(''); setFilterTo(''); }}>
            <Text style={styles.clearFilters}>Clear</Text>
          </Pressable>
        )}
      </View>

      {hasFilters && (
        <View style={[styles.filterIndicator, { backgroundColor: colors.primary + '18', borderBottomColor: colors.border }]}>
          <MaterialIcons name="filter-list" size={14} color={colors.primary} />
          <Text style={[styles.filterIndicatorText, { color: colors.primary }]}>
            Filters active • {filtered.length} result{filtered.length !== 1 ? 's' : ''}
          </Text>
        </View>
      )}

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={filtered.length === 0 ? styles.emptyContainer : { padding: 16, gap: 10 }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>{hasFilters ? '🔍' : '📋'}</Text>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>{hasFilters ? 'No results' : 'No applications yet'}</Text>
            <Text style={[styles.emptyMsg, { color: colors.subtext }]}>
              {hasFilters ? 'Try adjusting your filters.' : 'Tap + to add your first application.'}
            </Text>
            {!hasFilters && (
              <Pressable style={[styles.emptyBtn, { backgroundColor: colors.primary }]} onPress={() => router.push('/add')}>
                <Text style={styles.emptyBtnText}>Add Application</Text>
              </Pressable>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const cat = getCat(item.categoryId);
          const status = getLatestStatus(item.id, statusLogs);
          return (
            <Pressable
              style={[styles.appCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => router.push({ pathname: '/application/[id]', params: { id: item.id } })}
            >
              <View style={styles.appBody}>
                <View style={styles.appTop}>
                  <Text style={[styles.appCompany, { color: colors.text }]}>{item.company}</Text>
                  <Text style={[styles.statusText, { color: STATUS_COLORS[status] }]}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </Text>
                </View>
                <Text style={[styles.appRole, { color: colors.subtext }]}>{item.role}</Text>
                <View style={styles.appMeta}>
                  {cat && (
                    <Text style={[styles.catBadgeText, { color: cat.color }]}>{cat.name}</Text>
                  )}
                  <Text style={[styles.appDate, { color: colors.subtext }]}>{item.dateApplied}</Text>
                </View>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

// styles
const styles = StyleSheet.create({
  flex: { flex: 1 },

  // search bar and add button
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
  },

  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
  },

  searchInput: { flex: 1, fontSize: 14 },

  addBtn: {
    borderRadius: 4,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },

  selectorWrapper: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    zIndex: 10,
  },

  selectorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  selectorText: { fontSize: 14 },

  dropdown: {
    borderWidth: 1,
    borderRadius: 4,
    marginTop: 4,
  },

  dropdownItem: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },

  dropdownText: { fontSize: 14 },

  // date range filter
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },

  dateInput: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },

  dateText: { flex: 1, fontSize: 12 },

  clearFilters: { color: '#FF4444', fontWeight: '700', fontSize: 13 },

  filterIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },

  filterIndicatorText: { fontSize: 12, fontWeight: '600' },

  // application list card
  appCard: {
    borderRadius: 4,
    borderWidth: 1,
    padding: 14,
  },

  appBody: { flex: 1 },
  appTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  appCompany: { fontSize: 15, fontWeight: '700', flex: 1, marginRight: 8 },
  appRole: { fontSize: 13, marginBottom: 6 },
  appMeta: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  catBadgeText: { fontSize: 12, fontWeight: '600' },
  appDate: { fontSize: 12, },
  statusText: { fontSize: 12, fontWeight: '700' },

  emptyContainer: { flex: 1, justifyContent: 'center', padding: 24 },
  emptyState: { alignItems: 'center', paddingVertical: 32 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', marginBottom: 6 },
  emptyMsg: { fontSize: 14, textAlign: 'center', paddingHorizontal: 24, marginBottom: 20 },
  emptyBtn: { borderRadius: 4, paddingHorizontal: 20, paddingVertical: 10 },
  emptyBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
