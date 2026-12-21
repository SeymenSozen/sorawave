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
import { getErrorMessage, login } from '../services/auth';
import { styles } from './authStyles';

interface Props {
  onNavigateToRegister: () => void;
}

// Giriş başarılı olunca App.tsx içindeki auth listener oturumu otomatik algılar.
export default function LoginScreen({ onNavigateToRegister }: Props) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!identifier.trim() || !password) {
      Alert.alert('Hata', 'E-posta/kullanıcı adı ve şifre boş bırakılamaz.');
      return;
    }
    setLoading(true);
    try {
      await login(identifier.trim(), password);
    } catch (e: any) {
      Alert.alert('Giriş başarısız', getErrorMessage(e?.code));
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}>
      <View style={styles.inner}>
        <Text style={styles.logo}>SoraWave</Text>
        <Text style={styles.subtitle}>Hesabına giriş yap</Text>

        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="E-posta veya kullanıcı adı"
            placeholderTextColor="#666666"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            value={identifier}
            onChangeText={setIdentifier}
          />
          <TextInput
            style={styles.input}
            placeholder="Şifre"
            placeholderTextColor="#666666"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          <TouchableOpacity
            style={styles.primaryButton}
            activeOpacity={0.8}
            disabled={loading}
            onPress={handleLogin}>
            {loading ? (
              <ActivityIndicator color="#000000" />
            ) : (
              <Text style={styles.primaryButtonText}>Giriş Yap</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Hesabın yok mu? </Text>
          <TouchableOpacity onPress={onNavigateToRegister}>
            <Text style={styles.linkText}>Kayıt Ol</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
