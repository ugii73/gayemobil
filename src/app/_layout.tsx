import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F7F9FC' } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="urun/[id]" />
      <Stack.Screen name="satis/[id]" />
    </Stack>
  );
}
