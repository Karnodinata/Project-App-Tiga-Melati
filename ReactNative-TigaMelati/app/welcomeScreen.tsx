//app/index.tsx (atau app/WelcomeScreen.tsx)
import React from "react";
import { View, ImageBackground } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";

import GradientButton from "./components/GradientButton";
import LogoDisplay from "./components/LogoDisplay";
import ScreenFooter from "./components/ScreenFooter";
import { Colors } from "./constants/Colors";
import Images from "./constants/Images";
import Strings from "./constants/Strings";
import { StyleSheet } from "react-native";

const WelcomeScreen = () => {
  return (
    <View style={styles.container}>
      <ImageBackground
        source={Images.placeholderBackground}
        style={styles.backgroundImage}
      >
        <LinearGradient
          colors={[Colors.welcomeGradientOverlay[0], Colors.welcomeGradientOverlay[1]]}
          style={styles.overlay}
        />

        <View style={styles.contentContainer}>
          <LogoDisplay
            logoSource={Images.logoTigaMelati}
            title={Strings.welcome.title}
            subtitle={Strings.welcome.subtitle}
          />

          {/* <Text style={styles.description}>{Strings.welcome.description}</Text> */}
          {/* Deskripsi dikomentari karena kosong di kode asli, bisa diaktifkan jika ada isinya */}
          <View style={styles.buttonContainer}>
            <GradientButton
              onPress={() => router.push("/AboutScreen")}
              text={Strings.welcome.AboutButton}
              colors={Colors.buttonGradient}
              buttonStyle={styles.registerButtonSpecific}
              textStyle={{ color: '#F5E9DA', fontWeight: 'bold' }}
            />
            <GradientButton
              onPress={() => router.push("/loginScreen")}
              text={Strings.welcome.loginButton}
              colors={Colors.buttonGradient}
              buttonStyle={styles.registerButtonSpecific}
              textStyle={{ color: '#F5E9DA', fontWeight: 'bold' }}
            />
            <GradientButton
              onPress={() => router.push("/signUpScreen")}
              text={Strings.welcome.registerButton}
              colors={Colors.buttonGradient}
              buttonStyle={styles.registerButtonSpecific}
              textStyle={{ color: '#F5E9DA', fontWeight: 'bold' }}
            />
          </View>

          <ScreenFooter
            line1={Strings.welcome.footerLine1}
            line2={Strings.welcome.footerLine2}
          />
        </View>
      </ImageBackground>
    </View>
  );
};

export const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundImage: {
    flex: 1,
    resizeMode: "cover",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  contentContainer: {
    flex: 1,
    justifyContent: "space-between",
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  description: {
    fontSize: 18,
    color: '#333',
    textAlign: "center",
    marginBottom: 40,
    paddingHorizontal: 20,
    lineHeight: 24,
  },
  buttonContainer: {
    width: "100%",
    marginBottom: 40,
  },
  registerButtonSpecific: {
    // Style spesifik untuk tombol register
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: '#8B5E3C',
  },
});

export default WelcomeScreen;
