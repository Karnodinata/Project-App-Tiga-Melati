import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
} from "react-native";
import { supabase } from "../constants/supabase";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { Ionicons } from "@expo/vector-icons";
import ErrorModal from "./components/ErrorModal";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Colors } from "../constants/Colors";

import {
  registerForPushNotificationsAsync,
  saveTokenToSupabase,
} from "./services/notificationServices";

const LoginScreen = () => {
  const [credentials, setCredentials] = useState({
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorModalVisible, setErrorModalVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleInputChange = (field: string, value: string) => {
    setCredentials((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const showErrorModal = (message: string) => {
    setErrorMessage(message);
    setErrorModalVisible(true);
  };

  const handleLogin = async () => {
    if (!credentials.email || !credentials.password) {
      showErrorModal("Email dan password wajib diisi.");
      return;
    }

    try {
      setLoading(true);

      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email: credentials.email,
          password: credentials.password,
        });

      if (authError) {
        throw authError;
      }

      const authUserId = authData.user?.id;
      if (!authUserId) {
        throw new Error("User ID tidak ditemukan setelah login Supabase Auth.");
      }
      console.log("Login sukses! Supabase Auth User ID (UUID):", authUserId);

      const { data: tbUserData, error: tbUserError } = await supabase
        .from("tb_user")
        .select("id_user, email, role, auth_user_id")
        .eq("auth_user_id", authUserId)
        .single();

      if (tbUserError) {
        console.error("Error mengambil data dari tb_user:", tbUserError);
        throw new Error(
          "Gagal mengambil informasi pengguna dari tabel tb_user. Pastikan akun Anda terdaftar di sistem."
        );
      }
      if (!tbUserData) {
        throw new Error(
          "Data pengguna tidak ditemukan di tabel tb_user. Silakan hubungi administrator."
        );
      }
      console.log("Data dari tb_user:", tbUserData);
      console.log("tbUserData.id_user:", tbUserData.id_user);

      const intUserId = tbUserData.id_user;

      if (typeof intUserId !== "number" || !Number.isInteger(intUserId)) {
        console.error(
          "Kesalahan fatal: id_user dari tb_user bukan integer yang valid. Nilai:",
          intUserId,
          "Tipe:",
          typeof intUserId
        );
        throw new Error(
          "Data ID pengguna tidak valid (ID bukan angka). Silakan hubungi administrator."
        );
      }

      console.log("Menggunakan intUserId (int4) untuk tb_peserta:", intUserId);

      const { data: pesertaData, error: pesertaError } = await supabase
        .from("tb_peserta")
        .select("id_peserta, nama_lengkap, id_kelas")
        .eq("id_user", intUserId)
        .single();

      if (pesertaError) {
        console.error("Error mengambil data peserta:", pesertaError);
        throw new Error(
          "Gagal mengambil informasi peserta. Pastikan data peserta Anda sudah terdaftar dan terhubung."
        );
      }
      if (!pesertaData) {
        throw new Error(
          "Data peserta tidak ditemukan untuk user ini. Silakan hubungi administrator."
        );
      }
      console.log("Data Peserta dari tb_peserta:", pesertaData);

      const idKelasPeserta = pesertaData.id_kelas;

      // Cek status pembayaran dari tabel transactions
      const { data: transaksiTerakhir, error: transaksiError } = await supabase
        .from("transactions")
        .select("status")
        .eq("id_peserta", pesertaData.id_peserta)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (transaksiError) {
        console.error("Error mengambil data transaksi:", transaksiError);
        throw new Error("Gagal mengambil informasi pembayaran.");
      }

      if (!transaksiTerakhir || transaksiTerakhir.status !== "success") {
        router.replace({
          pathname: "/bayarDaftar",
          params: {
            id_peserta: pesertaData.id_peserta,
            nama_lengkap: pesertaData.nama_lengkap,
            email: tbUserData.email,
            nomor_tlp: "",
          },
        });
        setLoading(false);
        return;
      }

      const userDataToStore = {
        authUserId: authUserId,
        intUserId: intUserId,
        namaLengkap: pesertaData.nama_lengkap,
        idPeserta: pesertaData.id_peserta,
        idKelas: idKelasPeserta,
        namaKelas: null,
      };

      if (idKelasPeserta !== null) {
        const { data: kelasData, error: kelasError } = await supabase
          .from("tb_kelas")
          .select("nama_kelas") 
          .eq("id_kelas", idKelasPeserta)
          .single();

        if (kelasError) {
          console.error("Error mengambil data kelas:", kelasError);
        } else if (kelasData) {
          userDataToStore.namaKelas = kelasData.nama_kelas;
        }
      }

      await AsyncStorage.setItem("userData", JSON.stringify(userDataToStore));
      console.log("Data pengguna disimpan di AsyncStorage:", userDataToStore);

      try {
        const token = await registerForPushNotificationsAsync();
        if (token) {
          console.log("Token notifikasi diterima, menyimpan ke database...");
          await saveTokenToSupabase(token);
        }
      } catch (notifError) {
        console.error("Gagal mendaftarkan push notification:", notifError);
      }

      Alert.alert(
        "Login Berhasil",
        `Selamat datang kembali, ${pesertaData.nama_lengkap || "Pengguna"}!`
      );

      let targetRoute: "/dashboardPenentuan" | "/dashboardPreElementary" | "/dashboardElementary" | "/dashboardIntermediate" | "/dashboardConversation" = "/dashboardPenentuan";

      if (idKelasPeserta === null) {
        targetRoute = "/dashboardPenentuan";
      } else if (idKelasPeserta === 1) {
        targetRoute = "/dashboardPreElementary";
      } else if (idKelasPeserta === 2) {
        targetRoute = "/dashboardElementary";
      } else if (idKelasPeserta === 3) {
        targetRoute = "/dashboardIntermediate";
      } else if (idKelasPeserta === 4) {
        targetRoute = "/dashboardConversation";
      } else {
        console.warn("ID Kelas tidak dikenal:", idKelasPeserta);
        targetRoute = "/dashboardPenentuan";
      }

      console.log("Mengarahkan ke:", targetRoute);
      router.replace(targetRoute);
    } catch (error: any) {
      let displayMessage = "Terjadi kesalahan saat login.";

      // Tangani semua error teknis Supabase agar tidak muncul ke user
      const errMsg = (error && (error.message || error.error_description || error.name || ""))?.toLowerCase() || "";
      if (errMsg.includes("invalid login credentials")) {
        displayMessage = "Email atau password salah.";
      } else if (errMsg.includes("email not confirmed")) {
        displayMessage = "Email belum dikonfirmasi. Silakan cek email Anda.";
      } else if (errMsg.includes("nobridge") || errMsg.includes("authapierror") || errMsg.includes("supabase")) {
        displayMessage = "Terjadi kesalahan pada sistem. Silakan coba lagi nanti.";
      } else {
        displayMessage = "Terjadi kesalahan saat login. Silakan cek kembali data Anda.";
      }
      showErrorModal(displayMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAwareScrollView
      contentContainerStyle={styles.scrollContainer}
      enableOnAndroid={true}
      extraScrollHeight={100}
      keyboardShouldPersistTaps="handled"
    >
      <ErrorModal
        visible={errorModalVisible}
        onClose={() => setErrorModalVisible(false)}
        title="Login Gagal"
        message={errorMessage}
      />

      <LinearGradient
        colors={["#7B1F1F", "#7B1F1F"]}
        style={styles.headerGradient}
      >
        <View style={styles.headerContent}>
          <Image
            source={{ uri: "https://via.placeholder.com/100" }}
            style={styles.logo}
          />
          <Text style={styles.title}>Tiga Melati</Text>
          <Text style={styles.subtitle}>English Course</Text>
        </View>
      </LinearGradient>

      <View style={styles.formContainer}>
        <Text style={styles.welcomeText}>Welcome Back!</Text>
        <Text style={styles.instructionText}>Please log in to continue</Text>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your email"
            value={credentials.email}
            onChangeText={(text) => handleInputChange("email", text)}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholderTextColor="#aaa"
            autoComplete="email"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Password</Text>
          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.passwordInput}
              placeholder="Enter your password"
              secureTextEntry={!showPassword}
              value={credentials.password}
              onChangeText={(text) => handleInputChange("password", text)}
              placeholderTextColor="#aaa"
              autoComplete="current-password"
            />
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={togglePasswordVisibility}
              activeOpacity={0.7}
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={24}
                color="#4c669f"
              />
            </TouchableOpacity>
          </View>
        </View>

       

        <TouchableOpacity
          style={[styles.loginButton, loading && styles.disabledButton]}
          onPress={handleLogin}
          disabled={loading}
          activeOpacity={0.8}
        >
          <Text style={styles.loginButtonText}>
            {loading ? "Logging in..." : "Login"}
          </Text>
        </TouchableOpacity>

        <View style={styles.dividerContainer}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity
          style={styles.signupContainer}
          onPress={() => router.push("/signUpScreen")}
          activeOpacity={0.7}
        >
          <Text style={styles.signupText}>
            Not a student yet?{" "}
            <Text style={styles.signupHighlight}>Let's Apply</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAwareScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
    backgroundColor: '#7B1F1F',
  },
  headerGradient: {
    paddingVertical: 40,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerContent: {
    alignItems: "center",
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 20,
    color: "#e0e6ff",
    marginTop: 5,
    textAlign: "center",
  },
  formContainer: {
    marginTop: -20,
    backgroundColor: "#fff",
    marginHorizontal: 20,
    borderRadius: 15,
    paddingHorizontal: 20,
    paddingVertical: 30,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 8,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: "600",
    color: "#333",
    textAlign: "center",
    marginBottom: 8,
  },
  instructionText: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    marginBottom: 25,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    marginBottom: 8,
    fontWeight: "500",
    color: "#555",
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: Colors.light.tabIconDefault,
    borderRadius: 10,
    paddingHorizontal: 15,
    backgroundColor: '#fff',
    fontSize: 16,
    color: Colors.light.text,
  },
  passwordContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 10,
    backgroundColor: "#f7f9fc",
  },
  passwordInput: {
    flex: 1,
    height: 50,
    paddingHorizontal: 15,
    fontSize: 16,
    color: "#333",
  },
  eyeIcon: {
    paddingHorizontal: 15,
    height: 50,
    justifyContent: "center",
  },
  forgotPassword: {
    alignSelf: "flex-end",
    marginBottom: 25,
  },
  forgotPasswordText: {
    color: "#4c669f",
    fontSize: 14,
    fontWeight: "500",
  },
  loginButton: {
    backgroundColor: '#8B5E3C',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
  disabledButton: {
    backgroundColor: Colors.light.tabIconDefault,
    opacity: 0.7,
  },
  loginButtonText: {
    color: '#F5E9DA',
    fontSize: 18,
    fontWeight: "bold",
    letterSpacing: 0.5,
    textAlign: "center",
  },
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 25,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#e0e0e0",
  },
  dividerText: {
    paddingHorizontal: 15,
    color: "#888",
    fontSize: 14,
    fontWeight: "500",
  },
  signupContainer: {
    alignItems: "center",
    marginTop: 5,
  },
  signupText: {
    color: "#555",
    fontSize: 16,
  },
  signupHighlight: {
    color: "#4c669f",
    fontWeight: "600",
  },
});

export default LoginScreen;
