// mock expo-sqlite 
jest.mock('expo-sqlite', () => ({
  openDatabaseSync: () => ({ execSync: jest.fn() }),
}));

// mock db/client
jest.mock('../db/client', () => ({ db: {} }));

// Mock db/seed 
jest.mock('../db/seed', () => ({
  seedJobsIfEmpty: jest.fn().mockResolvedValue(undefined),
}));

// mock expo-router
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn() }),
  useLocalSearchParams: () => ({}),
  useSegments: () => [],
  Link: ({ children }: { children: React.ReactNode }) => children,
}));

// Mock @expo/vector-icons
jest.mock('@expo/vector-icons', () => ({
  MaterialIcons: 'MaterialIcons',
}));

import { render, screen } from '@testing-library/react-native';
import React from 'react';
import ApplicationsScreen from '../app/(tabs)/applications';
import type { Application, Category, StatusLog, Target, User } from '../app/_layout';
import { AppContext } from '../app/_layout';

// mock data
const MOCK_CATEGORIES: Category[] = [
  { id: 1, name: 'Software Engineering', color: '#4A90D9', icon: 'code' },
  { id: 2, name: 'Data Science', color: '#7B68EE', icon: 'analytics' },
];

const MOCK_APPLICATIONS: Application[] = [
  { id: 1, company: 'Google', role: 'Software Engineer', categoryId: 1, dateApplied: '2026-04-01', notes: null },
  { id: 2, company: 'Stripe', role: 'Data Analyst', categoryId: 2, dateApplied: '2026-04-05', notes: 'Dream company' },
  { id: 3, company: 'Netflix', role: 'ML Engineer', categoryId: 2, dateApplied: '2026-04-09', notes: null },
];

const MOCK_STATUS_LOGS: StatusLog[] = [
  { id: 1, applicationId: 1, status: 'applied', changedAt: '2026-04-01T11:00:09.000Z' },
  { id: 2, applicationId: 2, status: 'applied', changedAt: '2026-04-05T10:08:70.000Z' },
  { id: 3, applicationId: 3, status: 'interviewing', changedAt: '2026-04-10T10:09:00.000Z' },
];

const MOCK_USER: User = { id: 1, username: 'emma', createdAt: '2026-04-01T00:00:00.000Z' };


// helper
function renderWithContext(ui: React.ReactElement) {
  return render(
    <AppContext.Provider
      value={{
        currentUser: MOCK_USER,
        setCurrentUser: jest.fn(),
        applications: MOCK_APPLICATIONS,
        setApplications: jest.fn(),
        categories: MOCK_CATEGORIES,
        setCategories: jest.fn(),
        statusLogs: MOCK_STATUS_LOGS,
        setStatusLogs: jest.fn(),
        targets: [] as Target[],
        setTargets: jest.fn(),
        refreshData: jest.fn().mockResolvedValue(undefined),
      }}
    >
      {ui}
    </AppContext.Provider>
  );
}


// tests
describe('ApplicationsScreen integration', () => {
  it('renders company names from seeded context data', () => {
    renderWithContext(<ApplicationsScreen />);
    expect(screen.getByText('Google')).toBeTruthy();
    expect(screen.getByText('Stripe')).toBeTruthy();
    expect(screen.getByText('Netflix')).toBeTruthy();
  });

  it('renders role titles from seeded context data', () => {
    renderWithContext(<ApplicationsScreen />);
    expect(screen.getByText('Software Engineer')).toBeTruthy();
    expect(screen.getByText('Data Analyst')).toBeTruthy();
  });

  it('does NOT show the empty state when applications exist', () => {
    renderWithContext(<ApplicationsScreen />);
    expect(screen.queryByText('No applications yet')).toBeNull();
  });
});
