// IS4447 code - reusable form input with label and error message
import { StyleSheet, Text, TextInput, View } from 'react-native';

type Props = {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (t: string) => void;
  secureTextEntry?: boolean;
  multiline?: boolean;
  error?: string;
};

export function FormField({
  label,
  placeholder,
  value,
  onChangeText,
  secureTextEntry,
  multiline,
  error,
}: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, error && styles.inputError, multiline && styles.multiline]}
        placeholder={placeholder}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        multiline={multiline}
        placeholderTextColor="#aaa"
        accessibilityLabel={label}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', color: '#1A1A2E', marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    color: '#1A1A2E',
  },
  inputError: { borderColor: '#FF4444' },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  error: { color: '#FF4444', fontSize: 12, marginTop: 4 },
});
