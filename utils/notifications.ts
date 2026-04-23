// code from FYP
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

const STORAGE_KEY = '@jobtracker/notifications_enabled';

// tells expo how to display notifications when the app is open
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

// reads the saved notifications preference from storage
export async function getNotificationsEnabled(): Promise<boolean> {
  const val = await AsyncStorage.getItem(STORAGE_KEY);
  return val === 'true';
}

// saves the preference and schedules or cancels the reminder
export async function setNotificationsEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, String(enabled));
  if (enabled) {
    await scheduleDailyReminder();
  } else {
    await cancelDailyReminder();
  }
}

// schedules a daily reminder at 9am
export async function scheduleDailyReminder(): Promise<void> {
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return;

  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Job Search Reminder',
      body: "Keep the momentum going - log any applications from today!",
    },
    trigger: null,
  });
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Job Search Reminder',
      body: "Keep the momentum going - log any applications from today!",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: 9,
      minute: 0,
    },
  });
}

// cancels all scheduled notifications
export async function cancelDailyReminder(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
