// app/components/PickerInput.tsx
import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Picker } from "@react-native-picker/picker";

interface PickerOption {
  label: string;
  value: string | number; // Bisa string atau number
}

interface PickerInputProps {
  label: string;
  selectedValue: string | number;
  onValueChange: (itemValue: string | number, itemIndex: number) => void;
  options: PickerOption[];
  errorText?: string | null;
  required?: boolean;
  enabled?: boolean;
}

const PickerInput: React.FC<PickerInputProps> = ({
  label,
  selectedValue,
  onValueChange,
  options,
  errorText,
  required = false,
  enabled = true,
}) => {
  return (
    <View style={styles.inputContainer}>
      <Text style={styles.label}>
        {label} {required && <Text style={styles.requiredStar}>*</Text>}
      </Text>
      <View
        style={[styles.pickerContainer, errorText ? styles.inputError : null]}
      >
        <Picker
          selectedValue={selectedValue}
          onValueChange={onValueChange}
          style={styles.picker}
          enabled={enabled}
          dropdownIconColor="#555" // Warna icon dropdown
        >
          {options.map((option, index) => (
            <Picker.Item
              key={option.value.toString() + index} // Pastikan key unik
              label={option.label}
              value={option.value}
              color={
                option.value === "" || (selectedValue === "" && index === 0)
                  ? "#aaa"
                  : "#333"
              } // Placeholder color
            />
          ))}
        </Picker>
      </View>
      {errorText && <Text style={styles.errorText}>{errorText}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  inputContainer: {
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    marginBottom: 8,
    fontWeight: "500",
    color: "#555",
  },
  requiredStar: {
    color: "#e74c3c",
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 10,
    // marginBottom: 15, // Dihapus karena inputContainer sudah punya margin bottom
    backgroundColor: "#f9f9f9",
    overflow: "hidden", // Untuk border radius di iOS
    justifyContent: "center", // Vertically center picker content
  },
  picker: {
    height: 50,
    width: "100%",
    // backgroundColor: 'transparent', // Untuk beberapa platform
  },
  inputError: {
    borderColor: "#e74c3c",
  },
  errorText: {
    color: "#e74c3c",
    fontSize: 12,
    marginTop: 4,
    marginLeft: 2,
  },
});

export default PickerInput;
