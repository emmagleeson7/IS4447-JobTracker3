// settings screen - dark mode, notifications, export and account options
// code from FYP
import { MaterialIcons } from '@expo/vector-icons';
import { eq } from 'drizzle-orm';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { ThemeColors, useTheme } from '../../contexts/ThemeContext';
import { db } from '../../db/client';
import {applicationsTable,categoriesTable,statusLogsTable,targetsTable,usersTable,} from '../../db/schema';
import { exportApplicationsCSV } from '../../utils/csv';
import {getNotificationsEnabled,setNotificationsEnabled,} from '../../utils/notifications';
import { useAppContext } from '../_layout';

export default function SettingsScreen() {
  const router = useRouter();
  const { currentUser, setCurrentUser, applications, categories, statusLogs } = useAppContext();
  const { isDark, colors, toggle: toggleTheme } = useTheme();

  // local state for toggle and export loading
  const [notifEnabled, setNotifEnabled] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);

  // load the saved notifications preference on mount
  useEffect(() => {
    getNotificationsEnabled().then(setNotifEnabled);
  }, []);

  // toggle the daily reminder and save the preference
  const handleToggleNotifications = async (val: boolean) => {
    setNotifEnabled(val);
    await setNotificationsEnabled(val);
  };

  // builds csv rows and triggers share sheet
  const handleExportCSV = async () => {
    if (applications.length === 0) {
      Alert.alert('Nothing to export', 'Add some applications first.');
      return;
    }
    setExportLoading(true);
    try {
      // get most recent status for each application
      const statusMap: Record<number, string> = {};
      applications.forEach((app) => {
        const latest = [...statusLogs]
          .filter((l) => l.applicationId === app.id)
          .sort((a, b) => b.changedAt.localeCompare(a.changedAt))[0];
        statusMap[app.id] = latest?.status ?? 'applied';
      });

      const catMap: Record<number, string> = {};
      categories.forEach((c) => { catMap[c.id] = c.name; });

      const rows = applications.map((app) => ({
        company: app.company,
        role: app.role,
        category: catMap[app.categoryId] ?? '',
        dateApplied: app.dateApplied,
        status: statusMap[app.id],
        notes: app.notes ?? '',
      }));

      await exportApplicationsCSV(rows);
    } catch {
      Alert.alert('Export failed', 'Could not export your data. Please try again.');
    } finally {
      setExportLoading(false);
    }
  };

  // clears the current user and goes back to login
  const handleLogout = () => {
    setCurrentUser(null);
    router.replace('/login');
  };

  // deletes all user data from every table then logs out
  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This will permanently delete your account and all your data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (!currentUser) return;
            try {
              await db.delete(statusLogsTable);
              await db.delete(applicationsTable);
              await db.delete(categoriesTable);
              await db.delete(targetsTable);
              await db.delete(usersTable).where(eq(usersTable.id, currentUser.id));
              setCurrentUser(null);
              router.replace('/login');
            } catch {
              Alert.alert('Error', 'Failed to delete account. Please try again.');
            }
          },
        },
      ]
    );
  };

  const s = buildStyles(colors);

  return (
    <ScrollView style={s.bg} contentContainerStyle={s.container}>
      {/* profile card with username initial */}
      <View style={s.profileCard}>
        <View style={s.avatar}>
          <Text style={s.avatarText}>
            {currentUser?.username.charAt(0).toUpperCase() ?? '?'}
          </Text>
        </View>
        <View>
          <Text style={s.profileName}>{currentUser?.username}</Text>
          <Text style={s.profileSince}>
            Member since {currentUser?.createdAt ? currentUser.createdAt.slice(0, 10) : '-'}
          </Text>
        </View>
      </View>

      {/* dark mode toggle */}
      <View style={s.section}>
        <Text style={s.sectionTitle}>Appearance</Text>
        <View style={s.row}>
          <MaterialIcons
            name={isDark ? 'dark-mode' : 'light-mode'}
            size={22}
            color={colors.subtext}
            style={{ marginRight: 14 }}
          />
          <Text style={s.rowLabel}>Dark Mode</Text>
          <Switch
            value={isDark}
            onValueChange={toggleTheme}
            trackColor={{ false: '#E0E0E0', true: colors.primary }}
            thumbColor="#fff"
            accessibilityLabel="Toggle dark mode"
          />
        </View>
      </View>

      {/* daily reminder notification toggle */}
      <View style={s.section}>
        <Text style={s.sectionTitle}>Notifications</Text>
        <View style={s.row}>
          <MaterialIcons name="notifications" size={22} color={colors.subtext} style={{ marginRight: 14 }} />
          <View style={{ flex: 1 }}>
            <Text style={s.rowLabel}>Daily Reminder</Text>
            <Text style={s.rowSub}>Reminds you to log applications daily</Text>
          </View>
          <Switch
            value={notifEnabled}
            onValueChange={handleToggleNotifications}
            trackColor={{ false: '#E0E0E0', true: colors.primary }}
            thumbColor="#fff"
            accessibilityLabel="Toggle daily reminder"
          />
        </View>
      </View>

      {/* csv export, categories and targets links */}
      <View style={s.section}>
        <Text style={s.sectionTitle}>Data</Text>
        <SettingsRow
          icon="download"
          label={exportLoading ? 'Exporting…' : 'Export as CSV'}
          sublabel={`${applications.length} application${applications.length !== 1 ? 's' : ''} ready to export`}
          onPress={handleExportCSV}
          colors={colors}
          disabled={exportLoading}
        />
        <SettingsRow
          icon="category"
          label="Categories"
          onPress={() => router.push('/categories')}
          colors={colors}
        />
        <SettingsRow
          icon="flag"
          label="Targets"
          onPress={() => router.push('/targets')}
          colors={colors}
        />
      </View>

      {/* logout and delete account */}
      <View style={s.section}>
        <Text style={s.sectionTitle}>Account</Text>
        <SettingsRow
          icon="logout"
          label="Log Out"
          onPress={handleLogout}
          textColor="#FFA500"
          colors={colors}
          accessibilityLabel="Log out"
        />
        <SettingsRow
          icon="delete-forever"
          label="Delete Account"
          onPress={handleDeleteAccount}
          textColor="#FF4444"
          colors={colors}
          accessibilityLabel="Delete account"
        />
      </View>

    </ScrollView>
  );
}

// reusable row for each settings option
function SettingsRow({icon,label,sublabel,onPress,textColor,accessibilityLabel,disabled,colors,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  sublabel?: string;
  onPress: () => void;
  textColor?: string;
  accessibilityLabel?: string;
  disabled?: boolean;
  colors: ThemeColors;
}) {
  return (
    <Pressable
      style={[rowStyle.row, { borderTopColor: colors.border }]}
      onPress={onPress}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="button"
      disabled={disabled}
    >
      <MaterialIcons name={icon} size={22} color={textColor ?? colors.subtext} style={{ marginRight: 14 }} />
      <View style={{ flex: 1 }}>
        <Text style={[rowStyle.label, { color: textColor ?? colors.text }]}>{label}</Text>
        {sublabel ? <Text style={[rowStyle.sublabel, { color: colors.subtext }]}>{sublabel}</Text> : null}
      </View>
      <MaterialIcons name="chevron-right" size={20} color={colors.border} />
    </Pressable>
  );
}

// styles for settings row
const rowStyle = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  label: { fontSize: 15, fontWeight: '500' },
  sublabel: { fontSize: 12, marginTop: 2 },
});

// builds styles using the current theme colours
function buildStyles(colors: ThemeColors) {
  return StyleSheet.create({
    bg: { flex: 1, backgroundColor: colors.bg },
    container: { padding: 16, paddingBottom: 48 },
    profileCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.card,
      borderRadius: 8,
      padding: 20,
      marginBottom: 24,
      gap: 16,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.07,
      shadowRadius: 8,
      elevation: 3,
    },
    avatar: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: { fontSize: 24, fontWeight: '800', color: '#fff' },
    profileName: { fontSize: 18, fontWeight: '700', color: colors.text },
    profileSince: { fontSize: 13, color: colors.subtext, marginTop: 2 },
    section: {
      backgroundColor: colors.sectionBg,
      borderRadius: 6,
      marginBottom: 16,
      overflow: 'hidden',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 1,
    },
    sectionTitle: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.subtext,
      textTransform: 'uppercase',
      letterSpacing: 1,
      paddingHorizontal: 16,
      paddingTop: 14,
      paddingBottom: 6,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    rowLabel: { flex: 1, fontSize: 15, fontWeight: '500', color: colors.text },
    rowSub: { fontSize: 12, color: colors.subtext, marginTop: 1 },
    footer: { textAlign: 'center', color: colors.subtext, fontSize: 12, marginTop: 24 },
  });
}
