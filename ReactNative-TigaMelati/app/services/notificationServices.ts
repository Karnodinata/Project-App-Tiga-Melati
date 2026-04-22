// Lokasi file: app/services/notificationServices.ts

import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { supabase } from '../../constants/supabase';

// Konfigurasi bagaimana notifikasi akan muncul saat aplikasi sedang dibuka
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Fungsi utama untuk mendaftarkan device dan mendapatkan token
export async function registerForPushNotificationsAsync() {
  let token;

  // Notifikasi hanya berfungsi di device fisik, bukan simulator
  //if (!Notifications.isDevice) {
  //  alert('Must use physical device for Push Notifications');
  //  return;
  //}
  
  // Memeriksa izin yang sudah ada
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  // Jika belum ada izin, kita minta izin ke pengguna
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  // Jika pengguna tidak memberikan izin, kita keluar dari fungsi
  if (finalStatus !== 'granted') {
    alert('Failed to get push token for push notification!');
    return;
  }
  
  // Dapatkan Expo Push Token
  // Ganti 'YOUR_PROJECT_ID' dengan Project ID dari app.json Anda
  try {
    // Anda bisa temukan Project ID di file app.json -> extra.eas.projectId
    const projectId = 'd76424c0-c8c1-4081-868e-66231d105b7b'; // <-- GANTI INI DENGAN PROJECT ID ANDA
    token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    console.log('Expo Push Token:', token);
  } catch (e) {
    console.error("Could not get a push token.", e);
  }
  
  // Konfigurasi tambahan untuk Android
  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  return token;
}

// Fungsi untuk menyimpan token ke database Supabase
export async function saveTokenToSupabase(token: string) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  // Gunakan upsert: jika user sudah punya token, update. jika belum, buat baru.
  // 'user_id' adalah kolom yang kita jadikan patokan untuk konflik (onConflict).
  const { error } = await supabase
    .from('tb_push_tokens')
    .upsert({ user_id: user.id, token: token }, { onConflict: 'user_id' });
  
  if (error) {
    console.error('Error saving push token:', error);
  } else {
    console.log('Push token saved successfully!');
  }
}