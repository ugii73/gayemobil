import { useAuth } from '@/contexts/auth-context';
import { Redirect, Stack } from 'expo-router';

export default function AppLayout() {
  const { session, isLoading } = useAuth();

  if (isLoading) return null;
  if (!session) return <Redirect href="/login" />;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F7F9FC' } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="urun/[id]" />
      <Stack.Screen name="satis/[id]" />
    </Stack>
  );
}
