// dark mode context - stores theme and lets any screen toggle it
// Code from fyp
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState } from 'react';

// shape of the colour palette
export type ThemeColors = {
  bg: string;
  card: string;
  text: string;
  subtext: string;
  border: string;
  primary: string;
  inputBg: string;
  sectionBg: string;
};

// light mode colours
const lightColors: ThemeColors = {
  bg: '#E8F0FA',
  card: '#ffffff',
  text: '#1A1A2E',
  subtext: '#687076',
  border: '#D0DCF0',
  primary: '#4A90D9',
  inputBg: '#EEF4FC',
  sectionBg: '#ffffff',
};

// dark mode colours
const darkColors: ThemeColors = {
  bg: '#0D1117',
  card: '#1C2128',
  text: '#E6EDF3',
  subtext: '#8B949E',
  border: '#30363D',
  primary: '#58A6FF',
  inputBg: '#161B22',
  sectionBg: '#1C2128',
};

type ThemeContextType = {
  isDark: boolean;
  colors: ThemeColors;
  toggle: () => void;
};

export const ThemeContext = createContext<ThemeContextType>({
  isDark: false,
  colors: lightColors,
  toggle: () => {},
});

// wraps the app and provides current theme to all screens
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false);

  // load saved preference on startup
  useEffect(() => {
    AsyncStorage.getItem('@jobtracker/dark_mode').then((v) => {
      if (v !== null) setIsDark(v === 'true');
    });
  }, []);

  // flip theme and save the new preference
  const toggle = async () => {
    const next = !isDark;
    setIsDark(next);
    await AsyncStorage.setItem('@jobtracker/dark_mode', String(next));
  };

  return (
    <ThemeContext.Provider value={{ isDark, colors: isDark ? darkColors : lightColors, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

// shortcut hook so screens dont have to import useContext themselves
export function useTheme() {
  return useContext(ThemeContext);
}
