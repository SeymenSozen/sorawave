import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { logout, UserProfile } from '../services/auth';

// Geçici ana ekran: rol bazlı akışlar (grup / feed) buraya eklenecek.
export default function HomeScreen({ profile }: { profile: UserProfile }) {
  const isMusician = profile.role === 'musician';
  return (
    <View style={s.container}>
      <Text style={s.title}>
        Merhaba, {profile.username ? `@${profile.username}` : profile.displayName}
      </Text>
      <Text style={s.role}>
        {isMusician ? '🎸 Müzisyen hesabı' : '🎧 Dinleyici hesabı'}
      </Text>
      <Text style={s.desc}>
        {isMusician
          ? 'Yakında: grup kur, gruplara katıl, paylaşım yap.'
          : 'Yakında: konserleri ve paylaşılan gönderileri keşfet.'}
      </Text>
      <TouchableOpacity style={s.button} onPress={logout}>
        <Text style={s.buttonText}>Çıkış Yap</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 28,
  },
  title: { color: '#fff', fontSize: 24, fontWeight: '700' },
  role: { color: '#aaa', fontSize: 16, marginTop: 8 },
  desc: { color: '#666', fontSize: 14, marginTop: 16, textAlign: 'center' },
  button: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 28,
    marginTop: 32,
  },
  buttonText: { color: '#000', fontWeight: '600', fontSize: 15 },
});
