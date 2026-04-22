// app/components/LogoDisplay.tsx
import React from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  ImageSourcePropType,
} from "react-native";

interface LogoDisplayProps {
  title: string;
  subtitle: string;
  logoSource: ImageSourcePropType;
}

const LogoDisplay: React.FC<LogoDisplayProps> = ({
  title,
  subtitle,
  logoSource,
}) => {
  return (
    <View style={styles.logoContainer}>
      <Image source={logoSource} style={styles.logo} />
      <Text style={styles.welcomeTitle}>{title}</Text>
      <Text style={styles.welcomeSubtitle}>{subtitle}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  logoContainer: {
    alignItems: "center",
    marginBottom: 20,
  },
  logo: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 15,
    borderWidth: 2,
    borderColor: "#fff",
  },
  welcomeTitle: {
    fontSize: 36,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
    marginBottom: 5,
    // textShadow properties are valid
    textShadowColor: "rgba(0, 0, 0, 0.5)", // Corrected from textboxShadow
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 5,
  },
  welcomeSubtitle: {
    fontSize: 24,
    color: "#e0e6ff",
    marginBottom: 10,
    textAlign: "center",
    fontWeight: "500",
    textShadowColor: "rgba(0, 0, 0, 0.5)", // Corrected from textboxShadow
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 5,
  },
});

export default LogoDisplay;
