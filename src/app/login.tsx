import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/auth-context';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const BLUE = '#0865F5';

export default function LoginScreen() {
  const { session, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleSignIn() {
    if (isSubmitting) return;

    const normalizedEmail = email.trim();
    if (!normalizedEmail || !password) {
      setErrorMessage('E-posta ve şifrenizi girin.');
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      if (error) {
        setErrorMessage(error.code === 'invalid_credentials'
          ? 'E-posta veya şifre hatalı.'
          : 'Giriş yapılamadı. Lütfen tekrar deneyin.');
      }
      // AuthProvider receives SIGNED_IN and opens the protected home route.
    } catch {
      setErrorMessage('Bağlantı kurulamadı. Lütfen tekrar deneyin.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) return null;
  if (session) return <Redirect href="/" />;

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.content}>
            <View style={styles.brandSection}>
              <View style={styles.logoTile}>
                <Image source={require('@/assets/images/splash-icon.png')} style={styles.logo} resizeMode="contain" />
              </View>
              <Text style={styles.brand}>STOKAPP</Text>
              <Text style={styles.tagline}>İşinizi güvenle yönetin.</Text>
            </View>

            <View style={styles.form}>
              <Text style={styles.heading}>Hoş geldiniz</Text>
              <Text style={styles.description}>Hesabınıza giriş yapın</Text>

              <Text style={styles.label}>E-posta</Text>
              <TextInput
                accessibilityLabel="E-posta"
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                returnKeyType="next"
                textContentType="username"
                value={email}
                onChangeText={setEmail}
                placeholder="ornek@firma.com"
                placeholderTextColor="#9AA4B2"
                style={styles.input}
              />

              <Text style={styles.label}>Şifre</Text>
              <View style={styles.passwordField}>
                <TextInput
                  accessibilityLabel="Şifre"
                  autoCapitalize="none"
                  autoComplete="current-password"
                  secureTextEntry={!showPassword}
                  textContentType="password"
                  returnKeyType="go"
                  value={password}
                  onChangeText={setPassword}
                  onSubmitEditing={handleSignIn}
                  placeholder="Şifrenizi girin"
                  placeholderTextColor="#9AA4B2"
                  style={styles.passwordInput}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                  onPress={() => setShowPassword((value) => !value)}
                  hitSlop={8}
                  style={styles.visibilityButton}>
                  <Text style={styles.visibilityText}>{showPassword ? 'Gizle' : 'Göster'}</Text>
                </Pressable>
              </View>

              {!!errorMessage && <Text accessibilityRole="alert" style={styles.error}>{errorMessage}</Text>}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Giriş Yap"
                accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
                disabled={isSubmitting}
                onPress={handleSignIn}
                style={({ pressed }) => [styles.submitButton, pressed && styles.submitPressed, isSubmitting && styles.submitDisabled]}>
                {isSubmitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.submitText}>Giriş Yap</Text>}
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: '#F7F9FC' },
  scrollContent: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 32 },
  content: { width: '100%', maxWidth: 420, alignSelf: 'center' },
  brandSection: { alignItems: 'center', marginBottom: 48 },
  logoTile: { width: 80, height: 80, borderRadius: 24, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  logo: { width: 45, height: 45 },
  brand: { color: '#111827', fontSize: 28, fontWeight: '800', letterSpacing: 2 },
  tagline: { color: '#667085', fontSize: 14, marginTop: 7 },
  form: { width: '100%' },
  heading: { color: '#111827', fontSize: 25, fontWeight: '700' },
  description: { color: '#667085', fontSize: 15, marginTop: 5, marginBottom: 30 },
  label: { color: '#1F2937', fontSize: 14, fontWeight: '600', marginBottom: 9 },
  input: { height: 54, borderWidth: 1, borderColor: '#D5DBE5', borderRadius: 14, backgroundColor: '#FFFFFF', paddingHorizontal: 16, color: '#111827', fontSize: 16, marginBottom: 21 },
  passwordField: { height: 54, borderWidth: 1, borderColor: '#D5DBE5', borderRadius: 14, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center' },
  passwordInput: { flex: 1, height: '100%', paddingLeft: 16, color: '#111827', fontSize: 16 },
  visibilityButton: { paddingHorizontal: 16, height: '100%', justifyContent: 'center' },
  visibilityText: { color: BLUE, fontSize: 14, fontWeight: '600' },
  error: { color: '#C62828', fontSize: 14, marginTop: 16 },
  submitButton: { height: 56, backgroundColor: BLUE, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 27 },
  submitPressed: { backgroundColor: '#0754C9' },
  submitDisabled: { opacity: 0.7 },
  submitText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
