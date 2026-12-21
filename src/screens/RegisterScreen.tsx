import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  getErrorMessage,
  isUsernameAvailable,
  normalizeUsername,
  register,
  Role,
  UserProfile,
  validateUsername,
} from '../services/auth';
import { styles } from './authStyles';

interface Props {
  onNavigateToLogin: () => void;
  onRegistered: (profile: UserProfile) => void;
}

const ROLES: { key: Role; title: string; desc: string }[] = [
  {
    key: 'musician',
    title: '🎸 Müzisyen',
    desc: 'Grup kur, diğer gruplara katıl ve konserlerini paylaş',
  },
  {
    key: 'listener',
    title: '🎧 Dinleyici',
    desc: 'Konserleri, grupları ve paylaşımları keşfet',
  },
];

export default function RegisterScreen({
  onNavigateToLogin,
  onRegistered,
}: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(false);

  const handleNextStep = async () => {
    const cleanUser = normalizeUsername(username);
    const cleanEmail = email.trim();

    if (!cleanUser || !cleanEmail || !password) {
      Alert.alert('Hata', 'Kullanıcı adı, e-posta ve şifre boş bırakılamaz.');
      return;
    }

    const userErr = validateUsername(cleanUser);
    if (userErr) {
      Alert.alert('Geçersiz kullanıcı adı', userErr);
      return;
    }

    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      Alert.alert('Hata', 'Geçerli bir e-posta adresi gir.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Hata', 'Şifre en az 6 karakter olmalı.');
      return;
    }

    setLoading(true);
    try {
      const available = await isUsernameAvailable(cleanUser);
      if (!available) {
        Alert.alert(
          'Kullanıcı adı alınmış',
          `@${cleanUser} zaten kullanılıyor. Başka bir kullanıcı adı seç.`,
        );
        return;
      }
      setUsername(cleanUser);
      setStep(2);
    } catch (e: any) {
      Alert.alert('Hata', getErrorMessage(e?.code));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!role) {
      Alert.alert('Rol seç', 'Devam etmek için Müzisyen veya Dinleyici seç.');
      return;
    }

    setLoading(true);
    try {
      const profile = await register(email.trim(), password, username, role);
      onRegistered(profile);
    } catch (e: any) {
      Alert.alert('Kayıt başarısız', getErrorMessage(e?.code));
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}>
      <View style={styles.inner}>
        <Text style={styles.logo}>SoraWave</Text>
        <Text style={styles.subtitle}>
          {step === 1
            ? 'Hesap oluştur'
            : 'Son adım: SoraWave’i nasıl kullanacaksın?'}
        </Text>

        {step === 1 ? (
          <View style={styles.form}>
            <TextInput
              style={styles.input}
              placeholder="Kullanıcı adı (örn. seymo)"
              placeholderTextColor="#666666"
              autoCapitalize="none"
              autoCorrect={false}
              value={username}
              onChangeText={setUsername}
            />
            <Text style={styles.hintText}>
              3-20 karakter, küçük harf, rakam, nokta veya alt çizgi
            </Text>

            <TextInput
              style={styles.input}
              placeholder="E-posta"
              placeholderTextColor="#666666"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />

            <TextInput
              style={styles.input}
              placeholder="Şifre (en az 6 karakter)"
              placeholderTextColor="#666666"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <TouchableOpacity
              style={styles.primaryButton}
              activeOpacity={0.8}
              disabled={loading}
              onPress={handleNextStep}>
              {loading ? (
                <ActivityIndicator color="#000000" />
              ) : (
                <Text style={styles.primaryButtonText}>Devam Et</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.form}>
            <View style={styles.roleStack}>
              {ROLES.map(r => (
                <TouchableOpacity
                  key={r.key}
                  style={[
                    styles.roleCard,
                    role === r.key && styles.roleCardActive,
                  ]}
                  activeOpacity={0.8}
                  onPress={() => setRole(r.key)}>
                  <Text style={styles.roleTitle}>{r.title}</Text>
                  <Text style={styles.roleDesc}>{r.desc}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.primaryButton}
              activeOpacity={0.8}
              disabled={loading}
              onPress={handleRegister}>
              {loading ? (
                <ActivityIndicator color="#000000" />
              ) : (
                <Text style={styles.primaryButtonText}>Hesabı Oluştur</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              disabled={loading}
              onPress={() => setStep(1)}>
              <Text style={styles.secondaryButtonText}>← Geri Dön</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.footer}>
          <Text style={styles.footerText}>Zaten hesabın var mı? </Text>
          <TouchableOpacity onPress={onNavigateToLogin}>
            <Text style={styles.linkText}>Giriş Yap</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
