import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen
        name="loginScreen"
        options={{
          title: "Login",
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="signUpScreen"
        options={{
          title: "Sign Up",
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="dashboardScreen"
        options={{
          title: "dashboard",
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="dashboardClassTest"
        options={{
          title: "dashboardClassTest",
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="lihatJadwal"
        options={{
          title: "LihatJadwal",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="profileScreen"
        options={{
          title: "profile",
          headerShown: false,
        }}
      />
    </Stack>
  );
}
