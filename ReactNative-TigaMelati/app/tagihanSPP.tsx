import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { supabase } from "../constants/supabase";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";

const { width } = Dimensions.get("window");

type SPPItem = {
  id_spp: string;
  bulan_pembayaran: string;
  jumlah_tagihan: number;
  status_bayar: string;
  id_peserta: string;

  // Relasi dengan tb_peserta
  tb_peserta: {
    nama_lengkap: string;
  };
};

const BayarSPP = () => {
  const router = useRouter();
  const [dataSPP, setDataSPP] = useState<SPPItem[]>([]);
  const [idPeserta, setIdPeserta] = useState<number | null>(null);
  const [totalTagihanBelumBayar, setTotalTagihanBelumBayar] =
    useState<number>(0);
  const [totalTagihanLunas, setTotalTagihanLunas] = useState<number>(0);
  const [jumlahLunas, setJumlahLunas] = useState<number>(0);
  const [jumlahBelumBayar, setJumlahBelumBayar] = useState<number>(0);
  const [hideCompleted, setHideCompleted] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  useEffect(() => {
    const getIdPesertaFromStorage = async () => {
      try {
        const userDataString = await AsyncStorage.getItem("userData");
        if (userDataString) {
          const userData = JSON.parse(userDataString);
          console.log("ID Peserta dari AsyncStorage:", userData.idPeserta);
          setIdPeserta(userData.idPeserta);
        }
      } catch (error) {
        console.error("Gagal mengambil idPeserta:", error);
      }
    };

    getIdPesertaFromStorage();
  }, []);

  useEffect(() => {
    if (idPeserta) {
      fetchSPP(idPeserta);
    }
  }, [idPeserta]);

  useEffect(() => {
    // Hitung statistik yang lebih detail
    const tagihanLunas = dataSPP.filter(
      (item) => item.status_bayar?.toLowerCase() === "lunas"
    );
    const tagihanBelumBayar = dataSPP.filter(
      (item) => item.status_bayar?.toLowerCase() !== "lunas"
    );

    const totalLunas = tagihanLunas.reduce(
      (sum, item) => sum + item.jumlah_tagihan,
      0
    );
    const totalBelumBayar = tagihanBelumBayar.reduce(
      (sum, item) => sum + item.jumlah_tagihan,
      0
    );

    setTotalTagihanLunas(totalLunas);
    setTotalTagihanBelumBayar(totalBelumBayar);
    setJumlahLunas(tagihanLunas.length);
    setJumlahBelumBayar(tagihanBelumBayar.length);
  }, [dataSPP]);

  // Update fetchSPP function to include relation with tb_peserta
  const fetchSPP = async (pesertaId: number) => {
    const { data, error } = await supabase
      .from("tb_spp")
      .select(
        `
        *,
        tb_peserta (
          nama_lengkap
        )
      `
      )
      .eq("id_peserta", pesertaId)
      .order("id_spp", { ascending: true });

    if (error) {
      console.error("Error fetch spp:", error.message);
    } else {
      console.log("Data SPP dengan relasi:", data); // Debug log
      setDataSPP(data as SPPItem[]);
    }
  };

  // Fungsi untuk handle pull-to-refresh
  const onRefresh = async () => {
    setRefreshing(true);

    try {
      if (idPeserta) {
        await fetchSPP(idPeserta);
        console.log("Data SPP berhasil direfresh");
      }
    } catch (error) {
      console.error("Error saat refresh data:", error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleBayar = (id_spp: number) => {
    console.log("Bayar SPP ID:", id_spp);
  };

  const getGradientColors = (status: string) => {
    if (status?.toLowerCase() === "lunas") {
      return ["#667eea", "#764ba2"]; // Purple gradient
    }
    return ["#f093fb", "#f5576c"]; // Pink gradient
  };

  const getIconName = (status: string) => {
    return status?.toLowerCase() === "lunas" ? "checkmark-circle" : "card";
  };

  // Filter data berdasarkan toggle hideCompleted
  const filteredDataSPP = hideCompleted
    ? dataSPP.filter((item) => item.status_bayar?.toLowerCase() !== "lunas")
    : dataSPP;

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={["#667eea", "#764ba2"]} // Android
          tintColor={"#667eea"} // iOS
          title="Memuat ulang..." // iOS
          titleColor={"#667eea"} // iOS
        />
      }
    >
      {/* Header Section */}
      <LinearGradient
        colors={["#667eea", "#764ba2"]}
        style={styles.headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Text style={styles.greeting}>Selamat Malam</Text>
        <Text style={styles.header}>Tagihan SPP</Text>
        <Text style={styles.subHeader}>Kelola pembayaran bulanan Anda</Text>
      </LinearGradient>

      {/* Statistics Cards */}
      <View style={styles.statsContainer}>
        <View style={styles.statsRow}>
          <LinearGradient
            colors={["#ff9a9e", "#fecfef"]}
            style={[styles.statCard, styles.statCardLeft]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.statIconContainer}>
              <Ionicons name="alert-circle" size={24} color="white" />
            </View>
            <Text style={styles.statNumber}>
              Rp {totalTagihanBelumBayar.toLocaleString("id-ID")}
            </Text>
            <Text style={styles.statLabel}>
              Belum Dibayar ({jumlahBelumBayar} tagihan)
            </Text>
          </LinearGradient>

          <LinearGradient
            colors={["#a8edea", "#fed6e3"]}
            style={[styles.statCard, styles.statCardRight]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.statIconContainer}>
              <Ionicons name="checkmark-circle" size={24} color="white" />
            </View>
            <Text style={styles.statNumber}>
              Rp {totalTagihanLunas.toLocaleString("id-ID")}
            </Text>
            <Text style={styles.statLabel}>
              Sudah Lunas ({jumlahLunas} tagihan)
            </Text>
          </LinearGradient>
        </View>

        {/* Summary Card */}
        <LinearGradient
          colors={["#667eea", "#764ba2"]}
          style={styles.summaryCard}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.summaryContent}>
            <View style={styles.summaryLeft}>
              <Ionicons name="calculator" size={24} color="white" />
              <View style={styles.summaryInfo}>
                <Text style={styles.summaryTitle}>Total Keseluruhan</Text>
                <Text style={styles.summarySubtitle}>
                  {dataSPP.length} tagihan • {jumlahLunas} lunas
                </Text>
              </View>
            </View>
            <Text style={styles.summaryAmount}>
              Rp{" "}
              {(totalTagihanBelumBayar + totalTagihanLunas).toLocaleString(
                "id-ID"
              )}
            </Text>
          </View>

          {/* Progress Bar */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBackground}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width:
                      dataSPP.length > 0
                        ? `${(jumlahLunas / dataSPP.length) * 100}%`
                        : "0%",
                  },
                ]}
              />
            </View>
            <Text style={styles.progressText}>
              {dataSPP.length > 0
                ? `${Math.round((jumlahLunas / dataSPP.length) * 100)}% selesai`
                : "0% selesai"}
            </Text>
          </View>
        </LinearGradient>
      </View>

      {/* SPP List */}
      <View style={styles.listContainer}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Riwayat Pembayaran</Text>

          {/* Filter Toggle */}
          <TouchableOpacity
            style={[styles.filterBtn, hideCompleted && styles.filterBtnActive]}
            onPress={() => setHideCompleted(!hideCompleted)}
          >
            <Ionicons
              name={hideCompleted ? "eye-off" : "eye"}
              size={16}
              color={hideCompleted ? "white" : "#667eea"}
            />
            <Text
              style={[
                styles.filterText,
                hideCompleted && styles.filterTextActive,
              ]}
            >
              {hideCompleted ? "Tampilkan Semua" : "Sembunyikan Lunas"}
            </Text>
          </TouchableOpacity>
        </View>

        {filteredDataSPP.map((item, index) => (
          <TouchableOpacity
            key={item.id_spp}
            activeOpacity={0.8}
            onPress={() =>
              item.status_bayar?.toLowerCase() !== "lunas" &&
              handleBayar(item.id_spp)
            }
          >
            <LinearGradient
              colors={getGradientColors(item.status_bayar)}
              style={[styles.card, { marginTop: index === 0 ? 0 : 12 }]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.cardContent}>
                <View style={styles.cardLeft}>
                  <View style={styles.iconContainer}>
                    <Ionicons
                      name={getIconName(item.status_bayar)}
                      size={28}
                      color="white"
                    />
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={styles.bulan}>{item.bulan_pembayaran}</Text>
                    <Text style={styles.jumlah}>
                      Rp {item.jumlah_tagihan.toLocaleString("id-ID")}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardRight}>
                  {item.status_bayar?.toLowerCase() === "lunas" ? (
                    <View style={styles.statusContainer}>
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color="white"
                      />
                      <Text style={styles.statusLunas}>Lunas</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.bayarBtn}
                      onPress={() =>
                        router.push({
                          pathname: "/bayarSPP",
                          params: {
                            id_spp: item.id_spp.toString(),
                            nama:
                              item.tb_peserta?.nama_lengkap ||
                              "Nama Tidak Diketahui",
                            bulan: item.bulan_pembayaran,
                            jumlah: item.jumlah_tagihan.toString(),
                          },
                        })
                      }
                    >
                      <Ionicons name="card" size={16} color="#f5576c" />
                      <Text style={styles.bayarText}>Bayar</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {/* Progress indicator */}
              {item.status_bayar?.toLowerCase() === "lunas" && (
                <View style={styles.progressIndicator}>
                  <View style={styles.progressLine} />
                </View>
              )}
            </LinearGradient>
          </TouchableOpacity>
        ))}

        {/* Empty State */}
        {filteredDataSPP.length === 0 && (
          <LinearGradient
            colors={["#e0e7ff", "#f0f4ff"]}
            style={styles.emptyStateCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.emptyIconContainer}>
              <Ionicons
                name="document-text-outline"
                size={48}
                color="#a5b4fc"
              />
            </View>
            <Text style={styles.emptyTitle}>
              {hideCompleted
                ? "Semua tagihan sudah lunas!"
                : "Belum ada tagihan"}
            </Text>
            <Text style={styles.emptySubtitle}>
              {hideCompleted
                ? "Tidak ada tagihan yang perlu dibayar saat ini"
                : "Tagihan SPP akan muncul di sini"}
            </Text>
          </LinearGradient>
        )}
      </View>

      {/* Bottom Spacing */}
      <View style={styles.bottomSpacing} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  headerGradient: {
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 40,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  greeting: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
    marginBottom: 4,
  },
  header: {
    fontSize: 28,
    fontWeight: "bold",
    color: "white",
    marginBottom: 8,
  },
  subHeader: {
    fontSize: 16,
    color: "rgba(255,255,255,0.9)",
  },
  statsContainer: {
    paddingHorizontal: 24,
    marginTop: -20,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  statCard: {
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  statCardLeft: {
    width: (width - 60) / 2,
    marginRight: 6,
  },
  statCardRight: {
    width: (width - 60) / 2,
    marginLeft: 6,
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  statNumber: {
    fontSize: 16,
    fontWeight: "bold",
    color: "white",
    marginBottom: 4,
    textAlign: "center",
  },
  statLabel: {
    fontSize: 11,
    color: "rgba(255,255,255,0.9)",
    textAlign: "center",
    lineHeight: 14,
  },
  summaryCard: {
    borderRadius: 20,
    padding: 20,
    marginTop: 12,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  summaryContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  summaryLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  summaryInfo: {
    marginLeft: 12,
    flex: 1,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "white",
    marginBottom: 2,
  },
  summarySubtitle: {
    fontSize: 12,
    color: "rgba(255,255,255,0.8)",
  },
  summaryAmount: {
    fontSize: 18,
    fontWeight: "bold",
    color: "white",
  },
  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  progressBackground: {
    flex: 1,
    height: 6,
    backgroundColor: "rgba(255,255,255,0.3)",
    borderRadius: 3,
    marginRight: 12,
  },
  progressFill: {
    height: "100%",
    backgroundColor: "white",
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: "rgba(255,255,255,0.9)",
    fontWeight: "600",
  },
  listContainer: {
    paddingHorizontal: 24,
    marginTop: 32,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#2d3748",
  },
  filterBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  filterBtnActive: {
    backgroundColor: "#667eea",
    borderColor: "#667eea",
  },
  filterText: {
    fontSize: 12,
    color: "#667eea",
    fontWeight: "600",
    marginLeft: 4,
  },
  filterTextActive: {
    color: "white",
  },
  card: {
    borderRadius: 20,
    padding: 20,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  cardContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  iconContainer: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  cardInfo: {
    flex: 1,
  },
  bulan: {
    fontSize: 18,
    color: "white",
    fontWeight: "bold",
    marginBottom: 4,
  },
  jumlah: {
    fontSize: 14,
    color: "rgba(255,255,255,0.9)",
  },
  cardRight: {
    alignItems: "flex-end",
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusLunas: {
    color: "white",
    fontWeight: "bold",
    marginLeft: 6,
  },
  bayarBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  bayarText: {
    color: "#f5576c",
    fontWeight: "bold",
    marginLeft: 6,
  },
  progressIndicator: {
    marginTop: 16,
    height: 4,
    backgroundColor: "rgba(255,255,255,0.3)",
    borderRadius: 2,
  },
  progressLine: {
    height: "100%",
    backgroundColor: "white",
    borderRadius: 2,
    width: "100%",
  },
  emptyStateCard: {
    borderRadius: 20,
    padding: 32,
    alignItems: "center",
    marginTop: 20,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(165, 180, 252, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#4c51bf",
    textAlign: "center",
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#6b7280",
    textAlign: "center",
    lineHeight: 20,
  },
  bottomSpacing: {
    height: 32,
  },
});

export default BayarSPP;
