import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  Dimensions,
} from "react-native";
import { supabase } from "../constants/supabase";
import { MaterialIcons, Ionicons, FontAwesome5 } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
//import DashboardClassTest from "./dashboardClassTest";

const { width } = Dimensions.get("window");

interface JadwalItem {
  id_jadwal: number;
  nama_hari: string;
  keterangan: string;
  waktu_kursus: string;
  type_jadwal: string;
  tb_guru: {
    nama_pengajar: string;
  };
  kelas: string;
}

const LihatJadwalPenentuan: React.FC = () => {
  const [jadwal, setJadwal] = useState<JadwalItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Ganti fungsi fetchData Anda dengan ini

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from("tb_jadwal")
        .select("*, tb_guru(nama_pengajar)")
        .eq("type_jadwal", "Penentuan")
        .order("waktu_kursus", { ascending: true });

      if (error) {
        console.error("Error fetching data:", error);
        setError("Gagal memuat data jadwal. Silakan coba lagi.");
      } else {
        if (data) {
          const sekarang = new Date(); // Dapatkan waktu saat ini

          // Urutkan data berdasarkan apakah sudah terlewat atau belum
          data.sort((a, b) => {
            const aTerlewat = new Date(a.waktu_kursus) < sekarang;
            const bTerlewat = new Date(b.waktu_kursus) < sekarang;

            // Jika status terlewatnya berbeda
            if (aTerlewat && !bTerlewat) return 1;
            if (!aTerlewat && bTerlewat) return -1;
            return 0;
          });
        }
        setJadwal(data || []);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      setError("Terjadi kesalahan saat memuat data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const formatWaktu = (waktuIso: string): string => {
    try {
      if (!waktuIso) return "-";
      return new Date(waktuIso).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
    } catch (e) {
      return "-";
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getHariColor = (hari: string): string[] => {
    // Semua hari pakai gradasi maroon/brown
    return ["#8B5E3C", "#7B1F1F"];
  };

  const getHariIcon = (hari: string) => {
    const icons: Record<string, string> = {
      Senin: "briefcase",
      Selasa: "book",
      Rabu: "graduation-cap",
      Kamis: "chalkboard-teacher",
      Jumat: "user-friends",
      Sabtu: "calendar-check",
      Minggu: "coffee",
    };
    return (
      <FontAwesome5
        name={icons[hari] || "calendar-alt"}
        size={20}
        color="#fff"
      />
    );
  };

  if (loading && !refreshing) {
    return (
      <LinearGradient
        colors={["#8B5E3C", "#7B1F1F"]}
        style={styles.loadingContainer}
      >
        <View style={styles.loadingCard}>
          <ActivityIndicator size="large" color="#8B5E3C" />
          <Text style={styles.loadingText}>Memuat jadwal penentuan...</Text>
        </View>
      </LinearGradient>
    );
  }

  const hariIni = new Date();
  hariIni.setHours(0, 0, 0, 0);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor="#7B1F1F" barStyle="light-content" />

      {/* Enhanced Header */}
      <LinearGradient colors={["#8B5E3C", "#7B1F1F"]} style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Jadwal Penentuan</Text>
            <Text style={styles.headerSubtitle}>
              {jadwal.length} jadwal penentuan tersedia
            </Text>
          </View>
        </View>
      </LinearGradient>

      {error && (
        <View style={styles.errorContainer}>
          <LinearGradient
            colors={["#ff6b6b", "#ee5a52"]}
            style={styles.errorGradient}
          >
            <MaterialIcons name="error-outline" size={24} color="#fff" />
            <Text style={styles.errorText}>{error}</Text>
          </LinearGradient>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#8B5E3C"]}
            tintColor="#8B5E3C"
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {jadwal.length === 0 && !loading ? (
          <View style={styles.emptyContainer}>
            <LinearGradient
              colors={["#f8f9fa", "#e9ecef"]}
              style={styles.emptyCard}
            >
              <MaterialIcons name="event-busy" size={64} color="#adb5bd" />
              <Text style={styles.emptyTitle}>Tidak ada jadwal penentuan</Text>
              <Text style={styles.emptySubtitle}>
                Belum ada jadwal penentuan yang tersedia
              </Text>
            </LinearGradient>
          </View>
        ) : (
          <>
            {jadwal.map((item, index) => {
              const tanggalJadwal = new Date(item.waktu_kursus);
              const sudahTerlewat = tanggalJadwal < hariIni;
              const warnaKartu = sudahTerlewat
                ? ["#adb5bd", "#868e96"]
                : getHariColor(item.nama_hari);

              return (
                <TouchableOpacity
                  key={item.id_jadwal}
                  style={[
                    styles.cardWrapper,
                    sudahTerlewat && styles.cardTerlewat,
                    {
                      transform: [
                        {
                          translateX: index % 2 === 0 ? -5 : 5,
                        },
                      ],
                    },
                  ]}
                  disabled={sudahTerlewat}
                  activeOpacity={sudahTerlewat ? 1 : 0.9}
                >
                  <LinearGradient
                    colors={warnaKartu as [string, string]}
                    style={styles.card}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    {/* Status Badge */}
                    {sudahTerlewat && (
                      <View style={styles.statusBadge}>
                        <Text style={styles.statusText}>SELESAI</Text>
                      </View>
                    )}

                    {/* Card Header */}
                    <View style={styles.cardHeader}>
                      <View style={styles.dayContainer}>
                        <View style={styles.iconContainer}>
                          {getHariIcon(item.nama_hari)}
                        </View>
                        <View>
                          <Text style={styles.dayName}>{item.nama_hari}</Text>
                          <Text style={styles.dateText}>
                            {new Date(item.waktu_kursus).toLocaleDateString(
                              "id-ID",
                              {
                                day: "numeric",
                                month: "short",
                              }
                            )}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.timeContainer}>
                        <Ionicons name="time" size={16} color="#fff" />
                        <Text style={styles.timeText}>
                          {formatWaktu(item.waktu_kursus)}
                        </Text>
                      </View>
                    </View>

                    {/* Card Content */}
                    <View style={styles.cardContent}>
                      <View style={styles.courseInfo}>
                        <Text style={styles.courseTitle}>
                          {item.keterangan}
                        </Text>

                        <View style={styles.detailsContainer}>
                          <View style={styles.detailItem}>
                            <View style={styles.detailIconContainer}>
                              <FontAwesome5
                                name="user-tie"
                                size={14}
                                color="#fff"
                              />
                            </View>
                            <Text style={styles.detailText}>
                              {item.tb_guru?.nama_pengajar || "Tidak tersedia"}
                            </Text>
                          </View>
                        </View>
                      </View>

                      {/* Decorative Elements */}
                      <View style={styles.decorativeContainer}>
                        <View style={styles.decorativeDot} />
                        <View style={styles.decorativeDot} />
                        <View style={styles.decorativeDot} />
                      </View>
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              );
            })}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5E9DA",
  },
  header: {
    paddingTop: 20,
    paddingBottom: 25,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTextContainer: {
    flex: 1,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#fff",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#fff",
    marginTop: 2,
  },
  backButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: "rgba(139,94,60,0.15)",
  },
  refreshButton: {
    padding: 4,
  },
  refreshButtonInner: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 8,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 30,
    alignItems: "center",
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: "#fff",
    fontWeight: "600",
  },
  errorContainer: {
    marginHorizontal: 20,
    marginTop: 10,
    borderRadius: 15,
    overflow: "hidden",
  },
  errorGradient: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#BCA18D",
  },
  errorText: {
    color: "#fff",
    marginLeft: 10,
    flex: 1,
    fontWeight: "500",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyCard: {
    borderRadius: 20,
    padding: 40,
    alignItems: "center",
    width: width - 80,
    backgroundColor: "#F9F6F2",
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
    marginTop: 20,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#fff",
    marginTop: 8,
    textAlign: "center",
  },
  cardWrapper: {
    marginBottom: 20,
    borderRadius: 20,
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  cardTerlewat: {
    opacity: 0.7,
  },
  card: {
    borderRadius: 20,
    overflow: "hidden",
    position: "relative",
    backgroundColor: "#F5E9DA",
  },
  statusBadge: {
    position: "absolute",
    top: 15,
    right: 15,
    backgroundColor: "#BCA18D",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    zIndex: 1,
  },
  statusText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "bold",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#BCA18D",
  },
  dayContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconContainer: {
    backgroundColor: "rgba(139,94,60,0.15)",
    borderRadius: 25,
    padding: 12,
    marginRight: 12,
  },
  dayName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff",
  },
  dateText: {
    fontSize: 12,
    color: "#fff",
    marginTop: 2,
  },
  timeContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#BCA18D",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  timeText: {
    fontSize: 14,
    color: "#fff",
    marginLeft: 6,
    fontWeight: "600",
  },
  cardContent: {
    padding: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  courseInfo: {
    flex: 1,
  },
  courseTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 12,
  },
  detailsContainer: {
    gap: 8,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  detailIconContainer: {
    backgroundColor: "#BCA18D",
    borderRadius: 12,
    padding: 6,
    marginRight: 8,
  },
  detailText: {
    fontSize: 13,
    color: "#fff",
    fontWeight: "500",
  },
  decorativeContainer: {
    flexDirection: "column",
    gap: 6,
  },
  decorativeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#BCA18D",
  },
});

export default LihatJadwalPenentuan;
