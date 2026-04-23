// dashboard screen
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { calculateStreak } from '../../utils/streak';
import { useAppContext } from '../_layout';

const STATUS_COLORS: Record<string, string> = {
  applied: '#4A90D9',
  interviewing: '#FFA500',
  offered: '#50C878',
  rejected: '#FF4444',
};

function getCurrentStatus(appId: number, logs: ReturnType<typeof useAppContext>['statusLogs']) {
  const appLogs = logs
    .filter((l) => l.applicationId === appId)
    .sort((a, b) => b.changedAt.localeCompare(a.changedAt));
  return appLogs[0]?.status ?? 'applied';
}

function getWeekStart() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return d;
}

export default function DashboardScreen() {
  const router = useRouter();
  const { currentUser, applications, statusLogs, categories } = useAppContext();
  const { colors } = useTheme();

  // derived stats for the summary cards
  const total = applications.length;

  const weekStart = getWeekStart();
  const thisWeek = applications.filter(
    (a) => new Date(a.dateApplied) >= weekStart
  ).length;

  const active = applications.filter((a) => {
    const s = getCurrentStatus(a.id, statusLogs);
    return s === 'interviewing' || s === 'offered';
  }).length;

  const offered = applications.filter(
    (a) => getCurrentStatus(a.id, statusLogs) === 'offered'
  ).length;
  const successRate = total > 0 ? Math.round((offered / total) * 100) : 0;

  // streak counter
  const streak = calculateStreak(applications);

  // three most recent apps for the list at bottom
  const recent = [...applications]
    .sort((a, b) => b.dateApplied.localeCompare(a.dateApplied))
    .slice(0, 3);

  const getCat = (id: number) => categories.find((c) => c.id === id);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={styles.container}
    >
      {/* welcome row with username and add button */}
      <View style={styles.welcomeRow}>
        <View>
          <Text style={[styles.greeting, { color: colors.subtext }]}>Welcome,</Text>
          <Text style={[styles.username, { color: colors.text }]}>
            {currentUser?.username ?? 'User'}
          </Text>
        </View>
        <Pressable
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
          onPress={() => router.push('/add')}
        >
          <MaterialIcons name="add" size={24} color="#fff" />
        </Pressable>
      </View>

      {/* Streak banner */}
      <View style={[styles.streakBanner, { backgroundColor: streak >= 7 ? '#FF6B35' : streak > 0 ? '#FFA500' : '#888' }]}>
        <Text style={styles.streakEmoji}>{streak >= 7 ? '🔥' : streak > 0 ? '⚡' : '💤'}</Text>
        <View>
          <Text style={styles.streakCount}>{streak}-day streak{streak > 0 ? '!' : ''}</Text>
          <Text style={styles.streakMsg}>
            {streak > 0
              ? `You've applied ${streak} day${streak !== 1 ? 's' : ''} in a row. Keep it up!`
              : 'Log an application today to start your streak.'}
          </Text>
        </View>
      </View>

      {/* summary stats grid */}
      <View style={styles.cardsGrid}>
        <SummaryCard
          label="Total"
          value={total}
          description="Jobs applied to"
          icon="work"
          color="#4A90D9"
          cardBg={colors.card}
          textColor={colors.text}
          subtextColor={colors.subtext}
        />
        <SummaryCard
          label="This Week"
          value={thisWeek}
          description="Applied this week"
          icon="date-range"
          color="#7B68EE"
          cardBg={colors.card}
          textColor={colors.text}
          subtextColor={colors.subtext}
        />
        <SummaryCard
          label="Active"
          value={active}
          description="Interviewing or offered"
          icon="trending-up"
          color="#FFA500"
          cardBg={colors.card}
          textColor={colors.text}
          subtextColor={colors.subtext}
        />
        <SummaryCard
          label="Success %"
          value={`${successRate}%`}
          description="Offers ÷ total apps"
          icon="emoji-events"
          color="#50C878"
          cardBg={colors.card}
          textColor={colors.text}
          subtextColor={colors.subtext}
        />
      </View>

      {/* three most recent applications */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Applications</Text>
          <Pressable onPress={() => router.push('/applications')}>
            <Text style={[styles.seeAll, { color: colors.primary }]}>See all</Text>
          </Pressable>
        </View>

        {recent.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No applications yet</Text>
            <Text style={[styles.emptyMsg, { color: colors.subtext }]}>
              Tap the + button to add your first application.
            </Text>
            <Pressable
              style={[styles.emptyBtn, { backgroundColor: colors.primary }]}
              onPress={() => router.push('/add')}
            >
              <Text style={styles.emptyBtnText}>Add Application</Text>
            </Pressable>
          </View>
        ) : (
          recent.map((app) => {
            const cat = getCat(app.categoryId);
            const status = getCurrentStatus(app.id, statusLogs);

            return (
              <Pressable
                key={app.id}
                style={[styles.appCard, { backgroundColor: colors.card }]}
                onPress={() => router.push({ pathname: '/application/[id]', params: { id: app.id } })}
              >
                <View style={[styles.catDot, { backgroundColor: cat?.color ?? '#ccc' }]} />
                <View style={styles.appInfo}>
                  <Text style={[styles.appCompany, { color: colors.text }]}>{app.company}</Text>
                  <Text style={[styles.appRole, { color: colors.subtext }]}>{app.role}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[status] + '20' }]}>
                  <Text style={[styles.statusText, { color: STATUS_COLORS[status] }]}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </Text>
                </View>
              </Pressable>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

function SummaryCard({label,value,description,icon,color,cardBg,textColor,subtextColor,
}: {
  label: string;
  value: number | string;
  description: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  color: string;
  cardBg: string;
  textColor: string;
  subtextColor: string;
}) {
  return (
    <View style={[styles.gridCard, { backgroundColor: cardBg }]}>
      <View style={[styles.iconCircle, { backgroundColor: color + '20' }]}>
        <MaterialIcons name={icon} size={20} color={color} />
      </View>

      <Text style={[styles.gridValue, { color: textColor }]}>{value}</Text>
      <Text style={[styles.gridLabel, { color: color }]}>{label}</Text>
      <Text style={[styles.gridDesc, { color: subtextColor }]}>{description}</Text>
    </View>
  );
}

// styles
const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },

  // welcome row and name
  welcomeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 8,
  },

  greeting: { fontSize: 14 },
  username: { fontSize: 22, fontWeight: '800' },

  addBtn: {
    borderRadius: 8,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },

  streakBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 8,
    padding: 14,
    marginBottom: 16,
  },

  streakEmoji: { fontSize: 32 },
  streakCount: { fontSize: 16, fontWeight: '800', color: '#fff' },
  streakMsg: { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 2 },

  // summary cards grid
  cardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },

  gridCard: {
    width: '48%',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
  },

  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },

  gridValue: {
    fontSize: 24,
    fontWeight: '800',
  },

  gridLabel: {
    fontSize: 13,
    marginTop: 4,
    fontWeight: '700',
  },

  gridDesc: {
    fontSize: 11,
    marginTop: 2,
  },

  // recent applications section
  section: { marginBottom: 24 },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },

  sectionTitle: { fontSize: 17, fontWeight: '700' },
  seeAll: { fontSize: 13, fontWeight: '600' },

  appCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 6,
    padding: 14,
    marginBottom: 8,
    elevation: 1,
  },

  catDot: { width: 10, height: 10, borderRadius: 5, marginRight: 12 },

  appInfo: { flex: 1 },

  appCompany: { fontSize: 15, fontWeight: '700' },
  appRole: { fontSize: 13, marginTop: 2 },

  statusBadge: {
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },

  statusText: { fontSize: 12, fontWeight: '700' },

  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
    borderRadius: 8,
  },

  emptyIcon: { fontSize: 48, marginBottom: 12 },

  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },

  emptyMsg: {
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 24,
    marginBottom: 20,
  },

  emptyBtn: {
    borderRadius: 4,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },

  emptyBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
});