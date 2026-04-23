// IS4447 code - layout and stack setup
import { Stack, useRouter, useSegments } from 'expo-router';
import { createContext, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { ThemeProvider } from '../contexts/ThemeContext';
import { db } from '../db/client';
import {applicationsTable,categoriesTable,statusLogsTable,targetsTable,usersTable,
} from '../db/schema';
import { addExtraSampleApplications, ensureRecentApplications, naturalizeTimestamps, seedJobsIfEmpty } from '../db/seed';

// type definitions shared across the app
export type User = {
  id: number;
  username: string;
  createdAt: string;
};

export type Category = {
  id: number;
  name: string;
  color: string;
  icon: string;
};

export type Application = {
  id: number;
  company: string;
  role: string;
  categoryId: number;
  dateApplied: string;
  notes: string | null;
};

export type StatusLog = {
  id: number;
  applicationId: number;
  status: string;
  changedAt: string;
};

export type Target = {
  id: number;
  categoryId: number | null;
  period: string;
  goal: number;
};

// IS4447 code - holds all app data and a refresh function
type AppContextType = {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  applications: Application[];
  setApplications: React.Dispatch<React.SetStateAction<Application[]>>;
  categories: Category[];
  setCategories: React.Dispatch<React.SetStateAction<Category[]>>;
  statusLogs: StatusLog[];
  setStatusLogs: React.Dispatch<React.SetStateAction<StatusLog[]>>;
  targets: Target[];
  setTargets: React.Dispatch<React.SetStateAction<Target[]>>;
  refreshData: () => Promise<void>;
};

export const AppContext = createContext<AppContextType | null>(null);

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used inside AppContext.Provider');
  return ctx;
}

// redirects to login if no user is logged in, or to home if already logged in
function AuthGuard({ currentUser, isLoaded }: { currentUser: User | null; isLoaded: boolean }) {
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!isLoaded) return;
    const inAuthScreen = segments[0] === 'login' || segments[0] === 'register';
    if (!currentUser && !inAuthScreen) {
      router.replace('/login');
    } else if (currentUser && inAuthScreen) {
      router.replace('/');
    }
  }, [currentUser, isLoaded, segments]);

  return null;
}

// IS4447 code - seeds the db, loads all data then renders the app
export default function RootLayout() {
  // app state
  const [isLoaded, setIsLoaded] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [statusLogs, setStatusLogs] = useState<StatusLog[]>([]);
  const [targets, setTargets] = useState<Target[]>([]);

  // fetch all data from the db and update state
  const refreshData = async () => {
    const [apps, cats, logs, tgts] = await Promise.all([
      db.select().from(applicationsTable),
      db.select().from(categoriesTable),
      db.select().from(statusLogsTable),
      db.select().from(targetsTable),
    ]);
    setApplications(apps);
    setCategories(cats);
    setStatusLogs(logs);
    setTargets(tgts);
  };

  useEffect(() => {
    const init = async () => {
      await seedJobsIfEmpty();
      await ensureRecentApplications();
      await addExtraSampleApplications();
      await naturalizeTimestamps();
      await refreshData();
      setIsLoaded(true);
    };
    init();
  }, []);

  // loading spinner while the db initialises
  if (!isLoaded) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#E8F0FA' }}>
        <ActivityIndicator size="large" color="#4A90D9" />
      </View>
    );
  }

  return (
    <ThemeProvider>
      <AppContext.Provider
        value={{currentUser,setCurrentUser,applications,setApplications,categories,setCategories,statusLogs,setStatusLogs,targets,setTargets,refreshData,
        }}
      >
        <AuthGuard currentUser={currentUser} isLoaded={isLoaded} />
        {/* stack screen definitions */}
        <Stack screenOptions={{ headerStyle: { backgroundColor: '#fff' }, headerTintColor: '#1A1A2E', headerTitleStyle: { fontWeight: '700', fontSize: 18 }, headerShadowVisible: false }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="login" options={{ headerShown: false }} />
          <Stack.Screen name="register" options={{ headerShown: false }} />
          <Stack.Screen name="add" options={{ title: 'New Application', presentation: 'modal' }} />
          <Stack.Screen name="application/[id]" options={{ title: 'Application Detail' }} />
          <Stack.Screen name="application/[id]/edit" options={{ title: 'Edit Application' }} />
          <Stack.Screen name="categories/index" options={{ title: 'Categories' }} />
          <Stack.Screen name="categories/add" options={{ title: 'Add Category', presentation: 'modal' }} />
          <Stack.Screen name="targets" options={{ title: 'Targets' }} />
        </Stack>
      </AppContext.Provider>
    </ThemeProvider>
  );
}