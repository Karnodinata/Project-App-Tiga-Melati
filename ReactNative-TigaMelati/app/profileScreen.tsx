import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { supabase } from "../constants/supabase";

interface Peserta {
  id_peserta: number;
  nama_lengkap: string;
  alamat: string;
  nomor_tlp: string;
  asal_sekolah: string;
  kelas_kursus: string;
  nama_ortu: string;
  pekerjaan_ortu: string;
  email: string;
}

const ProfileScreen = () => {
  const [profileData, setProfileData] = useState<Peserta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLatestProfile = async () => {
    try {
      const { data, error } = await supabase
        .from("tb_peserta")
        .select("*")
        .order("id_peserta", { ascending: false })
        .limit(1);

      if (error) {
        throw error;
      }

      if (data && data.length > 0) {
        setProfileData(data[0]);
      } else {
        setProfileData(null);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to fetch profile data");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLatestProfile();
  }, []);

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator size="large" color="#0000ff" />
      ) : error ? (
        <Text style={styles.error}>Error: {error}</Text>
      ) : profileData ? (
        <View style={styles.profileContainer}>
          <Text style={styles.label}>Nama Lengkap:</Text>
          <Text style={styles.value}>{profileData.nama_lengkap}</Text>

          <Text style={styles.label}>Alamat:</Text>
          <Text style={styles.value}>{profileData.alamat}</Text>

          <Text style={styles.label}>Nomor Telepon:</Text>
          <Text style={styles.value}>{profileData.nomor_tlp}</Text>

          <Text style={styles.label}>Asal Sekolah:</Text>
          <Text style={styles.value}>{profileData.asal_sekolah}</Text>

          <Text style={styles.label}>Kelas Kursus:</Text>
          <Text style={styles.value}>{profileData.kelas_kursus}</Text>

          <Text style={styles.label}>Nama Ortu:</Text>
          <Text style={styles.value}>{profileData.nama_ortu}</Text>

          <Text style={styles.label}>Pekerjaan Ortu:</Text>
          <Text style={styles.value}>{profileData.pekerjaan_ortu}</Text>

          <Text style={styles.label}>Email:</Text>
          <Text style={styles.value}>{profileData.email}</Text>
        </View>
      ) : (
        <Text style={styles.noData}>No profile data available.</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  profileContainer: {
    width: "100%",
    padding: 20,
    backgroundColor: "#f9f9f9",
    borderRadius: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 5,
  },
  value: {
    fontSize: 14,
    marginBottom: 15,
  },
  error: {
    color: "red",
    fontSize: 16,
    textAlign: "center",
  },
  noData: {
    fontSize: 16,
    color: "#888",
    textAlign: "center",
  },
});

export default ProfileScreen;