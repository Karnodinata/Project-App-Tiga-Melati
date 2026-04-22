// app/signUpScreen.tsx
import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Alert, StatusBar } from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from "../constants/supabase";
import { router } from "expo-router";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import AuthHeader from "./components/AuthHeader";
import FormField from "./components/FormField";
import PickerInput from "./components/PickerInput";
import FormSection from "./components/FormSection";
import { pekerjaanOrangTuaOptions } from "./constants/jobOptions";
import { Colors } from "../constants/Colors";

const MAROON = '#7B1F1F';
const BROWN = '#8B5E3C';
const CREAM = '#F5E9DA';

const SignUpScreen = () => {
  const [formData, setFormData] = useState({
    nama_lengkap: "",
    alamat: "",
    nomor_tlp: "",
    asal_sekolah: "",
    nama_ortu: "",
    jenis_pekerjaan_orangtua: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Partial<typeof formData>>({});

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    let processedValue = value;
    if (field === "nomor_tlp") {
      processedValue = value.replace(/[^0-9]/g, "");
    }
    setFormData((prev) => ({ ...prev, [field]: processedValue }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<typeof formData> = {};
    if (!formData.nama_lengkap.trim())
      newErrors.nama_lengkap = "Nama lengkap wajib diisi.";
    if (!formData.nomor_tlp.trim())
      newErrors.nomor_tlp = "Nomor telepon wajib diisi.";
    else if (formData.nomor_tlp.length < 10)
      newErrors.nomor_tlp = "Nomor telepon minimal 10 digit.";

    if (!formData.email.trim()) newErrors.email = "Email wajib diisi.";
    else if (!/\S+@\S+\.\S/.test(formData.email))
      newErrors.email = "Format email tidak valid.";

    if (!formData.password) {
      newErrors.password = "Password wajib diisi.";
    } else if (formData.password.length < 6) {
      newErrors.password = "Password minimal 6 karakter.";
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Konfirmasi password tidak cocok.";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      Alert.alert(
        "Validasi Gagal",
        "Mohon periksa kembali data yang Anda masukkan."
      );
      return;
    }

    setLoading(true);

    try {
      const { data: authData, error: signUpError } = await supabase.auth.signUp(
        {
          email: formData.email,
          password: formData.password,
        }
      );

      if (signUpError) throw signUpError;
      if (!authData.user) throw new Error("Gagal membuat akun otentikasi.");

      const authUserId = authData.user.id;

      const { data: userProfile, error: userInsertError } = await supabase
        .from("tb_user")
        .insert({
          email: formData.email,
          role: "peserta",
          auth_user_id: authUserId,
        })
        .select("id_user")
        .single();

      if (userInsertError) throw userInsertError;
      if (!userProfile) throw new Error("Gagal membuat profil user.");

      const idUser = userProfile.id_user;

      const pesertaDataToSubmit = {
        nama_lengkap: formData.nama_lengkap,
        alamat: formData.alamat || null,
        nomor_tlp: formData.nomor_tlp, 
        asal_sekolah: formData.asal_sekolah || null,
        nama_ortu: formData.nama_ortu || null,
        jenis_pekerjaan_orangtua: formData.jenis_pekerjaan_orangtua || null,
        id_user: idUser,
        UUID: authUserId,
        id_kelas: null,
      };

      const { error: pesertaInsertError } = await supabase
        .from("tb_peserta")
        .insert(pesertaDataToSubmit);

      if (pesertaInsertError && pesertaInsertError.code !== "23505") {
        throw pesertaInsertError;
      }

      const { data: pesertaData, error: pesertaError } = await supabase
        .from("tb_peserta")
        .select("id_peserta, nama_lengkap, id_kelas")
        .eq("id_user", idUser)
        .single();

      if (pesertaError) throw pesertaError;
      if (!pesertaData) throw new Error("Gagal membuat profil peserta.");

      const { data: transaksiTerakhir, error: transaksiError } = await supabase
        .from("transactions")
        .select("status")
        .eq("id_peserta", pesertaData.id_peserta)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (transaksiError) throw transaksiError;

      if (!transaksiTerakhir || transaksiTerakhir.status !== "success") {
        router.replace({
          pathname: "/bayarDaftar",
          params: {
            id_peserta: pesertaData.id_peserta,
            nama_lengkap: pesertaData.nama_lengkap,
            email: formData.email,
            nomor_tlp: formData.nomor_tlp,
          },
        });
        setLoading(false);
        return;
      }

      const idPeserta = pesertaData.id_peserta;

      router.replace({
        pathname: "/bayarDaftar",
        params: {
          id_peserta: idPeserta,
          nama_lengkap: formData.nama_lengkap,
          email: formData.email,
          nomor_tlp: formData.nomor_tlp,
        },
      });
    } catch (error: any) {
      console.error("Submit error:", error);
      if (error.code !== "23505") {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          await supabase.auth.admin.deleteUser(user.id);
          console.log("Auth user yang tidak memiliki profil berhasil dihapus.");
        }
      }

      Alert.alert(
        "Pendaftaran Gagal",
        error.message || "Terjadi kesalahan. Silakan coba lagi."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAwareScrollView
      contentContainerStyle={styles.scrollContainer}
      enableOnAndroid={true}
      extraScrollHeight={0}
      keyboardShouldPersistTaps="handled"
    >
      <StatusBar backgroundColor={MAROON} barStyle="light-content" />
      <SafeAreaView edges={['top']} style={{ backgroundColor: MAROON }}>
        <AuthHeader
          title="Pendaftaran Kursus"
          subtitle="Mulai perjalanan belajar Anda bersama kami"
        />
      </SafeAreaView>

      <View style={styles.formContainer}>
        <FormSection title="Informasi Pribadi">
          <FormField
            label="Nama Lengkap"
            value={formData.nama_lengkap}
            onChangeText={(text) => handleInputChange("nama_lengkap", text)}
            placeholder="Masukkan nama lengkap"
            errorText={errors.nama_lengkap}
            required
          />
          <FormField
            label="Alamat"
            value={formData.alamat}
            onChangeText={(text) => handleInputChange("alamat", text)}
            placeholder="Masukkan alamat (Opsional)"
            multiline
            numberOfLines={3}
            errorText={errors.alamat}
          />
          <FormField
            label="Nomor Telepon"
            value={formData.nomor_tlp}
            onChangeText={(text) => handleInputChange("nomor_tlp", text)}
            placeholder="Contoh: 081234567890"
            keyboardType="numeric"
            errorText={errors.nomor_tlp}
            required
          />
          <FormField
            label="Email"
            value={formData.email}
            onChangeText={(text) => handleInputChange("email", text)}
            placeholder="Masukkan email aktif Anda"
            keyboardType="email-address"
            autoCapitalize="none"
            errorText={errors.email}
            required
          />
          <FormField
            label="Password"
            value={formData.password}
            onChangeText={(text) => handleInputChange("password", text)}
            placeholder="Buat password minimal 6 karakter"
            secureTextEntry
            errorText={errors.password}
            required
          />
          <FormField
            label="Konfirmasi Password"
            value={formData.confirmPassword}
            onChangeText={(text) => handleInputChange("confirmPassword", text)}
            placeholder="Ketik ulang password Anda"
            secureTextEntry
            errorText={errors.confirmPassword}
            required
          />
        </FormSection>

        <FormSection title="Informasi Pendidikan">
          <FormField
            label="Asal Sekolah"
            value={formData.asal_sekolah}
            onChangeText={(text) => handleInputChange("asal_sekolah", text)}
            placeholder="Masukkan asal sekolah (Opsional)"
            errorText={errors.asal_sekolah}
          />
        </FormSection>

        <FormSection title="Informasi Orang Tua">
          <FormField
            label="Nama Orang Tua"
            value={formData.nama_ortu}
            onChangeText={(text) => handleInputChange("nama_ortu", text)}
            placeholder="Masukkan nama orang tua"
            errorText={errors.nama_ortu}
          />
          <PickerInput
            label="Pekerjaan Orang Tua"
            selectedValue={formData.jenis_pekerjaan_orangtua}
            onValueChange={(value) =>
              handleInputChange("jenis_pekerjaan_orangtua", value as string)
            }
            options={pekerjaanOrangTuaOptions}
            errorText={errors.jenis_pekerjaan_orangtua}
          />
        </FormSection>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.submitButton, loading && styles.disabledButton]}
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Text style={styles.submitButtonText}>
              {loading ? "Menyimpan..." : "Daftar Sekarang"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.signInLink}
            onPress={() => router.push("/loginScreen")}
            activeOpacity={0.7}
          >
            <Text style={styles.signInText}>
              Already have account?{" "}
              <Text style={styles.signInHighlight}>Login</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAwareScrollView>
  );
};

// Styles
const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
    backgroundColor: MAROON,
    paddingTop: 0,
  },
  formContainer: {
    marginTop: 10,
    backgroundColor: '#fff',
    marginHorizontal: 20,
    borderRadius: 28,
    padding: 24,
    marginBottom: 30,
    shadowColor: MAROON,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 8,
  },
  buttonContainer: {
    marginTop: 20,
  },
  submitButton: {
    backgroundColor: BROWN,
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
    backgroundColor: '#bdbdbd',
    opacity: 0.7,
  },
  submitButtonText: {
    color: CREAM,
    fontSize: 18,
    fontWeight: "bold",
    letterSpacing: 0.5,
    textAlign: "center",
  },
  signInLink: {
    alignSelf: "center",
    marginTop: 20,
    paddingBottom: 10,
  },
  signInText: {
    color: MAROON,
    fontSize: 16,
  },
  signInHighlight: {
    color: BROWN,
    fontWeight: "700",
  },
  input: {
    borderWidth: 1,
    borderColor: BROWN,
    backgroundColor: '#fff',
    color: MAROON,
  },
  errorText: {
    color: '#d32f2f',
    textAlign: "center",
    marginBottom: 10,
  },
});

export default SignUpScreen;
