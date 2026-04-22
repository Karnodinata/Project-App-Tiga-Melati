// app/cbt/hasil/[nilaiCbtId].tsx

import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { supabase } from "../../../constants/supabase";

interface Result {
  id_nilai: number;
  nilai_akhir: number;
  test_pass_status: string | null;
  tb_peserta: { nama_lengkap: string } | null;
  tb_cbt: { nama_cbt: string } | null;
}

export default function ResultScreen() {
  const { nilaiCbtId } = useLocalSearchParams<{ nilaiCbtId: string }>();
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!nilaiCbtId) {
      setLoading(false);
      return;
    }

    if (isNaN(Number(nilaiCbtId)) || Number(nilaiCbtId) <= 0) {
      Alert.alert("Error", "ID Nilai CBT tidak valid. Gagal mengumpulkan tes.");
      setIsSubmitting(false);
      return;
    }

    const fetchResult = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("tb_nilai_cbt")
          .select(`
            id_nilai, 
            nilai_akhir, 
            test_pass_status, 
            tb_peserta!inner(nama_lengkap), 
            tb_cbt!inner(nama_cbt)
          `)
          .eq("id_nilai", nilaiCbtId)
          .single();

        if (error) throw error;
        setResult({
          ...data,
          tb_peserta: Array.isArray(data.tb_peserta) ? data.tb_peserta[0] : data.tb_peserta,
          tb_cbt: Array.isArray(data.tb_cbt) ? data.tb_cbt[0] : data.tb_cbt,
        });
      } catch (error: any) {
        console.error("Error fetching result:", error);
        alert("Gagal memuat hasil tes: " + error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchResult();
  }, [nilaiCbtId]);

  if (loading) {
    return (
      <ActivityIndicator style={styles.centered} size="large" color="#007bff" />
    );
  }

  if (!result) {
    return (
      <View style={styles.centered}>
        <Text>Gagal memuat atau hasil tidak ditemukan.</Text>
        <TouchableOpacity
          style={styles.homeButton}
          onPress={() => router.replace("/cbt")}
        >
          <Text style={styles.homeButtonText}>Kembali</Text>
        </TouchableOpacity>
      </View>
    );
  }

  console.log("📊 Using existing nilaiCbtId:", result.id_nilai);
  console.log("📊 Created new nilaiCbtId:", result.id_nilai);
  console.log("📊 Nilai CBT ID saved:", result.id_nilai, "Score:", result.nilai_akhir);
  console.log("🔍 Pre-submit state:", { 
    pesertaId: result.tb_peserta?.nama_lengkap, 
    nilaiCbtId: result.id_nilai 
  });

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Hasil Tes Selesai</Text>
        <Text style={styles.testName}>{result.tb_cbt?.nama_cbt}</Text>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Nama Peserta</Text>
          <Text style={styles.value}>{result.tb_peserta?.nama_lengkap}</Text>
        </View>
        <View style={styles.scoreContainer}>
          <Text style={styles.scoreLabel}>SKOR AKHIR</Text>
          <Text style={styles.scoreValue}>{result.nilai_akhir ?? 0}</Text>
        </View>

        {result.test_pass_status && (
          <View style={styles.infoRow}>
            <Text style={styles.label}>Status</Text>
            <Text style={styles.value}>{result.test_pass_status}</Text>
          </View>
        )}

        <TouchableOpacity
          style={styles.homeButton}
          onPress={() => router.replace("/loginScreen")}
        >
          <Text style={styles.homeButtonText}>Login ke kelas anda!</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#e9ecef",
    padding: 20,
  },
  card: {
    backgroundColor: "white",
    borderRadius: 15,
    padding: 25,
    width: "100%",
    alignItems: "center",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 10, color: "#333" },
  testName: { fontSize: 18, color: "gray", marginBottom: 25 },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    paddingVertical: 12,
  },
  label: { fontSize: 16, color: "#555" },
  value: { fontSize: 16, fontWeight: "bold", color: "#333" },
  scoreContainer: { marginVertical: 30, alignItems: "center" },
  scoreLabel: { fontSize: 16, color: "gray" },
  scoreValue: { fontSize: 64, fontWeight: "bold", color: "#007bff" },
  homeButton: {
    marginTop: 30,
    backgroundColor: "#007bff",
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 50,
  },
  homeButtonText: { color: "white", fontSize: 16, fontWeight: "bold" },
});
