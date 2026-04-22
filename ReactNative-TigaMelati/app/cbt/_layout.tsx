// app/cbt/_layout.tsx
import { Stack } from "expo-router";

export default function CbtLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: "Pilih Tes CBT" }} />
      <Stack.Screen
        name="[id_cbt]"
        options={{ title: "Pengerjaan Tes", headerBackVisible: false }}
      />
      <Stack.Screen
        name="hasil/[nilaiCbtId]"
        options={{ headerShown: false }}
      />
    </Stack>
  );
}
