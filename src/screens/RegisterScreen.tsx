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
import { getErrorMessage, register, Role } from '../services/auth';
import { styles } from './authStyles';

interface Props {
  onNavigateToLogin: () => void;
  onRegistered: (profile: import('../services/auth').UserProfile) => void;
}

const ROLES: { key: Role; title: string; desc: string }[] = [
  { key: 'musician', title: '🎸 Müzisyen', desc: 'Grup kur, gruplara katıl' },
  { key: 'listener', title: '🎧 Dinleyici', desc: 'Konserleri ve paylaşımları keşfet' },
];

export default function RegisterScreen({
  onNavigateToLogin,
  onRegistered,
}: Props) {
  const [role, setRole] = useState<Role>('listener');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!displayName.trim() || !email.trim() || !password) {
      Alert.alert('Hata', 'Tüm alanları doldur.');
      return;
    }
    setLoading(true);
    try {
      const profile = await register(
        email.trim(),
        password,
        displayName.trim(),
        role,
      );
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
        <Text style={styles.logo}>IndieVibe</Text>
        <Text style={styles.subtitle}>Hesap oluştur</Text>

        <View style={styles.form}>
          <View style={styles.roleRow}>
            {ROLES.map(r => (
              <TouchableOpacity
                key={r.key}
                style={[styles.roleCard, role === r.key && styles.roleCardActive]}
                onPress={() => setRole(r.key)}>
                <Text style={styles.roleTitle}>{r.title}</Text>
                <Text style={styles.roleDesc}>{r.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            style={styles.input}
            placeholder={role === 'musician' ? 'Sahne adı' : 'Ad'}
            placeholderTextColor="#666666"
            value={displayName}
            onChangeText={setDisplayName}
          />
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
            onPress={handleRegister}>
            {loading ? (
              <ActivityIndicator color="#000000" />
            ) : (
              <Text style={styles.primaryButtonText}>Kayıt Ol</Text>
            )}
          </TouchableOpacity>
        </View>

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
