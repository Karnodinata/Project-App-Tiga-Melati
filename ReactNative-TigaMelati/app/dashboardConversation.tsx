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
  Dimensions,
  Animated,
  RefreshControl,
} from "react-native";
import {
  MaterialIcons,
  FontAwesome,
  Ionicons,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { supabase } from "../constants/supabase";

const { width } = Dimensions.get("window");

// Tipe data untuk rekap nilai agar lebih aman
type RekapNilai = {
  nilai_akhir: number;
  tb_cbt: {
    nama_cbt: string;
  } | null;
};

const DashboardConversation = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(50));

  // State untuk data user
  const [nama_lengkap, setNamaLengkap] = useState("Peserta");
  const [id_peserta, setIdPeserta] = useState<number | null>(null);
  const [id_kelas, setIdKelas] = useState<number | null>(null);
  const [intUserId, setIntUserId] = useState<number | null>(null);

  // State untuk skor dan status akses ujian
  const [utsScore, setUtsScore] = useState<number | null>(null);
  const [uasScore, setUasScore] = useState<number | null>(null);
  const [kelulusanScore, setKelulusanScore] = useState<number | null>(null);
  const [canAccessUAS, setCanAccessUAS] = useState(false);
  const [canAccessKelulusan, setCanAccessKelulusan] = useState(false);
  const [isLulus, setIsLulus] = useState(false);

  // State untuk menangani error profil & rekap nilai
  const [profileError, setProfileError] = useState<string | null>(null);
  const [rekapNilai, setRekapNilai] = useState<RekapNilai[]>([]);

  // Animasi masuk
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const checkExamStatus = useCallback(
    async (pesertaId: number, kelasId: number) => {
      console.log("🔍 Memulai pengecekan status ujian untuk:", {
        pesertaId,
        kelasId,
      });
      try {
        const { data: cbtData, error: cbtError } = await supabase
          .from("tb_cbt")
          .select("id_cbt, jenis_cbt")
          .eq("id_kelas", kelasId)
          .in("jenis_cbt", ["uts", "uas", "kelulusan"]);

        if (cbtError) throw cbtError;

        const cbtIds = {
          uts: cbtData.find((c) => c.jenis_cbt === "uts")?.id_cbt || null,
          uas: cbtData.find((c) => c.jenis_cbt === "uas")?.id_cbt || null,
          kelulusan:
            cbtData.find((c) => c.jenis_cbt === "kelulusan")?.id_cbt || null,
        };

        const relevantCbtIds = Object.values(cbtIds).filter(
          (id) => id !== null
        );
        if (relevantCbtIds.length === 0) return;

        const { data: nilaiData, error: nilaiError } = await supabase
          .from("tb_nilai_cbt")
          .select("id_cbt, nilai_akhir, start_time") // Ambil start_time untuk sort
          .eq("id_peserta", pesertaId)
          .in("id_cbt", relevantCbtIds)
          .not("end_time", "is", null);

        if (nilaiError) throw nilaiError;

        const getLatestScore = (cbtId: number | null) => {
          if (!cbtId || !nilaiData) return null;
          const scoreEntries = nilaiData.filter((n) => n.id_cbt === cbtId);
          if (scoreEntries.length === 0) return null;
          scoreEntries.sort(
            (a, b) =>
              new Date(b.start_time).getTime() -
              new Date(a.start_time).getTime()
          );
          return scoreEntries[0]?.nilai_akhir || null;
        };

        const uts_score = getLatestScore(cbtIds.uts);
        const uas_score = getLatestScore(cbtIds.uas);
        const kelulusan_score = getLatestScore(cbtIds.kelulusan);

        setUtsScore(uts_score);
        setUasScore(uas_score);
        setKelulusanScore(kelulusan_score);

        const can_access_uas = uts_score !== null && uts_score >= 70;
        const can_access_kelulusan = uas_score !== null && uas_score >= 70;
        setCanAccessUAS(can_access_uas);
        setCanAccessKelulusan(can_access_kelulusan);
        const is_lulus_final = kelulusan_score !== null && kelulusan_score >= 70;
        setIsLulus(is_lulus_final);

        // --- LOGIKA BARU: JIKA LULUS, AMBIL SEMUA NILAI ---
        if (is_lulus_final) {
          console.log("✅ User lulus! Mengambil seluruh rekap nilai...");
          const { data: historiNilai, error: historiError } = await supabase
            .from("tb_nilai_cbt")
            .select(
              `
                nilai_akhir,
                tb_cbt ( nama_cbt )
            `
            )
            .eq("id_peserta", pesertaId)
            .not("id_cbt", "eq", 1) // Kecuali tes penentuan kelas
            .order("id_cbt", { ascending: true });

          if (historiError) {
            console.error(
              "❌ Gagal mengambil histori nilai:",
              historiError.message
            );
            setProfileError("Gagal mengambil rekap nilai kelulusan.");
          } else {
            console.log("✅ Histori nilai berhasil dimuat:", historiNilai);
            // Map agar tb_cbt selalu object, bukan array
            const mappedHistori = (historiNilai as any[]).map((item) => ({
              nilai_akhir: item.nilai_akhir,
              tb_cbt: item.tb_cbt && !Array.isArray(item.tb_cbt)
                ? item.tb_cbt
                : Array.isArray(item.tb_cbt) && item.tb_cbt.length > 0
                ? item.tb_cbt[0]
                : null,
            }));
            setRekapNilai(mappedHistori as RekapNilai[]);
          }
        }
      } catch (error: any) {
        console.error("❌ Error saat cek status ujian:", error.message);
        Alert.alert("Error", `Gagal memuat status ujian: ${error.message}`);
      }
    },
    []
  );

  const fetchUserStatus = useCallback(async () => {
    setLoading(true);
    setRefreshing(false);
    setProfileError(null);
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user) {
        router.replace("/loginScreen");
        return;
      }

      const { data: userData, error: userDbError } = await supabase
        .from("tb_user")
        .select("id_user")
        .eq("auth_user_id", user.id)
        .single();

      if (userDbError || !userData)
        throw new Error("Gagal memuat data user dari database.");

      setIntUserId(userData.id_user);

      const { data: pesertaData, error: pesertaError } = await supabase
        .from("tb_peserta")
        .select("id_peserta, nama_lengkap, id_kelas")
        .eq("id_user", userData.id_user)
        .limit(1)
        .single();

      if (pesertaError) {
        if (pesertaError.code === "PGRST116") {
          setProfileError(
            "Anda belum terdaftar sebagai peserta. Hubungi administrator."
          );
        } else {
          throw new Error(`Gagal memuat data peserta: ${pesertaError.message}`);
        }
      } else {
        setNamaLengkap(pesertaData.nama_lengkap || "Peserta");
        setIdPeserta(pesertaData.id_peserta);
        setIdKelas(pesertaData.id_kelas);

        if (pesertaData.id_peserta && pesertaData.id_kelas) {
          await checkExamStatus(pesertaData.id_peserta, pesertaData.id_kelas);
        } else {
          setProfileError("Data peserta tidak lengkap. Hubungi administrator.");
        }
      }
    } catch (error: any) {
      console.error("❌ Gagal di fetchUserStatus:", error.message);
      setProfileError(error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [checkExamStatus]);

  useEffect(() => {
    fetchUserStatus();
  }, [fetchUserStatus]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchUserStatus();
  }, [fetchUserStatus]);

  const handleNavigateToTest = async (
    testType: "uts" | "uas" | "kelulusan"
  ) => {
    if (!id_peserta || !id_kelas || !intUserId) {
      Alert.alert("Error", "Data peserta tidak lengkap. Coba refresh halaman.");
      return;
    }

    if (testType === "uas" && !canAccessUAS) {
      const message =
        utsScore === null
          ? "Anda harus menyelesaikan UTS terlebih dahulu."
          : `Nilai UTS Anda (${utsScore}) belum mencukupi. Minimal nilai adalah 70 untuk membuka UAS.`;
      Alert.alert("🔒 UAS Terkunci", message);
      return;
    }

    if (testType === "kelulusan") {
      // Jika sudah lulus, tombol ini tidak akan ditampilkan lagi, tapi sebagai pengaman
      if (isLulus) {
        Alert.alert(
          "Selamat!",
          "Anda sudah dinyatakan lulus. Tidak ada tes lagi yang perlu diambil."
        );
        return;
      }
      if (!canAccessKelulusan) {
        const message =
          uasScore === null
            ? "Anda harus menyelesaikan UAS terlebih dahulu."
            : `Nilai UAS Anda (${uasScore}) belum mencukupi. Minimal nilai adalah 70 untuk tes kelulusan.`;
        Alert.alert("🔒 Tes Kelulusan Terkunci", message);
        return;
      }
    }

    setLoading(true);
    try {
      const { data: cbtData, error: cbtError } = await supabase
        .from("tb_cbt")
        .select("id_cbt, durasi_menit")
        .eq("jenis_cbt", testType)
        .eq("id_kelas", id_kelas)
        .limit(1)
        .single();
      if (cbtError || !cbtData)
        throw new Error(
          `Jadwal untuk ${testType.toUpperCase()} belum tersedia.`
        );
      router.push(
        `/cbt/${cbtData.id_cbt}?durasi_menit=${cbtData.durasi_menit}&id_peserta=${id_peserta}&test_type=${testType}`
      );
    } catch (error: any) {
      Alert.alert("Informasi", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = useCallback(async () => {
    setLoading(true);
    const { error } = await supabase.auth.signOut();
    if (error) Alert.alert("Logout Error", error.message);
    else router.replace("/loginScreen");
    setLoading(false);
  }, []);

  const getConversationCards = () => {
    const allCards = [
      {
        id: 1,
        title: "Jadwal Kelas",
        description: "Lihat jadwal pembelajaran",
        subtitle: "Kelas Conversation",
        icon: <MaterialIcons name="schedule" size={28} color="#fff" />,
        onPress: () => router.push("/lihatJadwal4"),
        gradient: ["#7B1F1F", "#8B5E3C"],
        disabled: loading,
      },
      {
        id: 2,
        title: "UTS",
        description: "Ujian Tengah Semester",
        subtitle:
          utsScore !== null
            ? utsScore >= 70
              ? `Nilai terakhir: ${utsScore} (Sudah Lulus)`
              : `Nilai terakhir: ${utsScore}`
            : "Belum dikerjakan",
        icon: (
          <MaterialCommunityIcons
            name="clipboard-text"
            size={28}
            color="#fff"
          />
        ),
        onPress: () => handleNavigateToTest("uts"),
        gradient:
          utsScore !== null && utsScore >= 70
            ? ["#BCA18D", "#F9F6F2"]
            : ["#7B1F1F", "#8B5E3C"],
        disabled: loading || (utsScore !== null && utsScore >= 70),
      },
      {
        id: 3,
        title: "UAS",
        description: "Ujian Akhir Semester",
        subtitle:
          uasScore !== null
            ? uasScore >= 70
              ? `Nilai terakhir: ${uasScore} (Sudah Lulus)`
              : `Nilai terakhir: ${uasScore}`
            : canAccessUAS
            ? "Siap dikerjakan"
            : `🔒 Butuh nilai UTS >= 70`,
        icon: (
          <MaterialCommunityIcons
            name="clipboard-check"
            size={28}
            color="#fff"
          />
        ),
        onPress: () => handleNavigateToTest("uas"),
        gradient:
          uasScore !== null && uasScore >= 70
            ? ["#BCA18D", "#F9F6F2"]
            : canAccessUAS
            ? ["#7B1F1F", "#8B5E3C"]
            : ["#BCA18D", "#F9F6F2"],
        disabled:
          loading || !canAccessUAS || (uasScore !== null && uasScore >= 70),
      },
      {
        id: 4,
        title: "Tes Kelulusan",
        description: "Ujian Sertifikasi Akhir",
        subtitle:
          kelulusanScore !== null
            ? kelulusanScore >= 70
              ? `Nilai: ${kelulusanScore} (Sudah Lulus)`
              : `Nilai: ${kelulusanScore}`
            : canAccessKelulusan
            ? "Siap dikerjakan"
            : `🔒 Butuh nilai UAS >= 70`,
        icon: (
          <MaterialCommunityIcons
            name="clipboard-check-multiple"
            size={28}
            color="#fff"
          />
        ),
        onPress: () => handleNavigateToTest("kelulusan"),
        gradient:
          kelulusanScore !== null && kelulusanScore >= 70
            ? ["#BCA18D", "#F9F6F2"]
            : canAccessKelulusan
            ? ["#7B1F1F", "#8B5E3C"]
            : ["#BCA18D", "#F9F6F2"],
        disabled:
          loading || !canAccessKelulusan || (kelulusanScore !== null && kelulusanScore >= 70),
      },
      //{
      //  id: 5,
      //  title: "SPP",
      //  description: "Pembayaran SPP",
      //  subtitle: "Sumbangan Pembinaan Pendidikan",
      //  icon: <MaterialIcons name="payment" size={28} color="#fff" />,
      //  onPress: () => router.push("/tagihanSPP"),
      //  gradient: ["#7B1F1F", "#8B5E3C"],
      //  disabled: loading,
      //},
    ];
    // Jika sudah lulus, sembunyikan kartu UTS, UAS, dan Kelulusan
    if (isLulus) {
      return allCards.filter((card) => card.id === 1 || card.id === 5);
    }
    return allCards;
  };

  const getCurrentTime = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Pagi";
    if (hour < 15) return "Siang";
    if (hour < 18) return "Sore";
    return "Malam";
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor="#6366f1" barStyle="light-content" />
      <LinearGradient
        colors={["#7B1F1F", "#8B5E3C"]}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerGreeting}>
              Selamat {getCurrentTime()}
            </Text>
            <Text style={styles.headerTitle}>Dashboard</Text>
          </View>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
            <View style={styles.logoutIconContainer}>
              <MaterialIcons name="logout" size={22} color="#6366f1" />
            </View>
          </TouchableOpacity>
        </View>
        <View style={styles.headerCurve} />
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#7B1F1F", "#8B5E3C"]}
          />
        }
      >
        <Animated.View
          style={[
            styles.welcomeSection,
            { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
          ]}
        >
          <View style={styles.welcomeCard}>
            <LinearGradient
              colors={["#ffffff", "#f8fafc"]}
              style={styles.welcomeGradient}
            >
              <View style={styles.welcomeContent}>
                <View style={styles.avatarContainer}>
                  <View
                    style={styles.avatar}
                  >
                    <Text style={styles.avatarText}>
                      {nama_lengkap.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  </View>
                <View style={styles.welcomeTextContainer}>
                  <Text style={styles.welcomeText}>Halo, {nama_lengkap}!</Text>
                  <Text style={styles.subTitle}>
                    Selamat belajar di kelas Conversation
                  </Text>
                  <View style={styles.levelBadge}>
                    <MaterialIcons name="star" size={16} color="#fbbf24" />
                    <Text style={styles.levelText}>Conversation</Text>
                  </View>
                </View>
              </View>
            </LinearGradient>
          </View>
        </Animated.View>

        {loading && !refreshing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#6366f1" />
            <Text style={styles.loadingText}>Memuat dashboard...</Text>
          </View>
        ) : profileError ? (
          <View style={styles.errorContainer}>
            <MaterialIcons name="error-outline" size={48} color="#ef4444" />
            <Text style={styles.errorTitle}>Gagal Memuat Data</Text>
            <Text style={styles.errorText}>{profileError}</Text>
            <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
              <Text style={styles.refreshButtonText}>Coba Lagi</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {isLulus ? (
              // --- TAMPILAN BARU JIKA LULUS ---
              <Animated.View
                style={[
                  styles.rekapSection,
                  { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
                ]}
              >
                <View style={styles.rekapCard}>
                  <View style={styles.rekapHeader}>
                    <MaterialCommunityIcons
                      name="school"
                      size={32}
                      color="#0d9488"
                    />
                    <Text style={styles.rekapTitle}>
                      Selamat! Anda Telah Lulus
                    </Text>
                  </View>
                  <Text style={styles.rekapSubtitle}>
                    Berikut adalah rekapitulasi nilai akhir Anda dari semua
                    kelas:
                  </Text>
                  <View style={styles.rekapList}>
                    {rekapNilai.length > 0 ? (
                      rekapNilai.map((item, index) => (
                        <View key={index} style={styles.rekapItem}>
                          <Text style={styles.rekapItemText}>
                            {item.tb_cbt?.nama_cbt || "Tes Tidak Dikenal"}
                          </Text>
                          <Text
                            style={[
                              styles.rekapItemScore,
                              {
                                color:
                                  item.nilai_akhir >= 70 ? "#10b981" : "#ef4444",
                              },
                            ]}
                          >
                            {Math.round(item.nilai_akhir)}
                          </Text>
                        </View>
                      ))
                    ) : (
                      <Text style={styles.rekapItemText}>
                        Tidak ada data histori nilai.
                      </Text>
                    )}
                  </View>
                </View>
              </Animated.View>
            ) : (
              // Tampilan progress normal jika belum lulus
              <Animated.View
                style={[
                  styles.progressSection,
                  { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
                ]}
              >
                <View style={styles.progressCard}>
                  <Text style={styles.progressTitle}>
                    Progress Pembelajaran
                  </Text>
                  <View style={styles.progressStats}>
                    <View style={styles.progressItem}>
                      <Text style={styles.progressLabel}>UTS</Text>
                      <Text
                        style={[
                          styles.progressValue,
                          {
                            color:
                              utsScore && utsScore >= 70 ? "#10b981" : "#ef4444",
                          },
                        ]}
                      >
                        {utsScore !== null ? utsScore : "---"}
                      </Text>
                    </View>
                    <View style={styles.progressItem}>
                      <Text style={styles.progressLabel}>UAS</Text>
                      <Text
                        style={[
                          styles.progressValue,
                          {
                            color:
                              uasScore && uasScore >= 70
                                ? "#10b981"
                                : canAccessUAS
                                ? "#f59e0b"
                                : "#6b7280",
                          },
                        ]}
                      >
                        {canAccessUAS
                          ? uasScore !== null
                            ? uasScore
                            : "Siap"
                          : "🔒"}
                      </Text>
                    </View>
                    <View style={styles.progressItem}>
                      <Text style={styles.progressLabel}>Kelulusan</Text>
                      <Text
                        style={[
                          styles.progressValue,
                          {
                            color: isLulus
                              ? "#10b981"
                              : canAccessKelulusan
                              ? "#f59e0b"
                              : "#6b7280",
                          },
                        ]}
                      >
                        {isLulus ? "LULUS" : canAccessKelulusan ? "Siap" : "🔒"}
                      </Text>
                    </View>
                  </View>
                </View>
              </Animated.View>
            )}

            {/* Render kartu menu (otomatis terfilter jika sudah lulus) */}
            <Animated.View
              style={[
                styles.cardsContainer,
                { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
              ]}
            >
              {getConversationCards().map((card) => (
                <TouchableOpacity
                  key={card.id}
                  disabled={card.disabled || !!profileError}
                  onPress={card.onPress}
                  activeOpacity={0.9}
                  style={styles.cardTouchable}
                >
                  <View
                    style={[
                      styles.card,
                      card.disabled
                        ? { backgroundColor: "#BCA18D" }
                        : { backgroundColor: "#7B1F1F" },
                    ]}
                  >
                    <View
                      style={[
                        styles.cardContent,
                        (card.disabled || !!profileError) && { opacity: 0.6 },
                      ]}
                    >
                      <View style={styles.cardHeader}>
                        <View style={styles.cardIconContainer}>
                          {card.icon}
                        </View>
                        {(card.disabled || !!profileError) && (
                          <FontAwesome
                            name="lock"
                            size={18}
                            color="rgba(255,255,255,0.8)"
                          />
                        )}
                      </View>
                      <View style={styles.cardBody}>
                        <Text style={styles.cardTitle}>{card.title}</Text>
                        <Text style={styles.cardDescription}>
                          {card.description}
                        </Text>
                        <Text style={styles.cardSubtitle}>{card.subtitle}</Text>
                      </View>
                      <View style={styles.cardFooter}>
                        <View style={styles.cardAccent} />
                        <Ionicons
                          name="chevron-forward"
                          size={20}
                          color="rgba(255,255,255,0.9)"
                        />
                      </View>
                    </View>
                    <View style={styles.floatingElement1} />
                    <View style={styles.floatingElement2} />
                  </View>
                </TouchableOpacity>
              ))}
            </Animated.View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

// --- TAMBAHAN STYLE UNTUK REKAP NILAI ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5E9DA" },
  header: {
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 20,
    position: "relative",
    backgroundColor: undefined, // diatur oleh LinearGradient
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    zIndex: 2,
  },
  headerLeft: { flex: 1 },
  headerGreeting: {
    fontSize: 14,
    color: "#F5E9DA",
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: 0.5,
  },
  logoutButton: { marginLeft: 16 },
  logoutIconContainer: {
    backgroundColor: "rgba(255,255,255,0.9)",
    padding: 12,
    borderRadius: 16,
  },
  headerCurve: {
    position: "absolute",
    bottom: -20,
    left: 0,
    right: 0,
    height: 40,
    backgroundColor: "#F5E9DA",
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
  },
  content: { padding: 20, paddingTop: 10, paddingBottom: 40 },
  welcomeSection: { marginBottom: 20 },
  welcomeCard: {
    borderRadius: 20,
    overflow: "hidden",
    elevation: 8,
    shadowColor: "#7B1F1F",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
  },
  welcomeGradient: { padding: 24 },
  welcomeContent: { flexDirection: "row", alignItems: "center" },
  avatarContainer: { marginRight: 16 },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
    shadowColor: "#7B1F1F",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    backgroundColor: "#7B1F1F",
  },
  avatarText: { fontSize: 24, fontWeight: "bold", color: "#fff" },
  welcomeTextContainer: { flex: 1 },
  welcomeText: {
    fontSize: 22,
    fontWeight: "700",
    color: "#7B1F1F",
    marginBottom: 4,
  },
  subTitle: {
    fontSize: 15,
    color: "#8B5E3C",
    marginBottom: 12,
    lineHeight: 20,
  },
  levelBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#BCA18D",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: "flex-start",
  },
  levelText: {
    color: "#FFF",
    fontSize: 13,
    fontWeight: "600",
    marginLeft: 4,
  },
  progressSection: { marginBottom: 20 },
  progressCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
    elevation: 4,
    shadowColor: "#7B1F1F",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  progressTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#7B1F1F",
    marginBottom: 16,
    textAlign: "center",
  },
  progressStats: { flexDirection: "row", justifyContent: "space-around" },
  progressItem: { alignItems: "center", flex: 1 },
  progressLabel: {
    fontSize: 14,
    color: "#8B5E3C",
    marginBottom: 8,
    fontWeight: "500",
  },
  progressValue: { fontSize: 20, fontWeight: "bold" },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  loadingText: { marginTop: 16, fontSize: 16, color: "#8B5E3C" },
  cardsContainer: {},
  cardTouchable: {
    borderRadius: 20,
    overflow: "hidden",
    elevation: 8,
    shadowColor: "#7B1F1F",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    marginBottom: 20,
  },
  card: { borderRadius: 20, overflow: "hidden", position: "relative" },
  cardContent: {
    padding: 20,
    position: "relative",
    zIndex: 1,
    minHeight: 180,
    justifyContent: "space-between",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  cardIconContainer: {
    width: 50,
    height: 50,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: 15,
  },
  cardBody: {},
  cardTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 6,
    letterSpacing: 0.3,
  },
  cardDescription: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.9)",
    marginBottom: 4,
    lineHeight: 20,
  },
  cardSubtitle: {
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.7)",
    fontStyle: "italic",
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 16,
  },
  cardAccent: {
    width: 30,
    height: 3,
    backgroundColor: "rgba(255, 255, 255, 0.6)",
    borderRadius: 2,
  },
  floatingElement1: {
    position: "absolute",
    top: -10,
    right: -10,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  floatingElement2: {
    position: "absolute",
    bottom: -20,
    left: -20,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  errorContainer: {
    backgroundColor: "#F5E9DA",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    marginHorizontal: 10,
    borderWidth: 1,
    borderColor: "#BCA18D",
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#7B1F1F",
    marginTop: 12,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 14,
    color: "#8B5E3C",
    textAlign: "center",
    lineHeight: 20,
  },
  refreshButton: {
    marginTop: 20,
    backgroundColor: "#8B5E3C",
    paddingVertical: 10,
    paddingHorizontal: 30,
    borderRadius: 20,
  },
  refreshButtonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  rekapSection: { marginBottom: 20 },
  rekapCard: {
    backgroundColor: "#F9F6F2",
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: "#BCA18D",
  },
  rekapHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  rekapTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#7B1F1F",
    marginLeft: 8,
  },
  rekapSubtitle: {
    fontSize: 14,
    color: "#8B5E3C",
    textAlign: "center",
    marginBottom: 16,
  },
  rekapList: { marginTop: 8 },
  rekapItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#BCA18D",
  },
  rekapItemText: { fontSize: 15, color: "#8B5E3C", flex: 1 },
  rekapItemScore: { fontSize: 16, fontWeight: "700" },
});

export default DashboardConversation;
