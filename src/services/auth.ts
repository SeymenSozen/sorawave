import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';

export type Role = 'musician' | 'listener';

export interface UserProfile {
  uid: string;
  username?: string;
  email: string;
  displayName: string;
  role: Role;
}

const USERNAME_REGEX = /^[a-z0-9._]{3,20}$/;

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/^@+/, '');
}

export function validateUsername(raw: string): string | null {
  const username = normalizeUsername(raw);
  if (username.length < 3 || username.length > 20) {
    return 'Kullanıcı adı 3 ile 20 karakter arasında olmalı.';
  }
  if (!USERNAME_REGEX.test(username)) {
    return 'Kullanıcı adı sadece küçük harf, rakam, nokta ve alt çizgi içerebilir.';
  }
  return null;
}

export async function isUsernameAvailable(raw: string): Promise<boolean> {
  const username = normalizeUsername(raw);
  const snap = await firestore().collection('usernames').doc(username).get();
  return !snap.exists();
}

export async function register(
  email: string,
  password: string,
  rawUsername: string,
  role: Role,
): Promise<UserProfile> {
  const username = normalizeUsername(rawUsername);
  const validationError = validateUsername(username);
  if (validationError) {
    const err: any = new Error(validationError);
    err.code = 'auth/invalid-username';
    throw err;
  }

  const available = await isUsernameAvailable(username);
  if (!available) {
    const err: any = new Error('Username already taken');
    err.code = 'auth/username-taken';
    throw err;
  }

  const cred = await auth().createUserWithEmailAndPassword(email, password);
  const profile: UserProfile = {
    uid: cred.user.uid,
    username,
    email,
    displayName: username,
    role,
  };

  try {
    await cred.user.updateProfile({ displayName: username });
    const usernameRef = firestore().collection('usernames').doc(username);
    const userRef = firestore().collection('users').doc(cred.user.uid);

    await firestore().runTransaction(async tx => {
      const existing = await tx.get(usernameRef);
      if (existing.exists()) {
        const err: any = new Error('Username already taken');
        err.code = 'auth/username-taken';
        throw err;
      }
      tx.set(usernameRef, {
        uid: cred.user.uid,
        email,
        createdAt: firestore.FieldValue.serverTimestamp(),
      });
      tx.set(userRef, {
        ...profile,
        createdAt: firestore.FieldValue.serverTimestamp(),
      });
    });

    return profile;
  } catch (e) {
    // Firestore yazımı başarısız olursa yarım kalan Auth hesabını temizle
    try {
      await cred.user.delete();
    } catch {
      // ignore cleanup error
    }
    throw e;
  }
}

export async function login(identifier: string, password: string) {
  const trimmed = identifier.trim();
  const isEmail = trimmed.includes('@') && !trimmed.startsWith('@');
  let email = trimmed;

  if (!isEmail) {
    const username = normalizeUsername(trimmed);
    if (validateUsername(username)) {
      const err: any = new Error('Invalid credentials');
      err.code = 'auth/invalid-credential';
      throw err;
    }
    const snap = await firestore().collection('usernames').doc(username).get();
    const data = snap.exists() ? (snap.data() as { email?: string }) : null;
    if (!data?.email) {
      const err: any = new Error('Invalid credentials');
      err.code = 'auth/invalid-credential';
      throw err;
    }
    email = data.email;
  }

  await auth().signInWithEmailAndPassword(email, password);
}

export function logout() {
  return auth().signOut();
}

export async function getProfile(uid: string): Promise<UserProfile | null> {
  const snap = await firestore().collection('users').doc(uid).get();
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

export function getErrorMessage(code?: string): string {
  switch (code) {
    case 'auth/invalid-username':
      return 'Geçersiz kullanıcı adı.';
    case 'auth/username-taken':
      return 'Bu kullanıcı adı zaten alınmış. Başka bir tane dene.';
    case 'auth/invalid-email':
      return 'Geçersiz e-posta adresi.';
    case 'auth/user-disabled':
      return 'Bu hesap devre dışı bırakılmış.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Kullanıcı adı, e-posta veya şifre hatalı.';
    case 'auth/email-already-in-use':
      return 'Bu e-posta zaten kayıtlı.';
    case 'auth/weak-password':
      return 'Şifre en az 6 karakter olmalı.';
    case 'auth/too-many-requests':
      return 'Çok fazla deneme yapıldı. Lütfen daha sonra tekrar dene.';
    case 'auth/network-request-failed':
      return 'İnternet bağlantını kontrol et.';
    case 'firestore/permission-denied':
      return 'Veritabanı izni yok (Firestore kurallarını kontrol et).';
    default:
      console.warn('Auth hatası:', code);
      return `Bir hata oluştu (${code ?? 'bilinmiyor'}). Lütfen tekrar dene.`;
  }
}
