import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  StatusBar,
  Alert,
  ActivityIndicator,
} from "react-native";
import {
  MaterialIcons,
  FontAwesome,
  AntDesign,
  Ionicons,
} from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { supabase } from "../constants/supabase";
import { useFocusEffect } from '@react-navigation/native';

const CBT_CARDS = [
  { level: 1, title: "Penentuan Kelas Level 1", id_cbt: 1, durasi: 2 },
  { level: 2, title: "Penentuan Kelas Level 2", id_cbt: 11, durasi: 5 },
  { level: 3, title: "Penentuan Kelas Level 3", id_cbt: 12, durasi: 4 },
  { level: 4, title: "Penentuan Kelas Level 4", id_cbt: 13, durasi: 5 },
];

const DashboardPenentuan = () => {
  const [loading, setLoading] = useState(true);
  const [nama_lengkap, setNama_lengkap] = useState("Peserta");
  const [id_peserta, setId_peserta] = useState<number | null>(null);
  const [tahapPenentuanTerakhir, setTahapPenentuanTerakhir] = useState<number>(0);

  // State untuk info tes penentuan
  const [placementTest, setPlacementTest] = useState<{
    id_cbt: number;
    durasi_menit: number;
  } | null>(null);

  // Fungsi untuk logout
  const handleLogout = useCallback(async () => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        Alert.alert("Logout Error", error.message);
      } else {
        router.replace("/loginScreen");
      }
    } catch (error: any) {
      Alert.alert(
        "Logout Error",
        "Terjadi kesalahan saat logout: " + error.message
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // useEffect untuk fetch user status dan placement test
  const fetchUserData = async () => {
    setLoading(true);
    try {
      // 1. Ambil user yang login
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (!user || !user.id) {
        router.replace("/loginScreen");
        return;
      }

      // 2. Ambil id_user dari tb_user
      const { data: userData, error: userDataError } = await supabase
        .from('tb_user')
        .select('id_user')
        .eq('auth_user_id', user.id)
        .single();

      if (userDataError || !userData) {
        console.error('ERROR: Gagal ambil data user:', userDataError);
        return;
      }

      // 3. Ambil peserta dari tb_peserta
      const { data: pesertaData, error: pesertaError } = await supabase
        .from('tb_peserta')
        .select('id_peserta, nama_lengkap, id_kelas, tahap_penentuan_terakhir')
        .eq('id_user', userData.id_user)
        .single();

      if (pesertaError || !pesertaData) {
        console.error('ERROR: Data peserta kosong!', pesertaError);
        return;
      }

      setNama_lengkap(pesertaData.nama_lengkap || "Peserta");
      setId_peserta(pesertaData.id_peserta || null);
      setTahapPenentuanTerakhir(pesertaData.tahap_penentuan_terakhir || 0);

      // Fetch placement test data
      const { data: placementTestData, error: placementError } =
        await supabase
          .from("tb_cbt")
          .select("id_cbt, durasi_menit")
          .eq("jenis_cbt", "penentuan kelas")
          .limit(1)
          .single();

      if (placementError && placementError.code !== "PGRST116") {
        console.error(
          "Error fetching placement test:",
          placementError.message
        );
        setPlacementTest(null);
      } else if (placementTestData) {
        setPlacementTest(placementTestData);
      } else {
        setPlacementTest(null);
      }
    } catch (error: any) {
      console.error("Gagal mengambil data user:", error.message);
      Alert.alert("Error", `Gagal memuat data pengguna: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserData();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      fetchUserData();
    }, [])
  );

  // Fungsi untuk navigasi ke tes penentuan kelas
  const handleNavigateToPlacementTest = async () => {
    if (!placementTest) {
      Alert.alert("Informasi", "Tes penentuan kelas belum tersedia saat ini.");
      return;
    }

    setLoading(true);
    try {
      router.push(`/cbt/${placementTest.id_cbt}?durasi_menit=${placementTest.durasi_menit}&id_peserta=${id_peserta || ""}&test_type=penentuan kelas`);
    } catch (error: any) {
      Alert.alert("Error", "Terjadi kesalahan saat membuka tes.");
    } finally {
      setLoading(false);
    }
  };

  // Fungsi untuk mendapatkan kartu menu
  const getCards = () => {
    return [
      {
        id: 1,
        title: "Jadwal Penentuan Test",
        description: "Lihat jadwal tes penempatan kelas",
        icon: <MaterialIcons name="event-available" size={40} color="#fff" />,
        onPress: () => router.push("/lihatJadwalPenentuan"),
        gradient: ["#7B1F1F", "#8B5E3C"],
        disabled: loading,
      },
      {
        id: 2,
        title: "Mulai Test Penentuan",
        description: "Tentukan level kelas Anda sekarang",
        icon: <AntDesign name="checksquareo" size={40} color="#fff" />,
        onPress: handleNavigateToPlacementTest,
        disabled: !placementTest || loading,
        gradient: placementTest
          ? ["#7B1F1F", "#8B5E3C"]
          : ["#7B1F1F", "#8B5E3C"],
      },
    ];
  };

  // DEBUG: log tahapPenentuanTerakhir setiap render
  console.log('DEBUG tahapPenentuanTerakhir:', tahapPenentuanTerakhir);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor="#4a6da7" barStyle="light-content" />
      <LinearGradient colors={["#7B1F1F", "#8B5E3C"]} style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Test Penentuan Kelas</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <MaterialIcons name="logout" size={24} color="#fff" />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.welcomeSection}>
          <Text style={styles.welcomeText}>Halo, {nama_lengkap}!</Text>
          <Text style={styles.subTitle}>
            Ikuti tes penentuan kelas untuk mengetahui level English yang sesuai
            dengan kemampuan Anda.
          </Text>
          <View style={styles.infoBadge}>
            <MaterialIcons name="info" size={16} color="#4a6da7" />
            <Text style={styles.infoText}>
              Pastikan Anda sudah siap sebelum memulai tes
            </Text>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color="#4a6da7"
            style={{ marginTop: 50 }}
          />
        ) : (
          <View style={styles.cardsContainer}>
            {/* Card Jadwal */}
            <TouchableOpacity
              style={styles.cardWrapper}
              onPress={() => router.push("/lihatJadwalPenentuan")}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={["#7B1F1F", "#8B5E3C"]}
                style={styles.card}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <View style={styles.cardContent}>
                  <View style={styles.cardIconContainer}>
                    <MaterialIcons name="event-available" size={40} color="#fff" />
                  </View>
                  <View style={styles.cardTextContainer}>
                    <Text style={styles.cardTitle}>Jadwal Penentuan Test</Text>
                    <Text style={styles.cardDescription}>Lihat jadwal tes penempatan kelas</Text>
                  </View>
                  <View style={styles.arrowContainer}>
                    <Ionicons name="chevron-forward" size={24} color="#fff" />
                  </View>
                </View>
              </LinearGradient>
            </TouchableOpacity>
            {/* Card CBT Bertahap */}
            {CBT_CARDS.map((card) => {
              // Card enable jika sudah pernah dikerjakan (bisa review ulang) atau tahap berikutnya
              const isEnabled = tahapPenentuanTerakhir + 1 === card.level || tahapPenentuanTerakhir >= card.level;
              return (
                <TouchableOpacity
                  key={card.level}
                  style={styles.cardWrapper}
                  disabled={!isEnabled || loading}
                  onPress={() => router.push(`/cbt/${card.id_cbt}?durasi_menit=${card.durasi}`)}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={["#7B1F1F", "#8B5E3C"]}
                    style={styles.card}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <View style={[styles.cardContent, (!isEnabled || loading) && { opacity: 0.5 }] }>
                      <View style={styles.cardIconContainer}>
                        <AntDesign name="checksquareo" size={40} color="#fff" />
                      </View>
                      <View style={styles.cardTextContainer}>
                        <Text style={styles.cardTitle}>{card.title} (id_cbt: {card.id_cbt})</Text>
                        <Text style={styles.cardDescription}>Tentukan level kelas Anda sekarang (Tahap {card.level})</Text>
                        <Text style={{fontSize:10, color:'#fff'}}>DEBUG: tahapPenentuanTerakhir={tahapPenentuanTerakhir}</Text>
                      </View>
                      <View style={styles.arrowContainer}>
                        {!isEnabled || loading ? (
                          <FontAwesome name="lock" size={24} color="#fff" />
                        ) : (
                          <Ionicons name="chevron-forward" size={24} color="#fff" />
                        )}
                      </View>
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Informasi Tambahan */}
        <View style={styles.infoSection}>
          <Text style={styles.infoSectionTitle}>Informasi Penting</Text>
          <View style={styles.infoItem}>
            <MaterialIcons name="schedule" size={20} color="#4a6da7" />
            <Text style={styles.infoItemText}>
              Tes berlangsung selama {placementTest?.durasi_menit || 0} menit
            </Text>
          </View>
          <View style={styles.infoItem}>
            <MaterialIcons name="assignment" size={20} color="#4a6da7" />
            <Text style={styles.infoItemText}>
              Pastikan koneksi internet stabil selama tes
            </Text>
          </View>
          <View style={styles.infoItem}>
            <MaterialIcons name="warning" size={20} color="#f39c12" />
            <Text style={styles.infoItemText}>
              Tes hanya bisa diambil sekali, jawab dengan hati-hati
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 15,
    paddingTop: 20,
    paddingBottom: 20,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  backButton: {
    padding: 5,
    marginRight: 10,
  },
  headerTitle: { fontSize: 20, fontWeight: "bold", color: "#fff" },
  logoutButton: {
    padding: 5,
  },
  content: { padding: 16, paddingBottom: 40 },
  welcomeSection: { marginBottom: 25 },
  welcomeText: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 5,
  },
  subTitle: {
    fontSize: 16,
    color: "#666",
    marginBottom: 15,
    lineHeight: 22,
  },
  infoBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#e3f2fd",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: "flex-start",
  },
  infoText: {
    color: "#4a6da7",
    fontSize: 14,
    fontWeight: "500",
    marginLeft: 6,
  },
  cardsContainer: { marginBottom: 25 },
  cardWrapper: {
    marginBottom: 16,
    borderRadius: 16,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  card: { borderRadius: 16, overflow: "hidden" },
  cardContent: { padding: 18, flexDirection: "row", alignItems: "center" },
  cardIconContainer: {
    width: 60,
    height: 60,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: 15,
    marginRight: 16,
  },
  cardTextContainer: { flex: 1 },
  cardTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 2,
  },
  cardDescription: { fontSize: 13, color: "rgba(255, 255, 255, 0.8)" },
  arrowContainer: { padding: 5 },
  infoSection: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  infoSectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 12,
  },
  infoItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  infoItemText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 10,
    flex: 1,
  },
});

export default DashboardPenentuan;
