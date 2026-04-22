import React from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  ImageSourcePropType,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";

interface AuthHeaderProps {
  title: string;
  subtitle?: string;
  logoSource?: ImageSourcePropType;
  gradientColors?: readonly [string, string, ...string[]];
}

const AuthHeader: React.FC<AuthHeaderProps> = ({
  title,
  subtitle,
  logoSource,
  gradientColors = ["#7B1F1F", "#8B5E3C", "#F5E9DA"] as const, // Maroon to brown/cream
}) => {
  return (
    <LinearGradient colors={gradientColors} style={styles.headerGradient}>
      <View style={styles.headerContent}>
        {logoSource && <Image source={logoSource} style={styles.logo} />}
        <Text style={styles.title}>{title}</Text>
        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  headerGradient: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  headerContent: {
    alignItems: "center",
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#FFF5E1", // cream
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16, // Disesuaikan dari SignUpScreen
    color: "#FFF5E1", // cream
    marginTop: 5,
    textAlign: "center",
    paddingHorizontal: 10, // Agar tidak terlalu lebar
  },
});

export default AuthHeader;
