import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import auth from '@react-native-firebase/auth';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { getProfile, UserProfile } from './src/services/auth';
import HomeScreen from './src/screens/HomeScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';

type ActiveMode = 'auto' | 'musician' | 'listener';
type AuthView = 'none' | 'login' | 'register';

interface PhotoOption {
  id: number;
  label: string;
  uri: string;
}

interface ConcertPost {
  id: string;
  bandName: string;
  songTitle: string;
  concertVenue: string;
  note: string;
  photoId: number;
  likes: number;
  isLiked: boolean;
}

const PHOTO_OPTIONS: PhotoOption[] = [
  {
    id: 0,
    label: 'Sahne',
    uri: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 1,
    label: 'Studyo',
    uri: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 2,
    label: 'Grup',
    uri: 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=900&q=80',
  },
];

const INITIAL_POSTS: ConcertPost[] = [
  {
    id: '1',
    bandName: 'Kizilay Sokak',
    songTitle: 'Gece Yarisi Ankara',
    concertVenue: 'Ankara / Kizilay - IF Performance Hall',
    note: 'Cuma aksami akustik ve indie setimizle sahnedeyiz.',
    photoId: 0,
    likes: 18,
    isLiked: false,
  },
  {
    id: '2',
    bandName: 'Tunali Synth',
    songTitle: 'Soguk Sabah',
    concertVenue: 'Ankara / Cankaya - 6:45 KK',
    note: 'Yeni sarkimizi ilk kez canli calacagimiz konser alani burasi.',
    photoId: 1,
    likes: 27,
    isLiked: true,
  },
];

function resolveRoleFromProfile(profile: UserProfile | null): 'musician' | 'listener' {
  const rawRole = String(
    (profile as (UserProfile & { role?: string; userType?: string }) | null)?.role ??
      (profile as (UserProfile & { role?: string; userType?: string }) | null)?.userType ??
      '',
  ).toLowerCase();

  if (rawRole.includes('music') || rawRole.includes('sanat') || rawRole.includes('muzis')) {
    return 'musician';
  }
  return 'listener';
}

export default function App() {
  const [initializing, setInitializing] = useState(true);
  const [splashDone, setSplashDone] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [showRegister, setShowRegister] = useState(false);

  // Arayuz rol ve auth ekran gecisleri (backend akisini bozmaz)
  const [activeMode, setActiveMode] = useState<ActiveMode>('auto');
  const [authView, setAuthView] = useState<AuthView>('none');

  // Muzisyen / Sanatci paylasim state'leri
  const [posts, setPosts] = useState<ConcertPost[]>(INITIAL_POSTS);
  const [bandName, setBandName] = useState('');
  const [songTitle, setSongTitle] = useState('');
  const [concertVenue, setConcertVenue] = useState('');
  const [note, setNote] = useState('');
  const [selectedPhotoId, setSelectedPhotoId] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState('');

  // Dinleyici konum state'i
  const [listenerLocation, setListenerLocation] = useState(
    'Ankara, Turkiye (Kizilay Bolgesi)',
  );
  const [locationInput, setLocationInput] = useState(
    'Ankara, Turkiye (Kizilay Bolgesi)',
  );

  useEffect(() => {
    const splashTimer = setTimeout(() => {
      setSplashDone(true);
    }, 1000);
    return () => clearTimeout(splashTimer);
  }, []);

  useEffect(() => {
    // Oturum durumunu dinler: giris/cikis/uygulama yeniden acilisi
    return auth().onAuthStateChanged(async user => {
      if (!user) {
        setProfile(null);
        setInitializing(false);
        return;
      }
      try {
        // Kayit sirasinda profil henuz yazilmamis olabilir; kisa sure tekrar dene
        let p = await getProfile(user.uid);
        for (let i = 0; !p && i < 3; i++) {
          await new Promise<void>(r => setTimeout(() => r(), 500));
          p = await getProfile(user.uid);
        }
        setProfile(p);
      } catch {
        setProfile(null);
      }
      setInitializing(false);
    });
  }, []);

  const getPhotoUri = (photoId: number): string => {
    const match = PHOTO_OPTIONS.find(item => item.id === photoId);
    return match ? match.uri : PHOTO_OPTIONS[0].uri;
  };

  const handlePublish = (): void => {
    if (songTitle.trim().length === 0 || concertVenue.trim().length === 0) {
      setStatusMessage('Sarki adi ve konser vereceginiz alani yaz.');
      return;
    }

    const defaultBand =
      profile && (profile as UserProfile & { displayName?: string }).displayName
        ? String((profile as UserProfile & { displayName?: string }).displayName)
        : 'Bagimsiz Sanatci';

    const newItem: ConcertPost = {
      id: String(Date.now()),
      bandName: bandName.trim().length > 0 ? bandName.trim() : defaultBand,
      songTitle: songTitle.trim(),
      concertVenue: concertVenue.trim(),
      note:
        note.trim().length > 0
          ? note.trim()
          : 'Yeni sarki ve konser duyurusu yayinda.',
      photoId: selectedPhotoId,
      likes: 0,
      isLiked: false,
    };

    setPosts([newItem, ...posts]);
    setSongTitle('');
    setConcertVenue('');
    setNote('');
    setStatusMessage('Sarkin, grubun, resmin ve konser alanin eklendi.');
  };

  const handleToggleLike = (postId: string): void => {
    setPosts(currentPosts =>
      currentPosts.map(item => {
        if (item.id !== postId) {
          return item;
        }
        const nextLiked = !item.isLiked;
        return {
          ...item,
          isLiked: nextLiked,
          likes: nextLiked ? item.likes + 1 : Math.max(0, item.likes - 1),
        };
      }),
    );
  };

  const handleUpdateLocation = (): void => {
    if (locationInput.trim().length > 0) {
      setListenerLocation(locationInput.trim());
    }
  };

  const renderMusicianScreen = () => (
    <SafeAreaView style={styles.screen}>
      <View style={styles.headerBar}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => setActiveMode('auto')}>
          <Text style={styles.backButtonText}>KonserKesfi</Text>
        </TouchableOpacity>
        <Text style={styles.headerBarTitle}>Muzisyen / Sanatci</Text>
        <TouchableOpacity
          style={styles.switchButton}
          onPress={() => setActiveMode('listener')}>
          <Text style={styles.switchButtonText}>Dinleyici</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody}>
        <Text style={styles.heading}>Grubun ve Sarkin</Text>

        <TextInput
          style={styles.field}
          placeholder="Grup veya Sanatci Adi"
          placeholderTextColor="#888888"
          value={bandName}
          onChangeText={setBandName}
        />

        <TextInput
          style={styles.field}
          placeholder="Paylasilacak Sarki Adi"
          placeholderTextColor="#888888"
          value={songTitle}
          onChangeText={setSongTitle}
        />

        <Text style={styles.heading}>Konser Vereceginiz Alan</Text>
        <TextInput
          style={styles.field}
          placeholder="Konser Alani / Mekan ve Semt"
          placeholderTextColor="#888888"
          value={concertVenue}
          onChangeText={setConcertVenue}
        />

        <Text style={styles.heading}>Grup / Sarki Resmi Ekle</Text>
        <View style={styles.photoSelectorRow}>
          {PHOTO_OPTIONS.map(opt => {
            const active = selectedPhotoId === opt.id;
            return (
              <TouchableOpacity
                key={opt.id}
                style={[styles.photoChip, active && styles.photoChipActive]}
                onPress={() => setSelectedPhotoId(opt.id)}>
                <Text
                  style={[
                    styles.photoChipText,
                    active && styles.photoChipTextActive,
                  ]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Image
          source={{ uri: getPhotoUri(selectedPhotoId) }}
          style={styles.previewImage}
          resizeMode="cover"
        />

        <TextInput
          style={[styles.field, styles.noteField]}
          placeholder="Grubun ve konserin hakkinda kisa not..."
          placeholderTextColor="#888888"
          value={note}
          onChangeText={setNote}
          multiline
        />

        {statusMessage.length > 0 ? (
          <Text style={styles.statusText}>{statusMessage}</Text>
        ) : null}

        <TouchableOpacity style={styles.publishBtn} onPress={handlePublish}>
          <Text style={styles.publishBtnText}>Paylasimi Yayinla</Text>
        </TouchableOpacity>

        {profile ? (
          <View style={styles.homeBridgeCard}>
            <Text style={styles.homeBridgeTitle}>Hesap / Profil Ekranı</Text>
            <HomeScreen profile={profile} />
          </View>
        ) : null}

        <Text style={[styles.heading, { marginTop: 12 }]}>
          Eklediklerin ({posts.length})
        </Text>

        {posts.map(post => (
          <View key={post.id} style={styles.postCard}>
            <Image
              source={{ uri: getPhotoUri(post.photoId) }}
              style={styles.cardImage}
              resizeMode="cover"
            />
            <Text style={styles.postTitle}>{post.songTitle}</Text>
            <Text style={styles.postBand}>Grup: {post.bandName}</Text>
            <Text style={styles.postVenue}>Konser Alani: {post.concertVenue}</Text>
            <Text style={styles.postNote}>{post.note}</Text>
            <Text style={styles.postLikes}>Begeni: {post.likes}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );

  const renderListenerScreen = () => (
    <SafeAreaView style={styles.screen}>
      <View style={styles.headerBar}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => setActiveMode('auto')}>
          <Text style={styles.backButtonText}>KonserKesfi</Text>
        </TouchableOpacity>
        <Text style={styles.headerBarTitle}>Dinleyici</Text>
        <TouchableOpacity
          style={styles.switchButton}
          onPress={() => setActiveMode('musician')}>
          <Text style={styles.switchButtonText}>Muzisyen</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody}>
        <View style={styles.locationBox}>
          <Text style={styles.locationLabel}>SENIN KONUMUN</Text>
          <Text style={styles.locationValue}>{listenerLocation}</Text>

          <TextInput
            style={styles.locationInput}
            placeholder="Konumunu guncelle"
            placeholderTextColor="#888888"
            value={locationInput}
            onChangeText={setLocationInput}
          />

          <TouchableOpacity
            style={styles.locationBtn}
            onPress={handleUpdateLocation}>
            <Text style={styles.locationBtnText}>Konumu Guncelle</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.heading}>Muzisyen Paylasimlari</Text>

        {posts.map(post => (
          <View key={post.id} style={styles.postCard}>
            <Image
              source={{ uri: getPhotoUri(post.photoId) }}
              style={styles.cardImage}
              resizeMode="cover"
            />
            <Text style={styles.postTitle}>{post.songTitle}</Text>
            <Text style={styles.postBand}>Grup: {post.bandName}</Text>
            <Text style={styles.postVenue}>Konser Alani: {post.concertVenue}</Text>
            <Text style={styles.postNote}>{post.note}</Text>

            <TouchableOpacity
              style={[styles.likeAction, post.isLiked && styles.likeActionActive]}
              onPress={() => handleToggleLike(post.id)}>
              <Text
                style={[
                  styles.likeActionText,
                  post.isLiked && styles.likeActionTextActive,
                ]}>
                {post.isLiked ? 'Begendin' : 'Begen'} ({post.likes})
              </Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );

  let content;
  if (!splashDone || initializing) {
    content = (
      <View style={styles.splashScreen}>
        <Text style={styles.splashTitle}>KonserKesfi</Text>
        <Text style={styles.splashSubtitle}>Sahneleri ve Sarkilari Kesfet</Text>
        <ActivityIndicator color="#1DB954" style={{ marginTop: 18 }} />
      </View>
    );
  } else if (activeMode === 'musician') {
    content = renderMusicianScreen();
  } else if (activeMode === 'listener') {
    content = renderListenerScreen();
  } else if (profile) {
    const inferredRole = resolveRoleFromProfile(profile);
    content =
      inferredRole === 'musician' ? renderMusicianScreen() : renderListenerScreen();
  } else if (authView === 'register' || showRegister) {
    content = (
      <SafeAreaView style={styles.screen}>
        <View style={styles.headerBar}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              setShowRegister(false);
              setAuthView('none');
            }}>
            <Text style={styles.backButtonText}>Acilis</Text>
          </TouchableOpacity>
          <Text style={styles.headerBarTitle}>Kayit Ol</Text>
          <View style={{ width: 54 }} />
        </View>
        <RegisterScreen
          onNavigateToLogin={() => {
            setShowRegister(false);
            setAuthView('login');
          }}
          onRegistered={p => {
            setProfile(p);
            setAuthView('none');
          }}
        />
      </SafeAreaView>
    );
  } else if (authView === 'login') {
    content = (
      <SafeAreaView style={styles.screen}>
        <View style={styles.headerBar}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setAuthView('none')}>
            <Text style={styles.backButtonText}>Acilis</Text>
          </TouchableOpacity>
          <Text style={styles.headerBarTitle}>Giris Yap</Text>
          <View style={{ width: 54 }} />
        </View>
        <LoginScreen
          onNavigateToRegister={() => {
            setShowRegister(true);
            setAuthView('register');
          }}
        />
      </SafeAreaView>
    );
  } else {
    content = (
      <SafeAreaView style={styles.screen}>
        <View style={styles.heroBox}>
          <Text style={styles.brandBadge}>ACILIS EKRANI</Text>
          <Text style={styles.heroTitle}>KonserKesfi</Text>
          <Text style={styles.heroDesc}>
            Muzisyen/Sanatci veya Dinleyici kategorisini secerek devam et.
          </Text>
        </View>

        <View style={styles.roleButtons}>
          <TouchableOpacity
            style={styles.musicianBtn}
            onPress={() => {
              setStatusMessage('');
              setActiveMode('musician');
            }}>
            <Text style={styles.musicianBtnText}>Muzisyen / Sanatci</Text>
            <Text style={styles.musicianBtnSub}>
              Sarki paylas, resim ekle, grubunu ve konser alanini belirle
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.listenerBtn}
            onPress={() => setActiveMode('listener')}>
            <Text style={styles.listenerBtnText}>Dinleyici</Text>
            <Text style={styles.listenerBtnSub}>
              Eklenenleri begen ve kendi konumunu gor
            </Text>
          </TouchableOpacity>

          <View style={styles.authRow}>
            <TouchableOpacity
              style={styles.authSmallBtn}
              onPress={() => setAuthView('login')}>
              <Text style={styles.authSmallBtnText}>Giris Yap</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.authSmallBtn}
              onPress={() => {
                setShowRegister(true);
                setAuthView('register');
              }}>
              <Text style={styles.authSmallBtnText}>Kayit Ol</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      {content}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splashScreen: {
    flex: 1,
    backgroundColor: '#121212',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  splashTitle: {
    fontSize: 38,
    fontWeight: 'bold',
    color: '#1DB954',
    letterSpacing: 1.5,
  },
  splashSubtitle: {
    fontSize: 15,
    color: '#B3B3B3',
    marginTop: 8,
  },
  screen: {
    flex: 1,
    backgroundColor: '#121212',
  },
  heroBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  brandBadge: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1DB954',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  heroTitle: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  heroDesc: {
    fontSize: 15,
    color: '#B3B3B3',
    textAlign: 'center',
    lineHeight: 22,
  },
  roleButtons: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 14,
  },
  musicianBtn: {
    backgroundColor: '#1DB954',
    borderRadius: 18,
    padding: 18,
  },
  musicianBtnText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000000',
  },
  musicianBtnSub: {
    fontSize: 13,
    color: '#111111',
    marginTop: 4,
  },
  listenerBtn: {
    backgroundColor: '#222222',
    borderWidth: 1,
    borderColor: '#3A3A3A',
    borderRadius: 18,
    padding: 18,
  },
  listenerBtnText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  listenerBtnSub: {
    fontSize: 13,
    color: '#B3B3B3',
    marginTop: 4,
  },
  authRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  authSmallBtn: {
    flex: 1,
    backgroundColor: '#181818',
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: 'center',
  },
  authSmallBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#262626',
  },
  headerBarTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  backButton: {
    backgroundColor: '#242424',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  switchButton: {
    backgroundColor: '#1DB954',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  switchButtonText: {
    color: '#000000',
    fontSize: 12,
    fontWeight: 'bold',
  },
  scrollBody: {
    padding: 18,
    gap: 12,
    paddingBottom: 40,
  },
  heading: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 4,
  },
  field: {
    backgroundColor: '#1E1E1E',
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#FFFFFF',
    fontSize: 15,
  },
  noteField: {
    minHeight: 78,
    textAlignVertical: 'top',
  },
  photoSelectorRow: {
    flexDirection: 'row',
    gap: 8,
  },
  photoChip: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 18,
    paddingVertical: 9,
    alignItems: 'center',
  },
  photoChipActive: {
    backgroundColor: '#1DB954',
    borderColor: '#1DB954',
  },
  photoChipText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  photoChipTextActive: {
    color: '#000000',
    fontWeight: 'bold',
  },
  previewImage: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    backgroundColor: '#1E1E1E',
  },
  statusText: {
    color: '#1DB954',
    fontSize: 13,
    fontWeight: '600',
  },
  publishBtn: {
    backgroundColor: '#1DB954',
    paddingVertical: 15,
    borderRadius: 28,
    alignItems: 'center',
    marginTop: 4,
  },
  publishBtnText: {
    color: '#000000',
    fontSize: 15,
    fontWeight: 'bold',
  },
  homeBridgeCard: {
    backgroundColor: '#181818',
    borderWidth: 1,
    borderColor: '#282828',
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  homeBridgeTitle: {
    color: '#B3B3B3',
    fontSize: 12,
    fontWeight: 'bold',
  },
  locationBox: {
    backgroundColor: '#19241D',
    borderWidth: 1,
    borderColor: '#284A34',
    borderRadius: 14,
    padding: 16,
    gap: 8,
  },
  locationLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#1DB954',
    letterSpacing: 1,
  },
  locationValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  locationInput: {
    backgroundColor: '#121212',
    borderWidth: 1,
    borderColor: '#2F3E34',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#FFFFFF',
    fontSize: 14,
    marginTop: 4,
  },
  locationBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#1DB954',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
  },
  locationBtnText: {
    color: '#000000',
    fontSize: 13,
    fontWeight: 'bold',
  },
  postCard: {
    backgroundColor: '#181818',
    borderWidth: 1,
    borderColor: '#282828',
    borderRadius: 14,
    padding: 15,
    gap: 6,
  },
  cardImage: {
    width: '100%',
    height: 165,
    borderRadius: 10,
    backgroundColor: '#242424',
    marginBottom: 4,
  },
  postTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  postBand: {
    fontSize: 13,
    color: '#1DB954',
    fontWeight: '600',
  },
  postVenue: {
    fontSize: 13,
    color: '#D4D4D4',
  },
  postNote: {
    fontSize: 14,
    color: '#B3B3B3',
    lineHeight: 20,
    marginTop: 2,
  },
  postLikes: {
    fontSize: 12,
    color: '#9E9E9E',
    marginTop: 4,
  },
  likeAction: {
    alignSelf: 'flex-start',
    backgroundColor: '#262626',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    marginTop: 6,
  },
  likeActionActive: {
    backgroundColor: '#1DB954',
  },
  likeActionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  likeActionTextActive: {
    color: '#000000',
  },
});