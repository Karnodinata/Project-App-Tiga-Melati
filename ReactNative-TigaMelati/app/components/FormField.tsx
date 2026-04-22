// app/components/FormField.tsx
import React from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  KeyboardTypeOptions,
} from "react-native";

interface FormFieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  secureTextEntry?: boolean;
  multiline?: boolean;
  numberOfLines?: number;
  errorText?: string | null;
  required?: boolean;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  // Bisa ditambahkan props lain seperti autoCorrect, autoComplete, dll.
}

const FormField: React.FC<FormFieldProps> = ({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = "default",
  secureTextEntry = false,
  multiline = false,
  numberOfLines,
  errorText,
  required = false,
  autoCapitalize = "sentences",
}) => {
  return (
    <View style={styles.inputContainer}>
      <Text style={styles.label}>
        {label} {required && <Text style={styles.requiredStar}>*</Text>}
      </Text>
      <TextInput
        style={[styles.input, errorText ? styles.inputError : null]}
        placeholder={placeholder}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor="#aaa"
        multiline={multiline}
        numberOfLines={multiline ? numberOfLines : undefined}
        autoCapitalize={autoCapitalize}
      />
      {errorText && <Text style={styles.errorText}>{errorText}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  inputContainer: {
    marginBottom: 15, // Original was 15
  },
  label: {
    fontSize: 14,
    marginBottom: 8,
    fontWeight: "500",
    color: "#555",
  },
  requiredStar: {
    color: "#e74c3c",
    // fontWeight: "bold", // Dihilangkan agar tidak terlalu menonjol, sesuaikan jika perlu
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 10,
    paddingHorizontal: 15,
    backgroundColor: "#f9f9f9", // Original
    fontSize: 16,
    color: "#333",
  },
  inputError: {
    borderColor: "#e74c3c", // Warna border merah jika ada error
  },
  errorText: {
    color: "#e74c3c",
    fontSize: 12,
    marginTop: 4,
    marginLeft: 2, // Sedikit indentasi
  },
});

export default FormField;
