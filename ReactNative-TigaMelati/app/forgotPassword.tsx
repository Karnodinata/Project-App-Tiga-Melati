import React, { useState, useEffect } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, Modal } from "react-native";
import { supabase } from "../constants/supabase";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === "PASSWORD_RECOVERY") {
          setShowResetModal(true);
        }
      }
    );
    return () => {
      listener?.subscription.unsubscribe();
    };
  }, []);

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert("Error", "Email wajib diisi.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) throw error;
      Alert.alert(
        "Link Terkirim",
        "Silakan cek email Anda untuk reset password."
      );
      router.replace("/loginScreen");
    } catch (err: any) {
      Alert.alert("Gagal", err.message || "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!newPassword.trim()) {
      Alert.alert("Error", "Password baru wajib diisi.");
      return;
    }
    setUpdating(true);
    const { data, error } = await supabase.auth.updateUser({ password: newPassword });
    setUpdating(false);
    if (data) {
      Alert.alert("Sukses", "Password berhasil diubah. Silakan login dengan password baru.");
      setShowResetModal(false);
      router.replace("/loginScreen");
    }
    if (error) {
      Alert.alert("Gagal", error.message || "Terjadi kesalahan.");
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Lupa Password</Text>
      </View>
      <View style={styles.formContainer}>
        <Text style={styles.label}>Masukkan Email Akun Anda</Text>
        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor="#BCA18D"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <TouchableOpacity
          style={[styles.button, loading && styles.disabledButton]}
          onPress={handleForgotPassword}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Kirim Link Reset</Text>
          )}
        </TouchableOpacity>
      </View>
      <Modal
        visible={showResetModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowResetModal(false)}
      >
        <View style={{
          flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(0,0,0,0.3)"
        }}>
          <View style={{
            backgroundColor: "#fff", padding: 24, borderRadius: 16, width: "85%"
          }}>
            <Text style={{ fontSize: 18, fontWeight: "bold", color: "#7B1F1F", marginBottom: 16, textAlign: "center" }}>
              Masukkan Password Baru
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Password baru"
              placeholderTextColor="#BCA18D"
              secureTextEntry
              value={newPassword}
              onChangeText={setNewPassword}
            />
            <TouchableOpacity
              style={[styles.button, updating && styles.disabledButton]}
              onPress={handleUpdatePassword}
              disabled={updating}
            >
              {updating ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Ubah Password</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5E9DA",
    justifyContent: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#7B1F1F",
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(139,94,60,0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#fff",
    flex: 1,
    textAlign: "center",
  },
  formContainer: {
    backgroundColor: "#fff",
    margin: 24,
    borderRadius: 16,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  label: {
    fontSize: 16,
    color: "#7B1F1F",
    marginBottom: 16,
    fontWeight: "600",
    textAlign: "center",
  },
  input: {
    borderWidth: 1,
    borderColor: "#8B5E3C",
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: "#7B1F1F",
    marginBottom: 24,
    backgroundColor: "#F5E9DA",
  },
  button: {
    backgroundColor: "#8B5E3C",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
  },
  disabledButton: {
    backgroundColor: "#BCA18D",
    opacity: 0.7,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
    letterSpacing: 0.5,
    textAlign: "center",
  },
});

export default ForgotPassword; 