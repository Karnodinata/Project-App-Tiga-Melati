// app/components/ScreenFooter.tsx
import React from "react";
import { View, Text, StyleSheet } from "react-native";

interface ScreenFooterProps {
  line1: string;
  line2: string;
}

const ScreenFooter: React.FC<ScreenFooterProps> = ({ line1, line2 }) => {
  return (
    <View style={styles.footer}>
      <Text style={styles.footerText}>{line1}</Text>
      <Text style={styles.footerText}>{line2}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  footer: {
    alignItems: "center",
  },
  footerText: {
    color: "#e0e6ff",
    fontSize: 14,
    fontWeight: "500",
  },
});

export default ScreenFooter;
