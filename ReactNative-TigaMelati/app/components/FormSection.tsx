// app/components/FormSection.tsx
import React from "react";
import { View, Text, StyleSheet, ViewProps } from "react-native";

interface FormSectionProps extends ViewProps {
  title: string;
  children: React.ReactNode;
}

const FormSection: React.FC<FormSectionProps> = ({
  title,
  children,
  style,
  ...rest
}) => {
  return (
    <View style={[styles.formSection, style]} {...rest}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  formSection: {
    marginBottom: 20, // Original
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 15, // Original
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    paddingBottom: 8,
  },
});

export default FormSection;
