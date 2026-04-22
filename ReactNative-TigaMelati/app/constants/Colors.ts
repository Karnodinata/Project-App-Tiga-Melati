// app/constants/Colors.ts (Restore ke versi awal/default)
const tintColorLight = '#2f95dc';
const tintColorDark = '#fff';

export const Colors = {
  light: {
    text: '#000',
    background: '#fff',
    tint: tintColorLight,
    tabIconDefault: '#ccc',
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: '#fff',
    background: '#000',
    tint: tintColorDark,
    tabIconDefault: '#ccc',
    tabIconSelected: tintColorDark,
  },
  // Tambahan untuk WelcomeScreen
  welcomeGradientOverlay: ["#7B1F1F", "#7B1F1F"], // solid merah tua
  buttonGradient: ["#8B5E3C", "#8B5E3C"], // solid coklat tua
  white: "#fff",
  lightBlue: "#e0e6ff",
};

export const WHITE = Colors.white;