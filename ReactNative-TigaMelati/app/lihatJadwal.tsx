import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  Dimensions,
  Alert, // Import Alert for better error handling feedback
} from "react-native";
import { useRouter } from "expo-router";
import { supabase } from "../constants/supabase";
import { Colors } from "../constants/Colors";

const { width } = Dimensions.get("window");

// Define a type for your schedule item to improve type safety
interface ScheduleItem {
  id_jadwal: number;
  waktu_kursus: string;
  keterangan: string;
  nama_hari: string;
  tb_guru: {
    nama_pengajar: string;
  } | null; // tb_guru might be null if not joined or data is missing
  tb_kelas: {
    nama_kelas: string;
  } | null; // tb_kelas might be null
  // Add other properties if they exist in your tb_jadwal table
}

const LihatJadwalPreElementary = () => {
  // Initialize jadwal with the ScheduleItem type
  const [jadwal, setJadwal] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  // Type the error state to allow for Error objects or strings
  const [error, setError] = useState<Error | string | null>(null);
  const router = useRouter();

  const fetchJadwal = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data, error: jadwalError } = await supabase
        .from("tb_jadwal")
        .select("*, tb_guru(nama_pengajar), tb_kelas(nama_kelas)")
        .eq("type_jadwal", "KBM")
        .eq("id_kelas", 1) // Pre-Elementary
        .order("waktu_kursus", { ascending: true });

      if (jadwalError) {
        throw new Error(jadwalError.message);
      }
      // Ensure the data is cast to the correct type
      setJadwal((data as ScheduleItem[]) || []);
    } catch (err: unknown) {
      // Explicitly type `err` as `unknown` and then safely narrow it
      let errorMessage = "Terjadi kesalahan yang tidak diketahui.";
      if (err instanceof Error) {
        errorMessage = err.message;
      } else if (typeof err === "string") {
        errorMessage = err;
      }
      console.error("Gagal mengambil jadwal:", errorMessage);
      setError(errorMessage);
      Alert.alert("Error", `Gagal memuat data jadwal: ${errorMessage}`);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchJadwal();
  }, [fetchJadwal]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchJadwal();
  };

  // Add types for parameters
  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return {
      time: date.toLocaleString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      date: date.toLocaleString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      fullDate: date.toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
      }),
    };
  };

  // Add type for parameter
  const isSchedulePassed = (dateString: string) => {
    const scheduleDate = new Date(dateString);
    const now = new Date();
    return scheduleDate < now;
  };

  // Add type for parameter and return type
  const separateSchedules = (schedules: ScheduleItem[]) => {
    const upcoming: ScheduleItem[] = [];
    const passed: ScheduleItem[] = [];

    schedules.forEach((schedule) => {
      if (isSchedulePassed(schedule.waktu_kursus)) {
        passed.push(schedule);
      } else {
        upcoming.push(schedule);
      }
    });

    return { upcoming, passed };
  };

  const { upcoming, passed } = separateSchedules(jadwal);

  if (loading && !refreshing) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backBtn}
          >
            <Text style={styles.backIcon}>↩</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#7c3aed" />
          <Text style={styles.loadingText}>Memuat jadwal...</Text>
        </View>
      </View>
    );
  }

  // Add type for item parameter
  const renderScheduleCard = (item: ScheduleItem, isPassed = false) => {
    const { time, date, fullDate } = formatDateTime(item.waktu_kursus);

    return (
      <View
        key={item.id_jadwal}
        style={[styles.scheduleCard, isPassed && styles.passedCard]}
      >
        <View style={styles.cardLeft}>
          <View style={[styles.timeIcon, isPassed && styles.passedTimeIcon]}>
            <Text style={styles.clockIcon}>⏰</Text>
          </View>
        </View>

        <View style={styles.cardContent}>
          <View style={styles.cardHeader}>
            <Text style={[styles.scheduleTitle, isPassed && styles.passedText]}>
              {item.keterangan}
            </Text>
            <View style={[styles.statusBadge, isPassed && styles.passedBadge]}>
              <Text
                style={[styles.statusText, isPassed && styles.passedStatusText]}
              >
                {isPassed ? "Selesai" : "Aktif"}
              </Text>
            </View>
          </View>

          <View style={styles.scheduleDetails}>
            <View style={styles.detailRow}>
              <Text style={styles.detailIcon}>📅</Text>
              <Text style={[styles.detailText, isPassed && styles.passedText]}>
                {item.nama_hari}, {fullDate}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailIcon}>🕐</Text>
              <Text style={[styles.detailText, isPassed && styles.passedText]}>
                {time}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailIcon}>‍🏫</Text>
              <Text style={[styles.detailText, isPassed && styles.passedText]}>
                {item.tb_guru?.nama_pengajar || "Belum ditentukan"}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.cardRight}>
          <View
            style={[
              styles.progressIndicator,
              isPassed && styles.passedIndicator,
            ]}
          >
            <Text style={styles.checkIcon}>{isPassed ? "✓" : "📝"}</Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header without 'background' property in StyleSheet */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backIcon}>↩</Text>
        </TouchableOpacity>

        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Jadwal Kelas</Text>
          <Text style={styles.headerSubtitle}>Lihat jadwal pembelajaran</Text>
          <Text style={styles.headerClass}>Kelas Pre Elementary</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#7c3aed"]}
            tintColor="#7c3aed"
          />
        }
      >
        {error ? (
          <View style={styles.errorContainer}>
            <View style={styles.errorIcon}>
              <Text style={styles.errorIconText}>⚠️</Text>
            </View>
            <Text style={styles.errorTitle}>Gagal Memuat Data</Text>
            <Text style={styles.errorText}>
              {typeof error === "string" ? error : error.message}
            </Text>
            <TouchableOpacity style={styles.retryBtn} onPress={fetchJadwal}>
              <Text style={styles.retryText}>Coba Lagi</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.contentContainer}>
            {/* Upcoming Schedules */}
            {upcoming.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Jadwal Mendatang</Text>
                  <View style={styles.countBadge}>
                    <Text style={styles.countText}>{upcoming.length}</Text>
                  </View>
                </View>
                {upcoming.map((item) => renderScheduleCard(item, false))}
              </View>
            )}

            {/* Passed Schedules */}
            {passed.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Jadwal Selesai</Text>
                  <View style={[styles.countBadge, styles.passedCountBadge]}>
                    <Text style={[styles.countText, styles.passedCountText]}>
                      {passed.length}
                    </Text>
                  </View>
                </View>
                {passed.map((item) => renderScheduleCard(item, true))}
              </View>
            )}

            {/* Empty State */}
            {upcoming.length === 0 && passed.length === 0 && (
              <View style={styles.emptyContainer}>
                <View style={styles.emptyIcon}>
                  <Text style={styles.emptyIconText}>📅</Text>
                </View>
                <Text style={styles.emptyTitle}>Tidak Ada Jadwal</Text>
                <Text style={styles.emptyText}>
                  Belum ada jadwal KBM yang tersedia untuk kelas Pre Elementary
                </Text>
              </View>
            )}
          </View>
        )}

        <View style={styles.bottomSpace} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light['background'],
  },
  header: {
    backgroundColor: "#7B1F1F", // Maroon utama
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 30,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(139,94,60,0.15)", // brown transparan
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  backIcon: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
  },
  headerContent: {
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 16,
    color: "rgba(255,255,255,0.8)",
    marginBottom: 10,
  },
  headerClass: {
    fontSize: 14,
    color: "#F5E9DA",
    fontStyle: "italic",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 100,
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: "#8B5E3C",
    fontWeight: "500",
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
    marginTop: -10,
  },
  section: {
    marginBottom: 30,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#7B1F1F",
  },
  countBadge: {
    backgroundColor: "#8B5E3C",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    minWidth: 30,
    alignItems: "center",
  },
  passedCountBadge: {
    backgroundColor: "#BCA18D",
  },
  countText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
  },
  passedCountText: {
    color: "#fff",
  },
  scheduleCard: {
    backgroundColor: "#F5E9DA",
    borderRadius: 12,
    padding: 16,
    margin: 8,
    borderWidth: 1,
    borderColor: "#8B5E3C",
  },
  passedCard: {
    backgroundColor: "#F9F6F2",
    borderLeftColor: "#BCA18D",
    opacity: 0.7,
  },
  cardLeft: {
    marginRight: 15,
  },
  timeIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#BCA18D",
    justifyContent: "center",
    alignItems: "center",
  },
  passedTimeIcon: {
    backgroundColor: "#E5D3C0",
  },
  clockIcon: {
    fontSize: 20,
  },
  cardContent: {
    flex: 1,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  scheduleTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#7B1F1F",
    flex: 1,
    marginRight: 10,
  },
  passedText: {
    color: "#BCA18D",
  },
  statusBadge: {
    backgroundColor: "#8B5E3C",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  passedBadge: {
    backgroundColor: "#BCA18D",
  },
  statusText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "600",
  },
  passedStatusText: {
    color: "#fff",
  },
  scheduleDetails: {
    gap: 6,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  detailIcon: {
    fontSize: 14,
    marginRight: 8,
    width: 20,
  },
  detailText: {
    fontSize: 13,
    color: "#8B5E3C",
    flex: 1,
  },
  cardRight: {
    marginLeft: 15,
  },
  progressIndicator: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#8B5E3C",
    justifyContent: "center",
    alignItems: "center",
  },
  passedIndicator: {
    backgroundColor: "#BCA18D",
  },
  checkIcon: {
    fontSize: 16,
    color: "#fff",
  },
  errorContainer: {
    backgroundColor: "#fff",
    margin: 20,
    padding: 30,
    borderRadius: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  errorIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#fee2e2",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },
  errorIconText: {
    fontSize: 24,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1f2937",
    marginBottom: 10,
  },
  errorText: {
    color: "#ef4444",
    fontSize: 14,
    textAlign: "center",
    marginBottom: 20,
    lineHeight: 20,
  },
  retryBtn: {
    backgroundColor: "#8B5E3C",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 15,
  },
  retryText: {
    color: "#fff",
    fontWeight: "600",
  },
  emptyContainer: {
    backgroundColor: "#fff",
    margin: 20,
    padding: 40,
    borderRadius: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#E5D3C0",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  emptyIconText: {
    fontSize: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#7B1F1F",
    marginBottom: 10,
  },
  emptyText: {
    fontSize: 14,
    color: "#8B5E3C",
    textAlign: "center",
    lineHeight: 20,
  },
  bottomSpace: {
    height: 30,
  },
  button: {
    backgroundColor: "#8B5E3C",
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
  },
  buttonText: {
    color: "#F5E9DA",
    fontWeight: "bold",
    fontSize: 16,
  },
  secondaryButton: {
    backgroundColor: "#BCA18D",
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
  },
  secondaryButtonText: {
    color: "#8B5E3C",
    fontWeight: "bold",
    fontSize: 16,
  },
});

export default LihatJadwalPreElementary;
