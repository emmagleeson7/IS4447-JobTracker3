// insights screen - charts, stats and live job listings
import { MaterialIcons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import {ActivityIndicator,Dimensions,Linking,Pressable,ScrollView,StyleSheet,Text,TextInput,View,} from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { useAppContext } from '../_layout';

const { width: SCREEN_W } = Dimensions.get('window');

// colour map for each application status
const STATUS_COLORS: Record<string, string> = {
  applied: '#4A90D9',
  interviewing: '#FFA500',
  offered: '#50C878',
  rejected: '#FF4444',
};

// helper functions for grouping application data into chart buckets
type Period = 'daily' | 'weekly' | 'monthly';

function getKey(dateStr: string, period: Period) {
  const d = new Date(dateStr);
  if (period === 'daily') return dateStr;
  if (period === 'monthly')
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const day = d.getDay() || 7;
  const mon = new Date(d);
  mon.setDate(d.getDate() - day + 1);
  return mon.toISOString().slice(0, 10);
}

function getLabel(key: string, period: Period) {
  if (period === 'monthly') {
    const [y, m] = key.split('-');
    return new Date(Number(y), Number(m) - 1).toLocaleString('default', {
      month: 'short',
      year: '2-digit',
    });
  }
  if (period === 'weekly') return `W${key.slice(5)}`;
  return key.slice(5);
}

function getLatestStatus(
  appId: number,
  logs: ReturnType<typeof useAppContext>['statusLogs'],
) {
  return (
    [...logs]
      .filter((l) => l.applicationId === appId)
      .sort((a, b) => b.changedAt.localeCompare(a.changedAt))[0]?.status ??
    'applied'
  );
}

// the muse api - fetches live job listings, no api key needed

type MuseJob = {
  id: number;
  name: string;
  company: { name: string };
  locations: { name: string }[];
  refs: { landing_page: string };
  levels: { name: string }[];
  categories: { name: string }[];
};

type MuseResponse = { results: MuseJob[] };

const MUSE_CATEGORIES = [
  { label: 'All',      value: '' },
  { label: 'Software', value: 'Software Engineering' },
  { label: 'Data',     value: 'Data Science' },
  { label: 'Design',   value: 'Design' },
  { label: 'Marketing',value: 'Marketing' },
  { label: 'Product',  value: 'Product Management' },
  { label: 'Sales',    value: 'Sales' },
];

const MUSE_LOCATIONS = [
  { label: 'Anywhere',   value: '' },
  { label: 'Remote',     value: 'Flexible / Remote' },
  { label: 'New York',   value: 'New York, NY' },
  { label: 'San Fran',   value: 'San Francisco, CA' },
  { label: 'London',     value: 'London, United Kingdom' },
  { label: 'Chicago',    value: 'Chicago, IL' },
  { label: 'Austin',     value: 'Austin, TX' },
];

const MUSE_LEVELS = [
  { label: 'All Levels', value: '' },
  { label: 'Entry',      value: 'Entry Level' },
  { label: 'Mid',        value: 'Mid Level' },
  { label: 'Senior',     value: 'Senior Level' },
];

function useMuseJobs(catIdx: number, levelIdx: number, locationIdx: number) {
  const [jobs, setJobs] = useState<MuseJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({ page: '0', page_size: '20', descending: 'true' });
    if (MUSE_CATEGORIES[catIdx].value)  params.set('category', MUSE_CATEGORIES[catIdx].value);
    if (MUSE_LEVELS[levelIdx].value)    params.set('level', MUSE_LEVELS[levelIdx].value);
    if (MUSE_LOCATIONS[locationIdx].value) params.set('location', MUSE_LOCATIONS[locationIdx].value);

    fetch(`https://www.themuse.com/api/public/jobs?${params.toString()}`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<MuseResponse>;
      })
      .then((data) => {
        if (!cancelled) setJobs(data.results ?? []);
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [catIdx, levelIdx, locationIdx]);

  return { jobs, loading, error };
}

// main insights screen

export default function InsightsScreen() {
  const { applications, categories, statusLogs } = useAppContext();
  const { colors } = useTheme();

  // Analytics state
  const [period, setPeriod] = useState<Period>('weekly');

  // Job market state
  const [catIdx, setCatIdx] = useState(0);
  const [levelIdx, setLevelIdx] = useState(0);
  const [locationIdx, setLocationIdx] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const { jobs: rawJobResults, loading: jobsLoading, error: jobsError } = useMuseJobs(catIdx, levelIdx, locationIdx);

  const jobResults = useMemo(() => {
    let results = rawJobResults;

    // Strict location filter - only show jobs that actually list the chosen location
    const locValue = MUSE_LOCATIONS[locationIdx].value;
    if (locValue) {
      results = results.filter((j) =>
        j.locations.some((l) => l.name === locValue),
      );
    }

    // Search filter - title or company
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      results = results.filter(
        (j) =>
          j.name.toLowerCase().includes(q) ||
          j.company.name.toLowerCase().includes(q),
      );
    }

    return results;
  }, [rawJobResults, searchQuery, locationIdx]);

// analytcis
  const barData = useMemo(() => {
    const map = new Map<string, number>();
    applications.forEach((a) => {
      const key = getKey(a.dateApplied, period);
      map.set(key, (map.get(key) ?? 0) + 1);
    });
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-8);
  }, [applications, period]);

  const maxBar = Math.max(1, ...barData.map(([, v]) => v));

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const weekStartStr = (() => {
    const d = new Date(now);
    const day = d.getDay() || 7;
    d.setDate(d.getDate() - day + 1);
    return d.toISOString().slice(0, 10);
  })();
  const monthStr = todayStr.slice(0, 7);

  const dailyCount = applications.filter((a) => a.dateApplied === todayStr).length;
  const weeklyCount = applications.filter((a) => a.dateApplied >= weekStartStr).length;
  const monthlyCount = applications.filter((a) => a.dateApplied.startsWith(monthStr)).length;

  const catData = useMemo(() => {
    const map = new Map<number, number>();
    applications.forEach((a) => map.set(a.categoryId, (map.get(a.categoryId) ?? 0) + 1));
    return categories
      .map((c) => ({ cat: c, count: map.get(c.id) ?? 0 }))
      .filter((d) => d.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [applications, categories]);

  const totalCat = catData.reduce((s, d) => s + d.count, 0) || 1;

  const statusBreakdown = useMemo(() => {
    const map: Record<string, number> = { applied: 0, interviewing: 0, offered: 0, rejected: 0 };
    applications.forEach((a) => {
      const s = getLatestStatus(a.id, statusLogs);
      map[s] = (map[s] ?? 0) + 1;
    });
    return map;
  }, [applications, statusLogs]);

  const topCat = catData[0]?.cat.name ?? '-';
  const successRate =
    applications.length > 0
      ? Math.round((statusBreakdown.offered / applications.length) * 100)
      : 0;



  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={styles.container}
    >
      {/* period summary cards */}
      <View style={styles.cardsRow}>
        {[
          { label: 'Today', count: dailyCount, icon: 'today' as const },
          { label: 'This Week', count: weeklyCount, icon: 'date-range' as const },
          { label: 'This Month', count: monthlyCount, icon: 'calendar-month' as const },
        ].map(({ label, count, icon }) => (
          <View key={label} style={[styles.periodCard, { backgroundColor: colors.card }]}>
            <MaterialIcons name={icon} size={20} color={colors.primary} />
            <Text style={[styles.periodCount, { color: colors.text }]}>{count}</Text>
            <Text style={[styles.periodLabel, { color: colors.subtext }]}>{label}</Text>
          </View>
        ))}
      </View>

      {/* period toggle */}
      <View style={[styles.toggle, { backgroundColor: colors.border }]}>
        {(['daily', 'weekly', 'monthly'] as Period[]).map((p) => (
          <Pressable
            key={p}
            style={[
              styles.toggleBtn,
              period === p && [styles.toggleBtnActive, { backgroundColor: colors.card }],
            ]}
            onPress={() => setPeriod(p)}
          >
            <Text
              style={[
                styles.toggleText,
                { color: colors.subtext },
                period === p && { color: colors.primary, fontWeight: '700' },
              ]}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* bar chart */}
      <View style={[styles.chartCard, { backgroundColor: colors.card }]}>
        <Text style={[styles.chartTitle, { color: colors.text }]}>
          Applications over time ({period})
        </Text>
        {barData.length === 0 ? (
          <View style={styles.chartEmpty}>
            <Text style={styles.emptyIcon}>📊</Text>
            <Text style={[styles.emptyMsg, { color: colors.subtext }]}>
              No data yet. Add applications to see the chart.
            </Text>
          </View>
        ) : (
          <View style={styles.barChart}>
            {barData.map(([key, val]) => {
              const barH = Math.max(6, (val / maxBar) * 120);
              return (
                <View key={key} style={styles.barCol}>
                  <Text style={[styles.barValue, { color: colors.primary }]}>{val}</Text>
                  <View style={[styles.bar, { height: barH, backgroundColor: colors.primary }]} />
                  <Text style={[styles.barLabel, { color: colors.subtext }]}>
                    {getLabel(key, period)}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* category breakdown */}
      <View style={[styles.chartCard, { backgroundColor: colors.card }]}>
        <Text style={[styles.chartTitle, { color: colors.text }]}>By category</Text>
        {catData.length === 0 ? (
          <View style={styles.chartEmpty}>
            <Text style={[styles.emptyMsg, { color: colors.subtext }]}>No data yet.</Text>
          </View>
        ) : (
          catData.map(({ cat, count }) => {
            const pct = Math.round((count / totalCat) * 100);
            return (
              <View key={cat.id} style={styles.catRow}>
                <View style={[styles.catDot, { backgroundColor: cat.color }]} />
                <Text style={[styles.catName, { color: colors.text }]}>{cat.name}</Text>
                <View style={[styles.catBarBg, { backgroundColor: colors.border }]}>
                  <View
                    style={[styles.catBarFill, { width: `${pct}%`, backgroundColor: cat.color }]}
                  />
                </View>
                <Text style={[styles.catPct, { color: colors.subtext }]}>
                  {count} ({pct}%)
                </Text>
              </View>
            );
          })
        )}
      </View>

      {/* status breakdown */}
      <View style={[styles.chartCard, { backgroundColor: colors.card }]}>
        <Text style={[styles.chartTitle, { color: colors.text }]}>Status breakdown</Text>
        {Object.entries(statusBreakdown).map(([s, n]) => (
          <View key={s} style={[styles.statusRow, { borderTopColor: colors.border }]}>
            <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[s] }]} />
            <Text style={[styles.statusRowLabel, { color: colors.text }]}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </Text>
            <Text style={[styles.statusRowCount, { color: STATUS_COLORS[s] }]}>{n}</Text>
          </View>
        ))}
      </View>

      {/* key stats */}
      <View style={[styles.chartCard, { backgroundColor: colors.card }]}>
        <Text style={[styles.chartTitle, { color: colors.text }]}>Key stats</Text>
        {[
          { label: 'Success Rate', value: `${successRate}%`, color: '#50C878' },
          { label: 'Most Active Category', value: topCat, color: '#4A90D9' },
          { label: 'Total Applications', value: String(applications.length), color: '#7B68EE' },
        ].map(({ label, value, color }) => (
          <View key={label} style={[styles.statRow, { borderTopColor: colors.border }]}>
            <Text style={[styles.statLabel, { color: colors.text }]}>{label}</Text>
            <Text style={[styles.statValue, { color }]}>{value}</Text>
          </View>
        ))}
      </View>

      {/* job market */}
      <View style={[styles.chartCard, { backgroundColor: colors.card }]}>
        {/* header */}
        <View style={styles.jobHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.chartTitle, { color: colors.text, marginBottom: 2 }]}>
              Job Market
            </Text>
            <Text style={[styles.jobSub, { color: colors.subtext }]}>
              Live global roles - powered by The Muse
            </Text>
          </View>
          <View style={[styles.liveBadge, { backgroundColor: colors.primary + '20' }]}>
            <View style={[styles.liveDot, { backgroundColor: colors.primary }]} />
            <Text style={[styles.liveText, { color: colors.primary }]}>LIVE</Text>
          </View>
        </View>

        {/* Search */}
        <View style={[styles.searchBar, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
          <MaterialIcons name="search" size={18} color={colors.subtext} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search job title or company…"
            placeholderTextColor={colors.subtext}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')}>
              <MaterialIcons name="close" size={16} color={colors.subtext} />
            </Pressable>
          )}
        </View>

        {/* filter */}
        <Text style={[styles.filterLabel, { color: colors.subtext }]}>Category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {MUSE_CATEGORIES.map(({ label }, i) => (
            <Pressable
              key={label}
              style={[
                styles.pill,
                { borderColor: colors.border, backgroundColor: colors.bg },
                catIdx === i && { backgroundColor: colors.primary, borderColor: colors.primary },
              ]}
              onPress={() => setCatIdx(i)}
            >
              <Text style={[styles.pillText, { color: colors.subtext }, catIdx === i && { color: '#fff' }]}>
                {label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* filter */}
        <Text style={[styles.filterLabel, { color: colors.subtext }]}>Level</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {MUSE_LEVELS.map(({ label }, i) => (
            <Pressable
              key={label}
              style={[
                styles.pill,
                { borderColor: colors.border, backgroundColor: colors.bg },
                levelIdx === i && { backgroundColor: colors.primary, borderColor: colors.primary },
              ]}
              onPress={() => setLevelIdx(i)}
            >
              <Text style={[styles.pillText, { color: colors.subtext }, levelIdx === i && { color: '#fff' }]}>
                {label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* filter */}
        <Text style={[styles.filterLabel, { color: colors.subtext }]}>Location</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {MUSE_LOCATIONS.map(({ label }, i) => (
            <Pressable
              key={label}
              style={[
                styles.pill,
                { borderColor: colors.border, backgroundColor: colors.bg },
                locationIdx === i && { backgroundColor: colors.primary, borderColor: colors.primary },
              ]}
              onPress={() => setLocationIdx(i)}
            >
              <Text style={[styles.pillText, { color: colors.subtext }, locationIdx === i && { color: '#fff' }]}>
                {label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* loading */}
        {jobsLoading && (
          <View style={styles.centred}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.emptyMsg, { color: colors.subtext, marginTop: 10 }]}>Fetching live listings…</Text>
          </View>
        )}

        {/* Error */}
        {!jobsLoading && jobsError && (
          <View style={styles.centred}>
            <Text style={styles.emptyIcon}>📡</Text>
            <Text style={[styles.emptyMsg, { color: colors.subtext }]}>
              Could not load listings. Check your connection.
            </Text>
          </View>
        )}

        {/* no results */}
        {!jobsLoading && !jobsError && jobResults.length === 0 && (
          <View style={styles.centred}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={[styles.emptyMsg, { color: colors.subtext }]}>
              No results for this combination. Try a different filter.
            </Text>
          </View>
        )}

        {/* job list */}
        {!jobsLoading && !jobsError && jobResults.map((job, index) => (
          <Pressable
            key={job.id}
            style={[styles.jobCard, { borderTopColor: colors.border }, index === 0 && { borderTopWidth: 0 }]}
            onPress={() => Linking.openURL(job.refs.landing_page)}
            accessibilityLabel={`${job.name} at ${job.company.name}`}
            accessibilityRole="button"
          >
            <View style={styles.jobBody}>
              <Text style={[styles.jobTitle, { color: colors.text }]} numberOfLines={2}>
                {job.name}
              </Text>
              <Text style={[styles.jobCompany, { color: colors.primary }]}>
                {job.company.name}
              </Text>
              <View style={styles.metaRow}>
                {job.locations.length > 0 && (
                  <View style={styles.metaItem}>
                    <MaterialIcons name="location-on" size={12} color={colors.subtext} />
                    <Text style={[styles.metaText, { color: colors.subtext }]}>
                      {job.locations.map((l) => l.name).join('- ')}
                    </Text>
                  </View>
                )}
              </View>
              {job.levels.length > 0 && (
                <View style={[styles.catBadge, { backgroundColor: colors.primary + '15' }]}>
                  <Text style={[styles.catBadgeText, { color: colors.primary }]}>
                    {job.levels[0].name}
                  </Text>
                </View>
              )}
            </View>
            <MaterialIcons name="open-in-new" size={18} color={colors.subtext} />
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },

  // period cards
  cardsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  periodCard: {
    flex: 1, borderRadius: 6, padding: 14, alignItems: 'center',
    elevation: 1,
  },
  periodCount: { fontSize: 22, fontWeight: '800', marginTop: 4 },
  periodLabel: { fontSize: 11, fontWeight: '600', marginTop: 2 },

  toggle: { flexDirection: 'row', borderRadius: 4, padding: 3, marginBottom: 16 },
  toggleBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 4 },
  toggleBtnActive: {
    elevation: 1,
  },
  toggleText: { fontSize: 13, fontWeight: '600' },

  chartCard: {
    borderRadius: 8, padding: 16, marginBottom: 16,
    elevation: 1,
  },
  chartTitle: { fontSize: 15, fontWeight: '700', marginBottom: 14 },
  chartEmpty: { alignItems: 'center', paddingVertical: 24 },
  emptyIcon: { fontSize: 38, marginBottom: 8 },
  emptyMsg: { fontSize: 13, textAlign: 'center' },

  barChart: {
    flexDirection: 'row', alignItems: 'flex-end',
    justifyContent: 'space-around', height: 160, paddingBottom: 4,
  },
  barCol: { alignItems: 'center', flex: 1 },
  bar: { width: 18, borderRadius: 2 },
  barValue: { fontSize: 10, fontWeight: '700', marginBottom: 2 },
  barLabel: { fontSize: 9, marginTop: 4, textAlign: 'center' },

  catRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  catDot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  catName: { width: 100, fontSize: 13, fontWeight: '500' },
  catBarBg: { flex: 1, height: 6, borderRadius: 2, marginHorizontal: 8, overflow: 'hidden' },
  catBarFill: { height: '100%', borderRadius: 2 },
  catPct: { fontSize: 12, width: 64, textAlign: 'right' },

  statusRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 10, borderTopWidth: 1,
  },
  statusDot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  statusRowLabel: { flex: 1, fontSize: 14 },
  statusRowCount: { fontSize: 14, fontWeight: '700' },

  statRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 10, borderTopWidth: 1,
  },
  statLabel: { flex: 1, fontSize: 14 },
  statValue: { fontSize: 14, fontWeight: '700' },

  jobHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  jobSub: { fontSize: 12 },
  liveBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderRadius: 4, paddingHorizontal: 8, paddingVertical: 4, marginLeft: 8,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3 },
  liveText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },

  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderWidth: 1, borderRadius: 4, paddingHorizontal: 12,
    paddingVertical: 8, marginBottom: 16,
  },
  searchInput: { flex: 1, fontSize: 14 },

  filterLabel: {
    fontSize: 11, fontWeight: '700', textTransform: 'uppercase',
    letterSpacing: 0.5, marginBottom: 8,
  },
  filterRow: { gap: 8, paddingBottom: 14 },
  pill: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
    borderWidth: 1,
  },
  pillText: { fontSize: 13, fontWeight: '600' },

  centred: { alignItems: 'center', paddingVertical: 24, gap: 8 },
  jobCard: {
    flexDirection: 'row', alignItems: 'center',
    borderTopWidth: 1, paddingVertical: 14, gap: 10,
  },
  jobBody: { flex: 1 },
  jobTitle: { fontSize: 14, fontWeight: '700', marginBottom: 3, lineHeight: 20 },
  jobCompany: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  metaRow: { flexDirection: 'row', gap: 12, marginBottom: 6 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  metaText: { fontSize: 11 },
  catBadge: {
    alignSelf: 'flex-start', borderRadius: 4,
    paddingHorizontal: 8, paddingVertical: 3,
  },
  catBadgeText: { fontSize: 11, fontWeight: '700' },
});
