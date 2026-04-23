// sign up screen
// code from FYP
import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import {Image,KeyboardAvoidingView,Platform,Pressable,ScrollView,StyleSheet,Text,TextInput,View,} from 'react-native';
import { eq } from 'drizzle-orm';
import { db } from '../db/client';
import { usersTable } from '../db/schema';
import { hashPassword } from '../db/seed';
import { useAppContext } from './_layout';

export default function RegisterScreen() {
  const router = useRouter();
  const { setCurrentUser } = useAppContext();

  // form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // validates fields, checks username isnt taken then creates acc
  const handleRegister = async () => {
    setError('');

    if (!username.trim() || !password.trim() || !confirm.trim()) {
      setError('All fields are required.');
      return;
    }
    if (username.trim().length < 3) {
      setError('Username must be at least 3 characters.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const existing = await db
        .select()
        .from(usersTable)
        .where(eq(usersTable.username, username.trim()));

      if (existing.length > 0) {
        setError('Username already taken. Please choose another.');
        return;
      }

      await db.insert(usersTable).values({
        username: username.trim(),
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      });

      const rows = await db
        .select()
        .from(usersTable)
        .where(eq(usersTable.username, username.trim()));

      const u = rows[0];
      setCurrentUser({ id: u.id, username: u.username, createdAt: u.createdAt });
      router.replace('/');
    } catch (e) {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* logo and title */}
        <View style={styles.header}>
          <Image source={require('../assets/images/logo.png')} style={styles.logo} resizeMode="contain" />
          <Text style={styles.title}>Job Tracker</Text>
          <Text style={styles.subtitle}>Create your account</Text>
        </View>

        {/* registration form */}
        <View style={styles.card}>
          {/* error message */}
          {error !== '' && (
            <View style={styles.errorBox} accessibilityRole="alert">
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* username field */}
          <Text style={styles.label}>Username</Text>
          <TextInput
            style={styles.input}
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="Choose a username"
            placeholderTextColor="#aaa"
            accessibilityLabel="Username input"
          />

          {/* password field */}
          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="At least 6 characters"
            placeholderTextColor="#aaa"
            accessibilityLabel="Password input"
          />

          {/* confirm password field */}
          <Text style={styles.label}>Confirm Password</Text>
          <TextInput
            style={styles.input}
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry
            placeholder="Re-enter your password"
            placeholderTextColor="#aaa"
            accessibilityLabel="Confirm password input"
          />

          {/* create account button */}
          <Pressable
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleRegister}
            disabled={loading}
            accessibilityLabel="Register button"
            accessibilityRole="button"
          >
            <Text style={styles.buttonText}>{loading ? 'Creating account…' : 'Create Account'}</Text>
          </Pressable>

          {/* link back to login */}
          <Link href="/login" asChild>
            <Pressable style={styles.linkBtn} accessibilityLabel="Go to login">
              <Text style={styles.linkText}>Already have an account? Sign In</Text>
            </Pressable>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// styles
const styles = StyleSheet.create({
  // layout and header
  flex: { flex: 1, backgroundColor: '#E8F0FA' },
  container: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  header: { alignItems: 'center', marginBottom: 32 },
  logo: { width: 100, height: 100, marginBottom: 12 },
  title: { fontSize: 28, fontWeight: '800', color: '#1A1A2E', letterSpacing: -0.5 },
  subtitle: { fontSize: 15, color: '#687076', marginTop: 4 },
  // form card
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  errorBox: { backgroundColor: '#FFEBEE', borderRadius: 4, padding: 12, marginBottom: 16 },
  errorText: { color: '#C62828', fontSize: 14 },
  label: { fontSize: 14, fontWeight: '600', color: '#1A1A2E', marginBottom: 6 },
  input: {
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: 4,
    padding: 12,
    fontSize: 15,
    color: '#1A1A2E',
    marginBottom: 16,
    backgroundColor: '#FAFAFA',
  },
  button: {
    backgroundColor: '#4A90D9',
    borderRadius: 4,
    padding: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  linkBtn: { marginTop: 16, alignItems: 'center' },
  linkText: { color: '#4A90D9', fontSize: 14, fontWeight: '600' },
});
