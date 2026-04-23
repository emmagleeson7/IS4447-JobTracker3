// IS4447 code - tab bar layout with custom header titles
import { MaterialIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Text, View } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';

import { HapticTab } from '@/components/haptic-tab';

type HeaderTitleProps = { title: string; subtitle: string };

// renders the two-line header used on each tab
function HeaderTitle({ title, subtitle }: HeaderTitleProps) {
  const { colors } = useTheme();

  return (
    <View style={{ paddingTop: 10, paddingBottom: 14 }}>
      <Text
        style={{
          fontSize: 22,
          fontWeight: '800',
          color: colors.text,
          letterSpacing: -0.3,
        }}
      >
        {title}
      </Text>

      <Text
        style={{
          fontSize: 13,
          color: colors.subtext,
          marginTop: 4,
        }}
      >
        {subtitle}
      </Text>
    </View>
  );
}

export default function TabLayout() {
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.subtext,

        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          height: 60,
        },

        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginBottom: 4,
        },

        headerStyle: {
          backgroundColor: colors.card,
          height: 110,
        },

        headerTitleAlign: 'left',

        headerShadowVisible: false,

        headerTintColor: colors.text,

        headerTitleContainerStyle: {
          paddingHorizontal: 16,
        },

        tabBarButton: HapticTab,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarLabel: 'Dashboard',
          headerTitle: () => (
            <HeaderTitle
              title="Dashboard"
              subtitle="Your job search overview"
            />
          ),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="home" size={size} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="applications"
        options={{
          tabBarLabel: 'Applications',
          headerTitle: () => (
            <HeaderTitle
              title="Applications"
              subtitle="All jobs you've applied to"
            />
          ),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="work" size={size} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="insights"
        options={{
          tabBarLabel: 'Insights',
          headerTitle: () => (
            <HeaderTitle
              title="Insights"
              subtitle="Trends & analytics"
            />
          ),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="bar-chart" size={size} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="settings"
        options={{
          tabBarLabel: 'Settings',
          headerTitle: () => (
            <HeaderTitle
              title="Settings"
              subtitle="Preferences & account"
            />
          ),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="settings" size={size} color={color} />
          ),
        }}
      />

    </Tabs>
  );
}