"use client";

import { useState, useEffect, useCallback } from "react";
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
import { Colors } from "../constants/Colors";

const { width } = Dimensions.get("window");

const DashboardElementary = () => {
  const [loading, setLoading] = useState(true);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(50));

  // State for user data
  const [nama_lengkap, setnama_lengkap] = useState("Peserta");
  const [id_peserta, setId_peserta] = useState<number | null>(null);
  const [id_kelas, setId_kelas] = useState<number | null>(null);

  // ✅ State for UTS/UAS access control
  const [utsScore, setUtsScore] = useState<number | null>(null);
  const [uasScore, setUasScore] = useState<number | null>(null);
  const [canAccessUAS, setCanAccessUAS] = useState(false);
  const [canAccessKelulusan, setCanAccessKelulusan] = useState(false);

  // State for refresh control
  const [refreshing, setRefreshing] = useState(false);

  // Animations for entrance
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

  // ✅ FIXED: Enhanced function to check UTS/UAS scores with corrected query handling
  const checkUTSUASAccess = useCallback(
    async (pesertaId: number, kelasId: number) => {
      try {
        console.log("🔍 Starting UTS/UAS access check for:", {
          pesertaId,
          kelasId,
        });

        // ✅ CRITICAL FIX: Get UTS CBT for current class with better error handling
        const { data: utsCbt, error: utsCbtError } = await supabase
          .from("tb_cbt")
          .select("id_cbt, nama_cbt")
          .eq("id_kelas", kelasId)
          .eq("jenis_cbt", "uts")
          .maybeSingle(); // ✅ Use maybeSingle instead of single

        console.log("📋 UTS CBT Query Result:", { utsCbt, error: utsCbtError });

        // ✅ CRITICAL FIX: Get UAS CBT for current class with better error handling
        const { data: uasCbt, error: uasCbtError } = await supabase
          .from("tb_cbt")
          .select("id_cbt, nama_cbt")
          .eq("id_kelas", kelasId)
          .eq("jenis_cbt", "uas")
          .maybeSingle(); // ✅ Use maybeSingle instead of single

        console.log("📋 UAS CBT Query Result:", { uasCbt, error: uasCbtError });

        let utsNilai: number | null = null;
        let uasNilai: number | null = null;

        // ✅ CRITICAL FIX: Check UTS score with corrected response handling
        if (utsCbt && !utsCbtError) {
          const { data: utsNilaiData, error: utsNilaiError } = await supabase
            .from("tb_nilai_cbt")
            .select("nilai_akhir, start_time, end_time")
            .eq("id_peserta", pesertaId)
            .eq("id_cbt", utsCbt.id_cbt)
            .not("end_time", "is", null) // ✅ Only get completed tests
            .order("start_time", { ascending: false })
            .limit(1)
            .maybeSingle(); // ✅ FIXED: Use maybeSingle for single result

          console.log("📊 UTS Score Query Result:", {
            utsNilaiData,
            error: utsNilaiError,
          });

          // ✅ FIXED: Handle single object response properly
          if (!utsNilaiError && utsNilaiData) {
            utsNilai = utsNilaiData.nilai_akhir;
            console.log("✅ UTS Score found:", utsNilai);
          } else {
            console.log("❌ No UTS score found");
          }
        } else {
          console.log("⚠️ No UTS CBT found for this class");
        }

        // ✅ CRITICAL FIX: Check UAS score with corrected response handling
        if (uasCbt && !uasCbtError) {
          const { data: uasNilaiData, error: uasNilaiError } = await supabase
            .from("tb_nilai_cbt")
            .select("nilai_akhir, start_time, end_time")
            .eq("id_peserta", pesertaId)
            .eq("id_cbt", uasCbt.id_cbt)
            .not("end_time", "is", null) // ✅ Only get completed tests
            .order("start_time", { ascending: false })
            .limit(1)
            .maybeSingle(); // ✅ FIXED: Use maybeSingle for single result

          console.log("📊 UAS Score Query Result:", {
            uasNilaiData,
            error: uasNilaiError,
          });

          // ✅ FIXED: Handle single object response properly
          if (!uasNilaiError && uasNilaiData) {
            uasNilai = uasNilaiData.nilai_akhir;
            console.log("✅ UAS Score found:", uasNilai);
          } else {
            console.log("❌ No UAS score found");
          }
        } else {
          console.log("⚠️ No UAS CBT found for this class");
        }

        // ✅ Update state with found scores
        setUtsScore(utsNilai);
        setUasScore(uasNilai);

        // ✅ FIXED: Access control logic with proper threshold
        const canUAS = utsNilai !== null && utsNilai >= 70; // ✅ Changed from 60 to 70
        setCanAccessUAS(canUAS);

        const isHighestClass = kelasId === 4;
        const canKelulusan =
          isHighestClass && utsNilai !== null && utsNilai >= 70;
        setCanAccessKelulusan(canKelulusan);

        console.log("🎯 FINAL ACCESS CONTROL RESULT:", {
          utsScore: utsNilai,
          uasScore: uasNilai,
          canAccessUAS: canUAS,
          canAccessKelulusan: canKelulusan,
          isHighestClass,
          kelasId,
        });

        // ✅ REMOVED: Debug alert that was confusing users
        // Only show debug in console now
      } catch (error: any) {
        console.error("❌ Error checking UTS/UAS access:", error.message);
        Alert.alert("Error", `Gagal cek akses: ${error.message}`);
      }
    },
    []
  );

  const fetchUserStatus = useCallback(async () => {
    setLoading(true);
    setRefreshing(false);
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        console.error("Error or no user session:", userError?.message);
        router.replace("/loginScreen");
        return;
      }

      const { data: userData, error: userDbError } = await supabase
        .from("tb_user")
        .select("id_user, email")
        .eq("auth_user_id", user.id)
        .single();

      if (userDbError || !userData) {
        throw new Error(
          `Gagal memuat data user: ${
            userDbError?.message || "User tidak ditemukan"
          }`
        );
      }

      console.log("✅ User data loaded:", userData);

      const { data: pesertaData, error: pesertaError } = await supabase
        .from("tb_peserta")
        .select("id_peserta, nama_lengkap, id_kelas")
        .eq("id_user", userData.id_user)
        .limit(1)
        .single();

      if (pesertaError) {
        if (pesertaError.code === "PGRST116") {
          console.warn("Peserta tidak ditemukan untuk user ini");
          setnama_lengkap("Peserta");
          setId_peserta(null);
          setId_kelas(null);
        } else {
          throw new Error(`Gagal memuat data peserta: ${pesertaError.message}`);
        }
      } else {
        setnama_lengkap(pesertaData.nama_lengkap || "Peserta");
        setId_peserta(pesertaData.id_peserta);
        setId_kelas(pesertaData.id_kelas);

        console.log("✅ Peserta data loaded:", {
          nama: pesertaData.nama_lengkap,
          id_peserta: pesertaData.id_peserta,
          id_kelas: pesertaData.id_kelas,
        });

        if (pesertaData.id_peserta && pesertaData.id_kelas) {
          await checkUTSUASAccess(pesertaData.id_peserta, pesertaData.id_kelas);
        }
      }
    } catch (error: any) {
      console.error("❌ Error in fetchUserStatus:", error.message);
      Alert.alert("Error", `Gagal memuat data pengguna: ${error.message}`);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [checkUTSUASAccess]);

  useEffect(() => {
    fetchUserStatus();
  }, [fetchUserStatus]);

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

  const handleNavigateToTest = async (
    testType: "uts" | "uas" | "kelulusan"
  ) => {
    console.log(`🎯 Attempting to access ${testType.toUpperCase()}`);
    console.log("Current access state:", { canAccessUAS, utsScore, uasScore });

    if (!id_peserta) {
      Alert.alert(
        "Error",
        "Informasi peserta tidak ditemukan. Mohon coba login kembali."
      );
      return;
    }

    if (testType === "uas") {
      console.log("🔒 Checking UAS access...");

      if (!canAccessUAS) {
        if (utsScore === null) {
          console.log("❌ UAS blocked: No UTS score");
          Alert.alert(
            "🔒 UAS Terkunci",
            "Anda harus menyelesaikan UTS terlebih dahulu sebelum bisa mengambil UAS.\n\n📝 Silakan kerjakan UTS dulu!",
            [{ text: "OK" }]
          );
        } else if (utsScore < 70) {
          console.log("❌ UAS blocked: UTS score too low");
          Alert.alert(
            "🔒 UAS Terkunci",
            `Nilai UTS Anda: ${utsScore}\nMinimal untuk UAS: 70\n\n📚 Silakan ulangi UTS untuk mencapai nilai minimal!`,
            [{ text: "OK" }]
          );
        } else {
          console.log("❌ UAS blocked: Unknown reason");
          Alert.alert(
            "🔒 UAS Terkunci",
            "UAS belum bisa diakses. Pastikan UTS sudah selesai dengan nilai ≥ 70.",
            [{ text: "OK" }]
          );
        }
        return;
      }

      console.log("✅ UAS access granted!");
    }

    if (testType === "kelulusan" && !canAccessKelulusan) {
      if (utsScore === null) {
        Alert.alert(
          "🔒 CBT Kelulusan Terkunci",
          "Anda harus menyelesaikan UTS terlebih dahulu sebelum bisa mengambil CBT Kelulusan.",
          [{ text: "OK" }]
        );
      } else if (utsScore < 70) {
        Alert.alert(
          "🔒 CBT Kelulusan Terkunci",
          `Nilai UTS Anda: ${utsScore}\nMinimal untuk CBT Kelulusan: 70\n\nSilakan ulangi UTS!`,
          [{ text: "OK" }]
        );
      }
      return;
    }

    setLoading(true);
    try {
      const targetId_kelas = id_kelas;
      if (targetId_kelas === null) {
        throw new Error(
          "Anda belum memiliki kelas. Silakan hubungi administrator."
        );
      }

      const { data: cbtData, error: cbtError } = await supabase
        .from("tb_cbt")
        .select("id_cbt, durasi_menit")
        .eq("jenis_cbt", testType)
        .eq("id_kelas", targetId_kelas)
        .limit(1)
        .single();

      if (cbtError || !cbtData) {
        if (cbtError && cbtError.code === "PGRST116") {
          throw new Error(
            `Jadwal untuk ${testType.toUpperCase()} belum tersedia untuk kelas Anda.`
          );
        }
        throw new Error(
          `Terjadi kesalahan saat mencari tes ${testType.toUpperCase()}.`
        );
      }

      console.log(`✅ Navigating to ${testType.toUpperCase()} test:`, cbtData);

      router.push(`/cbt/${cbtData.id_cbt}?durasi_menit=${cbtData.durasi_menit}&id_peserta=${id_peserta}&test_type=${testType}`);
    } catch (error: any) {
      Alert.alert("Informasi", error.message);
    } finally {
      setLoading(false);
    }
  };

  const getElementaryCards = () => {
    const cards = [
      {
        id: 1,
        title: "Jadwal Kelas",
        description: "Lihat jadwal pembelajaran",
        subtitle: "Kelas Elementary",
        icon: <MaterialIcons name="schedule" size={28} color="#fff" />,
        onPress: () => router.push("/lihatJadwal2"),
        gradient: ["#7B1F1F", "#8B5E3C"],
        accentColor: "#5a67d8",
        disabled: false,
      },
      {
        id: 2,
        title: "UTS",
        description: "Ujian Tengah Semester",
        subtitle:
          utsScore !== null
            ? `Nilai terakhir: ${utsScore}`
            : "Belum dikerjakan",
        icon: (
          <MaterialCommunityIcons
            name="clipboard-text"
            size={28}
            color="#fff"
          />
        ),
        onPress: () => handleNavigateToTest("uts"),
        gradient: ["#7B1F1F", "#8B5E3C"],
        accentColor: "#e53e3e",
        disabled: loading,
      },
      {
        id: 3,
        title: "UAS",
        description: "Ujian Akhir Semester",
        subtitle: canAccessUAS
          ? uasScore !== null
            ? `Nilai terakhir: ${uasScore}`
            : "Siap dikerjakan"
          : "🔒 Selesaikan UTS dulu (min. 70)",
        icon: (
          <MaterialCommunityIcons
            name="clipboard-check"
            size={28}
            color="#fff"
          />
        ),
        onPress: () => handleNavigateToTest("uas"),
        gradient: canAccessUAS
          ? ["#7B1F1F", "#8B5E3C"]
          : ["#9ca3af", "#6b7280"],
        accentColor: canAccessUAS ? "#0bc5ea" : "#6b7280",
        disabled: loading || !canAccessUAS, 
      },
      //{
      //  id: 4,
      //  title: "SPP",
      //  description: "Pembayaran SPP",
      //  subtitle: "Sumbangan Pembinaan Pendidikan",
      //  icon: <MaterialIcons name="payment" size={28} color="#fff" />,
      //  onPress: () => router.push("/tagihanSPP"),
      //  gradient: ["#7B1F1F", "#8B5E3C"],
      //  accentColor: "#ed8936",
      //  disabled: loading,
      //},
    ];

    return cards;
  };

  const getCurrentTime = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Pagi";
    if (hour < 15) return "Siang";
    if (hour < 18) return "Sore";
    return "Malam";
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchUserStatus();
  }, [fetchUserStatus]);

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

        {/* Curved bottom design */}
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
            tintColor="#6366f1"
          />
        }
      >
        {/* Enhanced Welcome Section */}
        <Animated.View
          style={[
            styles.welcomeSection,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.welcomeCard}>
            <LinearGradient
              colors={["#ffffff", "#f8fafc"]}
              style={styles.welcomeGradient}
            >
              <View style={styles.welcomeContent}>
                <View style={styles.avatarContainer}>
                  <LinearGradient
                    colors={["#7B1F1F", "#8B5E3C"]}
                    style={styles.avatar}
                  >
                    <Text style={styles.avatarText}>
                      {nama_lengkap.charAt(0).toUpperCase()}
                    </Text>
                  </LinearGradient>
                </View>
                <View style={styles.welcomeTextContainer}>
                  <Text style={styles.welcomeText}>Halo, {nama_lengkap}!</Text>
                  <Text style={styles.subTitle}>
                    Selamat belajar di kelas Elementary
                  </Text>
                  <View style={styles.levelBadge}>
                    <MaterialIcons name="star" size={16} color="#fbbf24" />
                    <Text style={styles.levelText}>Elementary</Text>
                  </View>
                </View>
              </View>
            </LinearGradient>
          </View>
        </Animated.View>

        {/* ✅ Enhanced Progress Summary with Debug Info */}
        <Animated.View
          style={[
            styles.progressSection,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.progressCard}>
            <Text style={styles.progressTitle}>Progress Pembelajaran</Text>
            <View style={styles.progressStats}>
              <View style={styles.progressItem}>
                <Text style={styles.progressLabel}>UTS</Text>
                <Text
                  style={[
                    styles.progressValue,
                    {
                      color: utsScore && utsScore >= 70 ? "#10b981" : "#ef4444",
                    },
                  ]}
                >
                  {utsScore !== null ? utsScore : "Belum"}
                </Text>
              </View>
              <View style={styles.progressItem}>
                <Text style={styles.progressLabel}>UAS</Text>
                <Text
                  style={[
                    styles.progressValue,
                    { color: canAccessUAS ? "#10b981" : "#6b7280" },
                  ]}
                >
                  {canAccessUAS
                    ? uasScore !== null
                      ? uasScore
                      : "Siap"
                    : "🔒 Terkunci"}
                </Text>
              </View>
            </View>
          </View>
        </Animated.View>

        {loading && !refreshing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#6366f1" />
            <Text style={styles.loadingText}>Memuat dashboard...</Text>
          </View>
        ) : (
          <Animated.View
            style={[
              styles.cardsContainer,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            {getElementaryCards().map((card, index) => (
              <Animated.View
                key={card.id}
                style={[
                  styles.cardWrapper,
                  {
                    transform: [
                      {
                        translateY: fadeAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [50 * (index + 1), 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <TouchableOpacity
                  disabled={card.disabled}
                  onPress={card.onPress}
                  activeOpacity={0.9}
                  style={styles.cardTouchable}
                >
                  <LinearGradient
                    colors={card.gradient as [string, string]}
                    style={styles.card}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <View
                      style={[
                        styles.cardContent,
                        card.disabled && { opacity: 0.6 },
                      ]}
                    >
                      <View style={styles.cardHeader}>
                        <View style={styles.cardIconContainer}>
                          {card.icon}
                        </View>
                        <View style={styles.cardStatus}>
                          {card.disabled ? (
                            <FontAwesome
                              name="lock"
                              size={16}
                              color="rgba(255,255,255,0.8)"
                            />
                          ) : (
                            <MaterialIcons
                              name="check-circle"
                              size={16}
                              color="rgba(255,255,255,0.8)"
                            />
                          )}
                        </View>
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

                    {/* Floating elements for visual interest */}
                    <View style={styles.floatingElement1} />
                    <View style={styles.floatingElement2} />
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>
            ))}
          </Animated.View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light['background'],
  },
  header: {
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 20,
    position: "relative",
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    zIndex: 2,
  },
  headerLeft: {
    flex: 1,
  },
  headerGreeting: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: 0.5,
  },
  logoutButton: {
    marginLeft: 16,
  },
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
    backgroundColor: "#f8fafc",
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
  },
  content: {
    padding: 20,
    paddingTop: 10,
    paddingBottom: 40,
  },
  welcomeSection: {
    marginBottom: 20,
  },
  welcomeCard: {
    borderRadius: 20,
    overflow: "hidden",
    elevation: 8,
    shadowColor: "#6366f1",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
  },
  welcomeGradient: {
    padding: 24,
  },
  welcomeContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarContainer: {
    marginRight: 16,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
    shadowColor: "#6366f1",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
  },
  welcomeTextContainer: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 4,
  },
  subTitle: {
    fontSize: 15,
    color: "#64748b",
    marginBottom: 12,
    lineHeight: 20,
  },
  levelBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fef3c7",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: "flex-start",
  },
  levelText: {
    color: "#92400e",
    fontSize: 13,
    fontWeight: "600",
    marginLeft: 4,
  },
  // ✅ Progress Section Styles
  progressSection: {
    marginBottom: 20,
  },
  progressCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 20,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  progressTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 16,
    textAlign: "center",
  },
  progressStats: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  progressItem: {
    alignItems: "center",
  },
  progressLabel: {
    fontSize: 14,
    color: "#64748b",
    marginBottom: 8,
    fontWeight: "500",
  },
  progressValue: {
    fontSize: 20,
    fontWeight: "bold",
  },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#64748b",
  },
  cardsContainer: {
    marginBottom: 20,
  },
  cardWrapper: {
    marginBottom: 20,
  },
  cardTouchable: {
    borderRadius: 20,
    overflow: "hidden",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    margin: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  cardContent: {
    padding: 20,
    position: "relative",
    zIndex: 1,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  cardIconContainer: {
    width: 50,
    height: 50,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: 15,
  },
  cardStatus: {
    padding: 4,
  },
  cardBody: {
    marginBottom: 16,
  },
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
  button: {
    backgroundColor: '#4c669f',
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
  },
  buttonText: {
    color: '#fff',
    fontWeight: "bold",
    fontSize: 16,
  },
  secondaryButton: {
    backgroundColor: '#f7b731',
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
  },
  secondaryButtonText: {
    color: '#4c669f',
    fontWeight: "bold",
    fontSize: 16,
  },
});

export default DashboardElementary;
