"use client";

import { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  Dimensions,
  StatusBar,
  SafeAreaView,
  Animated,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, router, useNavigation } from "expo-router";
import { supabase } from "../../constants/supabase";

const { width, height } = Dimensions.get("window");
const MAX_EXIT_ATTEMPTS = 3;

interface Question {
  id_soal: number;
  pertanyaan: string;
  question_type: "Pilihan Ganda" | "Esai";
  point: number;
  correct_answer: string;
  option_a?: string;
  option_b?: string;
  option_c?: string;
  option_d?: string;
}

interface Kelas {
  id_kelas: number;
  nama_kelas: string;
  min_score: number;
  max_score: number;
}

interface CBTInfo {
  id_cbt: number;
  jenis_cbt: "penentuan kelas" | "uts" | "uas" | "kelulusan";
  nama_cbt: string;
}

let kelasListCache: Kelas[] = [];

// Mapping level ke kelas dan id_cbt penentuan kelas
const LEVEL_TO_KELAS = {
  1: { nama: "Pre Elementary", id_kelas: 1 },
  2: { nama: "Elementary", id_kelas: 2 },
  3: { nama: "Intermediate", id_kelas: 3 },
  4: { nama: "Conversation", id_kelas: 4 },
};

// Mapping level ke id_cbt penentuan kelas (update sesuai data tb_cbt kamu)
const LEVEL_TO_CBT_ID = {
  1: 1, // id_cbt untuk Tes Penentuan Kelas Level 1
  2: 11, // id_cbt untuk Tes Penentuan Kelas Level 2
  3: 12, // id_cbt untuk Tes Penentuan Kelas Level 3
  4: 13, // id_cbt untuk Tes Penentuan Kelas Level 4 (atau 5 jika ada)
};

/**
 * ✅ ENHANCED: Function to get all classes and debug
 */
const loadKelasData = async (): Promise<Kelas[]> => {
  if (kelasListCache.length === 0) {
    const { data, error } = await supabase
      .from("tb_kelas")
      .select("id_kelas, nama_kelas, min_score, max_score")
      .order("id_kelas", { ascending: true });

    if (error) {
      console.error("❌ Error fetching kelas list:", error.message);
      throw new Error(`Gagal mengambil daftar kelas: ${error.message}`);
    }

    kelasListCache = data || [];
    console.log("📚 Loaded kelas data:", kelasListCache);
  }
  return kelasListCache;
};

/**
 * ✅ ENHANCED: Function to get next class with detailed logging
 */
const getNextKelas = async (currentKelasId: number): Promise<number | null> => {
  console.log(`🔍 Getting next kelas for current: ${currentKelasId}`);

  const kelasList = await loadKelasData();
  console.log("📋 Available classes:", kelasList);

  const currentKelas = kelasList.find((k) => k.id_kelas === currentKelasId);
  console.log("📍 Current kelas found:", currentKelas);

  if (!currentKelas) {
    console.log("❌ Current kelas not found!");
    return null;
  }

  // ✅ IMPROVED: Find next class by sorting and finding the next one
  const sortedKelas = kelasList.sort((a, b) => a.id_kelas - b.id_kelas);
  const currentIndex = sortedKelas.findIndex(k => k.id_kelas === currentKelasId);
  
  if (currentIndex === -1 || currentIndex === sortedKelas.length - 1) {
    console.log("❌ No next class available (already at highest)");
    return null;
  }
  
  const nextKelas = sortedKelas[currentIndex + 1];
  console.log("➡️ Next kelas found:", nextKelas);

  return nextKelas ? nextKelas.id_kelas : null;
};

/**
 * ✅ ENHANCED: Function to check if current class is highest
 */
const isHighestKelas = async (kelasId: number): Promise<boolean> => {
  console.log(`🔍 Checking if kelas ${kelasId} is highest`);

  const kelasList = await loadKelasData();
  const maxKelasId = Math.max(...kelasList.map((k) => k.id_kelas));

  console.log(`📊 Max kelas ID: ${maxKelasId}, Current: ${kelasId}`);

  const isHighest = kelasId === maxKelasId;
  console.log(`🏆 Is highest class: ${isHighest}`);

  return isHighest;
};

/**
 * Fungsi untuk mendapatkan ID Kelas yang direkomendasikan berdasarkan skor (HANYA untuk CBT Penentuan Kelas).
 */
const getKelasIdRecommendation = async (
  score: number
): Promise<number | null> => {
  const kelasList = await loadKelasData();

  for (const kelas of kelasList) {
    if (score >= kelas.min_score && score <= kelas.max_score) {
      return kelas.id_kelas;
    }
  }
  return null;
};

/**
 * ✅ FIXED: Function to reset UAS progress
 */
const resetUASProgress = async (
  pesertaId: number,
  kelasId: number
): Promise<void> => {
  try {
    // Get UAS CBT for current class
    const { data: uasCbt, error: uasCbtError } = await supabase
      .from("tb_cbt")
      .select("id_cbt")
      .eq("id_kelas", kelasId)
      .eq("jenis_cbt", "uas")
      .single();

    if (uasCbtError || !uasCbt) {
      console.log("No UAS CBT found for this class, skipping reset");
      return;
    }

    // Get all question IDs for this UAS CBT first
    const { data: soalIds, error: soalError } = await supabase
      .from("tb_soal")
      .select("id_soal")
      .eq("id_cbt", uasCbt.id_cbt);

    if (soalError) {
      console.error("Error fetching soal IDs:", soalError);
    }

    // Delete UAS answers using the fetched question IDs
    if (soalIds && soalIds.length > 0) {
      const soalIdArray = soalIds.map((soal) => soal.id_soal);

      const { error: deleteAnswersError } = await supabase
        .from("tb_jawaban")
        .delete()
        .eq("id_peserta", pesertaId)
        .in("id_soal", soalIdArray);

      if (deleteAnswersError) {
        console.error("Error deleting UAS answers:", deleteAnswersError);
      } else {
        console.log("✅ UAS answers reset successfully");
      }
    }

    // Delete all UAS scores for this peserta in this class
    const { error: deleteError } = await supabase
      .from("tb_nilai_cbt")
      .delete()
      .eq("id_peserta", pesertaId)
      .eq("id_cbt", uasCbt.id_cbt);

    if (deleteError) {
      console.error("Error deleting UAS scores:", deleteError);
    } else {
      console.log("✅ UAS progress reset successfully");
    }
  } catch (error: any) {
    console.error("❌ Error resetting UAS progress:", error.message);
  }
};

const shuffleArray = (array: Question[]): Question[] => {
  let currentIndex = array.length,
    randomIndex;
  const newArray = [...array];

  while (currentIndex !== 0) {
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    [newArray[currentIndex], newArray[randomIndex]] = [
      newArray[randomIndex],
      newArray[currentIndex],
    ];
  }
  return newArray;
};

/**
 * ✅ ENHANCED: Function to validate class mapping consistency
 */
const validateClassMapping = async (): Promise<boolean> => {
  try {
    const kelasList = await loadKelasData();
    
    // Check if LEVEL_TO_KELAS mapping matches database
    for (const [level, mapping] of Object.entries(LEVEL_TO_KELAS)) {
      const dbKelas = kelasList.find(k => k.id_kelas === mapping.id_kelas);
      if (!dbKelas) {
        console.error(`❌ Mapping error: Level ${level} maps to id_kelas ${mapping.id_kelas} but not found in database`);
        return false;
      }
      if (dbKelas.nama_kelas !== mapping.nama) {
        console.warn(`⚠️ Mapping warning: Level ${level} nama mismatch - Expected: ${mapping.nama}, DB: ${dbKelas.nama_kelas}`);
      }
    }
    
    console.log("✅ Class mapping validation passed");
    return true;
  } catch (error) {
    console.error("❌ Error validating class mapping:", error);
    return false;
  }
};

export default function TestScreen() {
  const { id_cbt, durasi_menit } = useLocalSearchParams<{
    id_cbt: string;
    durasi_menit: string;
  }>();
  const navigation = useNavigation();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [key: number]: string }>({});
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(
    Number.parseInt(durasi_menit || "0", 10) * 60
  );
  const [nilaiCbtId, setNilaiCbtId] = useState<number | null>(null);
  const [exitAttempts, setExitAttempts] = useState(0);
  const [pesertaId, setPesertaId] = useState<number | null>(null);
  const [cbtInfo, setCbtInfo] = useState<CBTInfo | null>(null);
  const [pesertaKelasId, setPesertaKelasId] = useState<number | null>(null);
  const [uasRetryCount, setUasRetryCount] = useState<number>(0);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<NodeJS.Timeout | null>(null);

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

  useEffect(() => {
    const progress =
      questions.length > 0 ? (currentQuestionIndex + 1) / questions.length : 0;
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [currentQuestionIndex, questions.length]);

  // Initialize test with dynamic Peserta ID
  useEffect(() => {
    const initializeTest = async () => {
      try {
        setLoading(true);

        // ✅ ADDED: Validate class mapping first
        const mappingValid = await validateClassMapping();
        if (!mappingValid) {
          console.warn("⚠️ Class mapping validation failed, but continuing...");
        }

        // 1. Get current authenticated user
        const {
          data: { user },
          error: userAuthError,
        } = await supabase.auth.getUser();

        if (userAuthError) {
          throw userAuthError;
        }
        if (!user) {
          throw new Error("Sesi tidak ditemukan. Silakan login kembali.");
        }

        // 2. Get id_user from tb_user using auth_user_id
        const { data: profileData, error: profileError } = await supabase
          .from("tb_user")
          .select("id_user")
          .eq("auth_user_id", user.id)
          .single();

        if (profileError || !profileData) {
          if (profileError?.code === "PGRST116") {
            throw new Error(
              "Profil pengguna tidak ditemukan di `tb_user`. Pastikan user ID terautentikasi memiliki entri di tabel `tb_user`."
            );
          }
          throw new Error(
            `Gagal mengambil profil pengguna dari tb_user: ${
              profileError?.message || "Tidak diketahui"
            }.`
          );
        }
        const idUser = profileData.id_user;

        // 3. Get id_peserta dan id_kelas from tb_peserta using id_user
        const { data: pesertaData, error: pesertaError } = await supabase
          .from("tb_peserta")
          .select("id_peserta, id_kelas, tahap_penentuan_terakhir")
          .eq("id_user", idUser)
          .single();

        if (pesertaError || !pesertaData) {
          if (pesertaError?.code === "PGRST116") {
            throw new Error(
              "Detail profil peserta (id_peserta) tidak ditemukan di `tb_peserta`. Pastikan `id_user` memiliki entri di tabel `tb_peserta`."
            );
          }
          throw new Error(
            `Gagal mengambil detail peserta dari tb_peserta: ${
              pesertaError?.message || "Tidak diketahui"
            }.`
          );
        }

        const currentPesertaId = pesertaData.id_peserta;
        const currentKelasId = pesertaData.id_kelas;
        const tahapPenentuanTerakhir = pesertaData.tahap_penentuan_terakhir || 0;
        setPesertaId(currentPesertaId);
        setPesertaKelasId(currentKelasId);

        console.log("👤 Peserta Info:", { currentPesertaId, currentKelasId });

        const cbtIdParsed = Number.parseInt(id_cbt || "0", 10);
        if (isNaN(cbtIdParsed) || cbtIdParsed === 0) {
          throw new Error("ID CBT tidak valid.");
        }

        // --- Auto-redirect jika peserta sudah punya progress ---
        // Cek jika ini CBT penentuan kelas dan peserta belum di level yang sesuai progress
        if (cbtIdParsed in Object.values(LEVEL_TO_CBT_ID)) {
          let nextLevel = tahapPenentuanTerakhir + 1;
          if (LEVEL_TO_CBT_ID[nextLevel as keyof typeof LEVEL_TO_CBT_ID] && cbtIdParsed !== LEVEL_TO_CBT_ID[nextLevel as keyof typeof LEVEL_TO_CBT_ID]) {
            // Redirect ke CBT level berikutnya
            Alert.alert(
              "Lanjutkan Progress",
              `Anda akan diarahkan ke tahap penentuan kelas yang sesuai dengan progress terakhir Anda (tahap ${nextLevel}).`,
              [
                {
                  text: "OK",
                  onPress: () => {
                    router.replace(`/cbt/${LEVEL_TO_CBT_ID[nextLevel as keyof typeof LEVEL_TO_CBT_ID]}`);
                  },
                },
              ]
            );
            setLoading(false); // ✅ FIXED: Set loading to false before return
            return;
          }
        }

        // 4. Get CBT info including jenis_cbt
        const { data: cbtData, error: cbtError } = await supabase
          .from("tb_cbt")
          .select("id_cbt, jenis_cbt, nama_cbt")
          .eq("id_cbt", cbtIdParsed)
          .single();

        if (cbtError || !cbtData) {
          throw new Error(
            `Gagal mengambil informasi CBT: ${
              cbtError?.message || "CBT tidak ditemukan"
            }`
          );
        }

        setCbtInfo(cbtData);

        // 5. Fetch questions for the given id_cbt
        const { data: questionsData, error: questionsError } = await supabase
          .from("tb_soal")
          .select("*")
          .eq("id_cbt", cbtIdParsed);

        if (questionsError) throw questionsError;

        const shuffledQuestions = shuffleArray(questionsData || []);
        setQuestions(shuffledQuestions);

        // 6. Check for existing tb_nilai_cbt entry for this test and participant
        const { data: existingNilai, error: checkError } = await supabase
          .from("tb_nilai_cbt")
          .select("id_nilai")
          .eq("id_cbt", cbtIdParsed)
          .eq("id_peserta", currentPesertaId)
          .single();

        if (checkError && checkError.code !== "PGRST116") {
          throw checkError;
        }

        if (existingNilai) {
          setNilaiCbtId(existingNilai.id_nilai);
          console.log("📊 Using existing nilaiCbtId:", existingNilai.id_nilai);
        } else {
          const { data: newNilai, error: insertError } = await supabase
            .from("tb_nilai_cbt")
            .insert({
              id_cbt: cbtIdParsed,
              id_peserta: currentPesertaId,
              start_time: new Date().toISOString(),
              nilai_akhir: 0,
            })
            .select("id_nilai")
            .single();

          if (insertError) throw insertError;
          setNilaiCbtId(newNilai.id_nilai);
          console.log("📊 Created new nilaiCbtId:", newNilai.id_nilai);
        }
      } catch (error: any) {
        console.error("Error initializing test:", error);
        Alert.alert("Gagal Memuat Tes", `Terjadi kesalahan: ${error.message}`, [
          { text: "Kembali", onPress: () => router.back() },
        ]);
      } finally {
        setLoading(false);
      }
    };

    initializeTest();
  }, [id_cbt]);

  useEffect(() => {
    if (!loading && timeLeft > 0 && !isSubmitted) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            proceedToSubmit(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (timeLeft === 0 && !isSubmitted) {
      if (timerRef.current) clearInterval(timerRef.current);
      proceedToSubmit(true);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [loading, timeLeft, isSubmitted]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("beforeRemove", (e) => {
      if (isSubmitted) return;

      e.preventDefault();
      const nextAttempt = exitAttempts + 1;

      if (nextAttempt > MAX_EXIT_ATTEMPTS) {
        Alert.alert(
          "Batas Percobaan Habis",
          "Anda telah mencoba keluar lebih dari 3 kali. Tes akan dikumpulkan secara otomatis.",
          [{ text: "OK", onPress: () => proceedToSubmit(true) }]
        );
      } else {
        Alert.alert(
          "⚠️ Peringatan Keluar Tes!",
          `Anda mencoba keluar dari tes.\nPercobaan ke-${nextAttempt} dari ${MAX_EXIT_ATTEMPTS}.\n\nJawaban Anda tidak akan tersimpan jika keluar. Anda yakin?`,
          [
            { text: "Tetap di Sini", style: "cancel" },
            {
              text: "Ya, Keluar",
              style: "destructive",
              onPress: () => {
                setExitAttempts(nextAttempt);
                navigation.dispatch(e.data.action);
              },
            },
          ]
        );
      }
    });

    return unsubscribe;
  }, [navigation, isSubmitted, exitAttempts]);

  const handleSelectAnswer = (id_soal: number, answer: string) => {
    setAnswers((prev) => ({ ...prev, [id_soal]: answer }));
  };

  const clearCurrentAnswer = () => {
    const currentQuestionId = currentQuestion.id_soal;
    setAnswers((prev) => {
      const newAnswers = { ...prev };
      delete newAnswers[currentQuestionId];
      return newAnswers;
    });
  };

  const jumpToQuestion = (index: number) => {
    if (index >= 0 && index < questions.length) {
      setCurrentQuestionIndex(index);
    }
  };

  const calculateNormalizedScore = (
    questions: Question[],
    answers: { [key: number]: string }
  ): number => {
    const totalMaxPoints = questions.reduce(
      (sum, question) => sum + question.point,
      0
    );

    let earnedPoints = 0;
    questions.forEach((question) => {
      const userAnswer = answers[question.id_soal];
      const isEssay = question.question_type === "Esai";

      if (!isEssay && userAnswer === question.correct_answer) {
        earnedPoints += question.point;
      }
    });

    if (totalMaxPoints === 0) return 0;
    const normalizedScore = (earnedPoints / totalMaxPoints) * 100;

    return Math.round(normalizedScore * 100) / 100;
  };

  const proceedToSubmit = async (isAutoSubmit: boolean) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    if (timerRef.current) clearInterval(timerRef.current);

    if (isSubmitted) {
      console.log("⚠️ Submit already completed, ignoring duplicate call");
      setIsSubmitting(false);
      return;
    }

    if (isAutoSubmit) {
      Alert.alert(
        "Waktu Habis!",
        "Jawaban Anda telah dikumpulkan secara otomatis."
      );
    }

    const normalizedScore = calculateNormalizedScore(questions, answers);

    // ✅ ADDED: Log current state for debugging
    console.log("🔍 Pre-submit state:", {
      pesertaId,
      nilaiCbtId,
      cbtInfo: cbtInfo?.jenis_cbt,
      score: normalizedScore,
      answersCount: Object.keys(answers).length
    });

    if (pesertaId === null) {
      Alert.alert(
        "Error",
        "ID Peserta tidak tersedia. Gagal mengumpulkan tes."
      );
      setIsSubmitting(false);
      return;
    }
    if (nilaiCbtId === null) {
      Alert.alert(
        "Error",
        "ID Nilai CBT tidak tersedia. Gagal mengumpulkan tes."
      );
      setIsSubmitting(false);
      return;
    }

    // ✅ ADDED: Validate nilaiCbtId is a valid number
    if (isNaN(nilaiCbtId) || nilaiCbtId <= 0) {
      Alert.alert(
        "Error",
        "ID Nilai CBT tidak valid. Gagal mengumpulkan tes."
      );
      setIsSubmitting(false);
      return;
    }

    if (!cbtInfo) {
      Alert.alert(
        "Error",
        "Informasi CBT tidak tersedia. Gagal mengumpulkan tes."
      );
      setIsSubmitting(false);
      return;
    }

    const answersToInsert = questions
      .filter((q) => answers[q.id_soal] !== undefined)
      .map((q) => ({
        id_soal: q.id_soal,
        id_peserta: pesertaId,
        id_nilai: nilaiCbtId,
        jawaban_essai: q.question_type === "Esai" ? answers[q.id_soal] : null,
        tipe_jawaban: q.question_type === "Esai" ? "esai" : "pilihan_ganda",
        pilihan_jawaban_pg:
          q.question_type === "Esai" ? null : answers[q.id_soal],
      }));

    try {
      // 1. Simpan jawaban ke tb_jawaban
      if (answersToInsert.length > 0) {
        const { error } = await supabase
          .from("tb_jawaban")
          .insert(answersToInsert);
        if (error) {
          throw new Error(`Gagal menyimpan jawaban: ${error.message}`);
        }
      }

      // 2. Update tb_nilai_cbt dengan skor dan waktu selesai
      const { error: updateNilaiError } = await supabase
        .from("tb_nilai_cbt")
        .update({
          nilai_akhir: normalizedScore,
          end_time: new Date().toISOString(),
        })
        .eq("id_nilai", nilaiCbtId);
      if (updateNilaiError) {
        throw new Error(
          `Gagal memperbarui nilai CBT: ${updateNilaiError.message}`
        );
      }

      // ✅ ADDED: Log nilaiCbtId untuk debugging
      console.log("📊 Nilai CBT ID saved:", nilaiCbtId, "Score:", normalizedScore);

      // 3. Logika berdasarkan tipe CBT
      const shouldRedirectToResults = await handleCBTLogic(cbtInfo.jenis_cbt, normalizedScore);

      // 4. Set submitted state untuk semua CBT
      setIsSubmitted(true);

      // 5. Arahkan ke halaman hasil (hanya jika bukan CBT Penentuan Kelas)
      if (shouldRedirectToResults !== false) {
        router.replace(`/cbt/hasil/${nilaiCbtId}`);
      }
    } catch (error: any) {
      console.error("Error submitting test:", error);
      Alert.alert(
        "Gagal Mengumpulkan Jawaban",
        `Terjadi kesalahan: ${error.message}`
      );
      setIsSubmitting(false);
    }
  };

  // ✅ ENHANCED: CBT Logic with detailed debugging for class promotion
  const handleCBTLogic = async (tipeCbt: string, score: number): Promise<boolean> => {
    const PASSING_SCORE = 70;

    console.log(`🎯 Starting CBT Logic for ${tipeCbt} with score: ${score}`);

    switch (tipeCbt) {
      case "penentuan kelas": {
        // --- Multi-level logic start ---
        // Dapatkan level saat ini dari id_cbt
        let currentLevel = null;
        for (const [level, cbtId] of Object.entries(LEVEL_TO_CBT_ID)) {
          if (Number(cbtId) === Number(cbtInfo?.id_cbt)) {
            currentLevel = Number(level);
            break;
          }
        }
        if (!currentLevel) {
          throw new Error("CBT ini tidak terdaftar dalam LEVEL_TO_CBT_ID");
        }

        // Update progress tahap_penentuan_terakhir
        await supabase
          .from("tb_peserta")
          .update({ tahap_penentuan_terakhir: currentLevel })
          .eq("id_peserta", pesertaId);

        if (score < PASSING_SCORE) {
          // Gagal naik, update kelas sesuai level ini
          const kelasInfo = LEVEL_TO_KELAS[currentLevel as keyof typeof LEVEL_TO_KELAS];
          if (!kelasInfo) throw new Error("Mapping kelas tidak ditemukan untuk level ini");
          
          await supabase
            .from("tb_peserta")
            .update({ id_kelas: kelasInfo.id_kelas })
            .eq("id_peserta", pesertaId);

          // Langsung logout, biar user login ulang dan masuk ke dashboard kelas barunya
          Alert.alert(
            "📚 Penempatan Kelas",
            `Skor Anda: ${score}\nAnda ditempatkan di kelas ${kelasInfo.nama}.\n\nSilakan login ulang untuk mengakses dashboard kelas baru.`,
            [{
              text: "Login Ulang",
              onPress: () => {
                supabase.auth.signOut();
              }
            }]
          );
          return false;
        } else {
          // Lulus, cek apakah masih ada level berikutnya
          const nextLevel = currentLevel + 1;
          if (LEVEL_TO_CBT_ID[nextLevel as keyof typeof LEVEL_TO_CBT_ID]) {
            // ✅ IMPROVED UX: Level 1-3 - Kembali ke dashboard tanpa logout
            Alert.alert(
              "🎉 Lulus Tahap Penentuan!",
              `Selamat! Anda lulus tahap ${currentLevel} dengan skor ${score}.\n\n📚 Silakan lanjut ke tahap ${nextLevel} untuk penentuan kelas lebih lanjut.`,
              [{
                text: "Lanjut",
                onPress: () => {
                  // Kembali ke dashboard, card CBT level berikutnya akan auto terbuka
                  router.replace("/dashboardPenentuan");
                }
              }]
            );
            return false;
          } else {
            // ✅ Level 4 selesai - Update ke kelas tertinggi dan logout
            const kelasInfo = LEVEL_TO_KELAS[currentLevel as keyof typeof LEVEL_TO_KELAS];
            if (!kelasInfo) throw new Error("Mapping kelas tidak ditemukan untuk level terakhir");
            
            await supabase
              .from("tb_peserta")
              .update({ id_kelas: kelasInfo.id_kelas })
              .eq("id_peserta", pesertaId);
            
            // ✅ FORCE LOGOUT setelah level 4 selesai (baik lulus maupun gagal)
            Alert.alert(
              "🏁 Penentuan Kelas Selesai!",
              `Proses penentuan kelas telah selesai.\n\n📊 Skor Anda: ${score}\n🎯 Kelas yang ditentukan: ${kelasInfo.nama}\n\n🔄 Silakan login ulang untuk mengakses dashboard kelas baru.`,
              [
                {
                  text: "Login Ulang",
                  onPress: () => {
                    supabase.auth.signOut();
                  },
                },
              ]
            );
            return false;
          }
        }
        break;
      }
      case "uts":
        // UTS Logic: Simple feedback, no database updates needed
        console.log(`🎯 UTS selesai dengan skor: ${score}`);
        if (score >= PASSING_SCORE) {
          console.log("✅ UTS LULUS - Peserta bisa mengambil UAS");

          Alert.alert(
            "🎉 UTS Berhasil!",
            `Selamat! Anda lulus UTS dengan skor ${score}.\n\n✅ UAS sekarang sudah bisa diakses!`,
            [{ text: "OK" }]
          );
          return true; // ✅ Redirect ke halaman hasil
        } else {
          console.log("❌ UTS TIDAK LULUS");
          Alert.alert(
            "📚 UTS Belum Lulus",
            `Skor Anda: ${score}\nMinimum untuk lulus: ${PASSING_SCORE}\n\n❌ UAS masih terkunci.\nSilakan ulangi UTS untuk membuka akses UAS.`,
            [{ text: "OK" }]
          );
          return true; // ✅ Redirect ke halaman hasil
        }

      case "uas":
        // ✅ ENHANCED UAS Logic with detailed debugging
        console.log(`🎯 UAS selesai dengan skor: ${score}`);
        console.log(`👤 Current peserta kelas ID: ${pesertaKelasId}`);
        
        // ✅ ADDED: Check retry limit
        if (uasRetryCount >= 3) {
          Alert.alert(
            "⚠️ Batas Percobaan Habis",
            "Anda telah mencapai batas maksimal percobaan UAS (3x).\nSilakan hubungi admin untuk reset progress.",
            [{ text: "OK" }]
          );
          return false;
        }

        if (score >= PASSING_SCORE) {
          console.log("✅ UAS LULUS - Processing class promotion...");

          if (pesertaKelasId) {
            // ✅ Check if current class is highest
            const isHighest = await isHighestKelas(pesertaKelasId);
            console.log(`🏆 Is current class highest? ${isHighest}`);

            if (isHighest) {
              // Jika sudah di kelas tertinggi - buka akses CBT Kelulusan
              console.log("🏆 Already at highest class - Enable CBT Kelulusan");
              Alert.alert(
                "🏆 UAS Berhasil!",
                `Selamat! Anda lulus UAS dengan skor ${score}.\n\n🎓 Anda sudah di kelas tertinggi!\nCBT Kelulusan sekarang sudah bisa diakses.`,
                [{ text: "Luar Biasa!" }]
              );
              return true; // ✅ Redirect ke halaman hasil
            } else {
              // ✅ CRITICAL: Promote to next class
              console.log("📈 Promoting to next class...");

              const nextKelasId = await getNextKelas(pesertaKelasId);
              console.log(`➡️ Next kelas ID: ${nextKelasId}`);

              if (nextKelasId) {
                console.log(
                  `🔄 Updating peserta ${pesertaId} from kelas ${pesertaKelasId} to ${nextKelasId}`
                );

                const { data: updateResult, error: updateKelasError } =
                  await supabase
                    .from("tb_peserta")
                    .update({ id_kelas: nextKelasId })
                    .eq("id_peserta", pesertaId)
                    .select("id_kelas"); // ✅ Return updated data to verify

                console.log("📊 Update result:", {
                  updateResult,
                  error: updateKelasError,
                });

                if (updateKelasError) {
                  console.error("❌ Failed to update class:", updateKelasError);
                  throw new Error(
                    `Gagal menaikkan kelas: ${updateKelasError.message}`
                  );
                }

                if (updateResult && updateResult.length > 0) {
                  console.log("✅ Class update successful:", updateResult[0]);

                  // ✅ Get class names for better UX
                  const kelasList = await loadKelasData();
                  const currentKelasName =
                    kelasList.find((k) => k.id_kelas === pesertaKelasId)
                      ?.nama_kelas || "Unknown";
                  const nextKelasName =
                    kelasList.find((k) => k.id_kelas === nextKelasId)
                      ?.nama_kelas || "Unknown";

                  console.log(
                    `📈 Successfully promoted from ${currentKelasName} to ${nextKelasName}`
                  );

                  Alert.alert(
                    "🎉 Naik Kelas!",
                    `Selamat! Anda lulus UAS dengan skor ${score}!\n\n🚀 Anda naik dari kelas ${currentKelasName} ke ${nextKelasName}!\n\n🔄 Silakan login ulang untuk mengakses dashboard kelas baru.`,
                    [
                      {
                        text: "Terima Kasih!",
                        onPress: () => {
                          // ✅ Force logout to refresh dashboard
                          supabase.auth.signOut();
                        },
                      },
                    ]
                  );
                  return false; // ✅ Tidak redirect ke hasil, sudah logout
                } else {
                  console.error("❌ Update returned no data");
                  throw new Error(
                    "Update kelas tidak berhasil - tidak ada data yang dikembalikan"
                  );
                }
              } else {
                console.error("❌ No next class found");
                throw new Error("Tidak dapat menemukan kelas berikutnya");
              }
            }
          } else {
            console.error("❌ No peserta kelas ID available");
            throw new Error("ID kelas peserta tidak tersedia");
          }
        } else {
          // UAS GAGAL, TAPI DATA TIDAK DIHAPUS
          console.log("❌ UAS TIDAK LULUS - DATA DIPERTAHANKAN");
          
          // ✅ ADDED: Track retry attempts
          const newRetryCount = uasRetryCount + 1;
          setUasRetryCount(newRetryCount);
          
          const maxRetries = 3;
          const remainingRetries = maxRetries - newRetryCount;
          
          let alertMessage = `Skor Anda: ${score}\nMinimum untuk lulus: ${PASSING_SCORE}\n\n❌ UAS masih terkunci.`;
          
          if (remainingRetries > 0) {
            alertMessage += `\n\n🔄 Sisa percobaan: ${remainingRetries} kali.`;
          } else {
            alertMessage += `\n\n⚠️ Anda telah mencapai batas maksimal percobaan (${maxRetries}x).\nSilakan hubungi admin untuk reset progress.`;
          }

          Alert.alert(
            "📚 UAS Belum Lulus",
            alertMessage,
            [{ text: "Saya Mengerti" }]
          );
          return true; // ✅ Redirect ke halaman hasil
        }

      case "kelulusan":
        // CBT Kelulusan Logic (only available in highest class)
        console.log(`🎯 CBT Kelulusan selesai dengan skor: ${score}`);
        if (score >= PASSING_SCORE) {
          console.log("🏆 LULUS TIGA MELATI!");
          Alert.alert(
            "🏆 LULUS TIGA MELATI!",
            `Selamat! Anda berhasil lulus dengan skor ${score}!\n\n🎓 Anda berhak mendapatkan sertifikat!\n🌟 Terima kasih telah menyelesaikan seluruh program pembelajaran.`,
            [{ text: "Terima Kasih!" }]
          );
          return true; // ✅ Redirect ke halaman hasil
        } else {
          console.log("❌ CBT KELULUSAN TIDAK LULUS");
          Alert.alert(
            "📚 CBT Kelulusan Belum Lulus",
            `Skor Anda: ${score}\nMinimum untuk lulus: ${PASSING_SCORE}\n\n💪 Jangan menyerah! Silakan coba lagi setelah belajar lebih giat.`,
            [{ text: "Saya Akan Coba Lagi" }]
          );
          return true; // ✅ Redirect ke halaman hasil
        }

      default:
        console.warn(`Tipe CBT tidak dikenal: ${tipeCbt}`);
        return true; // ✅ Default redirect ke halaman hasil
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  const getTimerColor = () => {
    const totalTime = Number.parseInt(durasi_menit || "0", 10) * 60;
    const percentage = timeLeft / totalTime;
    if (percentage > 0.5) return "#4CAF50";
    if (percentage > 0.2) return "#FF9800";
    return "#F44336";
  };

  const answeredCount = Object.keys(answers).length;
  const progressPercentage =
    questions.length > 0 ? (answeredCount / questions.length) * 100 : 0;

  if (loading) {
    return (
      <LinearGradient
        colors={["#667eea", "#764ba2"]}
        style={styles.loadingContainer}
      >
        <ActivityIndicator size="large" color="#ffffff" />
        <Text style={styles.loadingText}>Memuat soal...</Text>
      </LinearGradient>
    );
  }

  if (questions.length === 0) {
    return (
      <LinearGradient
        colors={["#667eea", "#764ba2"]}
        style={styles.loadingContainer}
      >
        <Ionicons name="document-text-outline" size={64} color="#ffffff" />
        <Text style={styles.loadingText}>Tidak ada soal tersedia</Text>
      </LinearGradient>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#667eea" />

      {/* Header */}
      <LinearGradient colors={["#667eea", "#764ba2"]} style={styles.header}>
        <Animated.View
          style={[
            styles.headerContent,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* CBT Type Indicator */}
          {cbtInfo && (
            <View style={styles.cbtTypeContainer}>
              <Text style={styles.cbtTypeText}>
                {cbtInfo.jenis_cbt.toUpperCase().replace("_", " ")} -{" "}
                {cbtInfo.nama_cbt}
              </Text>
            </View>
          )}

          {/* Timer */}
          <View style={styles.timerContainer}>
            <Ionicons name="time-outline" size={20} color="#ffffff" />
            <Text style={[styles.timerText, { color: getTimerColor() }]}>
              {formatTime(timeLeft)}
            </Text>
          </View>

          {/* Progress */}
          <View style={styles.progressContainer}>
            <Text style={styles.progressText}>
              Soal {currentQuestionIndex + 1} dari {questions.length}
            </Text>
            <View style={styles.progressBarContainer}>
              <Animated.View
                style={[
                  styles.progressBar,
                  {
                    width: progressAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ["0%", "100%"],
                    }),
                  },
                ]}
              />
            </View>
          </View>

          {/* Exit attempts warning */}
          {exitAttempts > 0 && (
            <View style={styles.warningContainer}>
              <Ionicons name="warning-outline" size={16} color="#FF6B6B" />
              <Text style={styles.warningText}>
                Percobaan keluar: {exitAttempts}/{MAX_EXIT_ATTEMPTS}
              </Text>
            </View>
          )}
        </Animated.View>
      </LinearGradient>

      {/* Question Content */}
      <ScrollView
        style={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.questionCard,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* Question Header */}
          <View style={styles.questionHeader}>
            <View style={styles.questionTypeContainer}>
              <Text style={styles.questionType}>
                {currentQuestion.question_type}
              </Text>
              <View style={styles.pointContainer}>
                <Ionicons name="star" size={14} color="#FFD700" />
                <Text style={styles.pointText}>
                  {currentQuestion.point} poin
                </Text>
              </View>
            </View>
          </View>

          <Text style={styles.questionText}>{currentQuestion.pertanyaan}</Text>

          {currentQuestion.question_type === "Pilihan Ganda" ? (
            <View style={styles.optionsContainer}>
              {["A", "B", "C", "D"].map((option) => {
                const optionKey =
                  `option_${option.toLowerCase()}` as keyof Question;
                const optionText = currentQuestion[optionKey] as string;

                if (!optionText) return null;

                const isSelected = answers[currentQuestion.id_soal] === option;

                return (
                  <TouchableOpacity
                    key={option}
                    style={[
                      styles.optionButton,
                      isSelected && styles.selectedOption,
                    ]}
                    onPress={() =>
                      handleSelectAnswer(currentQuestion.id_soal, option)
                    }
                  >
                    <View
                      style={[
                        styles.optionCircle,
                        isSelected && styles.selectedOptionCircle,
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionLetter,
                          isSelected && styles.selectedOptionLetter,
                        ]}
                      >
                        {option}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.optionText,
                        isSelected && styles.selectedOptionText,
                      ]}
                    >
                      {optionText}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <View style={styles.essayContainer}>
              <TextInput
                style={styles.essayInput}
                multiline
                numberOfLines={8}
                placeholder="Tulis jawaban Anda di sini..."
                placeholderTextColor="#999"
                value={answers[currentQuestion.id_soal] || ""}
                onChangeText={(text) =>
                  handleSelectAnswer(currentQuestion.id_soal, text)
                }
                textAlignVertical="top"
              />
              <View style={styles.essayCounter}>
                <Text style={styles.essayCounterText}>
                  {answers[currentQuestion.id_soal]?.length || 0} karakter
                </Text>
              </View>
            </View>
          )}

          {/* Clear Answer Button */}
          {answers[currentQuestion.id_soal] && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={clearCurrentAnswer}
            >
              <Ionicons name="trash-outline" size={16} color="#FF6B6B" />
              <Text style={styles.clearButtonText}>Hapus Jawaban</Text>
            </TouchableOpacity>
          )}
        </Animated.View>

        {/* Question Navigator */}
        <View style={styles.questionNavigator}>
          <Text style={styles.navigatorTitle}>Navigasi Soal</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.questionNumbersContainer}
          >
            {questions.map((_, index) => {
              const isAnswered =
                answers[questions[index].id_soal] !== undefined;
              const isCurrent = index === currentQuestionIndex;

              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.questionNumberButton,
                    isCurrent && styles.currentQuestionNumber,
                    isAnswered && styles.answeredQuestionNumber,
                  ]}
                  onPress={() => jumpToQuestion(index)}
                >
                  <Text
                    style={[
                      styles.questionNumberText,
                      isCurrent && styles.currentQuestionNumberText,
                      isAnswered && styles.answeredQuestionNumberText,
                    ]}
                  >
                    {index + 1}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Answer Summary */}
        <View style={styles.summaryContainer}>
          <Text style={styles.summaryTitle}>Ringkasan Jawaban</Text>
          <View style={styles.summaryStats}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{answeredCount}</Text>
              <Text style={styles.statLabel}>Terjawab</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>
                {questions.length - answeredCount}
              </Text>
              <Text style={styles.statLabel}>Belum</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>
                {Math.round(progressPercentage)}%
              </Text>
              <Text style={styles.statLabel}>Selesai</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNavigation}>
        <TouchableOpacity
          style={[
            styles.navButton,
            currentQuestionIndex === 0 && styles.disabledButton,
          ]}
          onPress={() => setCurrentQuestionIndex(currentQuestionIndex - 1)}
          disabled={currentQuestionIndex === 0}
        >
          <Ionicons name="chevron-back" size={20} color="#ffffff" />
          <Text style={styles.navButtonText}>Sebelumnya</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.navButton,
            currentQuestionIndex === questions.length - 1 &&
              styles.disabledButton,
          ]}
          onPress={() => setCurrentQuestionIndex(currentQuestionIndex + 1)}
          disabled={currentQuestionIndex === questions.length - 1}
        >
          <Text style={styles.navButtonText}>Selanjutnya</Text>
          <Ionicons name="chevron-forward" size={20} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* Submit Button */}
      <View style={styles.submitContainer}>
        <LinearGradient
          colors={["#4CAF50", "#45a049"]}
          style={styles.submitButton}
        >
          <TouchableOpacity
            style={styles.submitButtonInner}
            onPress={() => {
              Alert.alert(
                "Konfirmasi Pengumpulan",
                `Anda telah menjawab ${answeredCount} dari ${questions.length} soal.\n\nApakah Anda yakin ingin mengumpulkan jawaban?`,
                [
                  { text: "Batal", style: "cancel" },
                  {
                    text: "Ya, Kumpulkan",
                    style: "destructive",
                    onPress: () => proceedToSubmit(false),
                  },
                ]
              );
            }}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Ionicons name="checkmark-circle" size={20} color="#ffffff" />
                <Text style={styles.submitButtonText}>Kumpulkan Jawaban</Text>
              </View>
            )}
          </TouchableOpacity>
        </LinearGradient>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#ffffff",
    fontSize: 16,
    marginTop: 10,
    fontWeight: "500",
  },
  header: {
    paddingTop: 10,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerContent: {
    alignItems: "center",
  },
  cbtTypeContainer: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    marginBottom: 10,
  },
  cbtTypeText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
  timerContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 15,
  },
  timerText: {
    fontSize: 18,
    fontWeight: "bold",
    marginLeft: 8,
  },
  progressContainer: {
    width: "100%",
    alignItems: "center",
  },
  progressText: {
    color: "#ffffff",
    fontSize: 14,
    marginBottom: 8,
    fontWeight: "500",
  },
  progressBarContainer: {
    width: "100%",
    height: 6,
    backgroundColor: "rgba(255,255,255,0.3)",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#4CAF50",
    borderRadius: 3,
  },
  warningContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,107,107,0.2)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    marginTop: 10,
  },
  warningText: {
    color: "#FF6B6B",
    fontSize: 12,
    marginLeft: 5,
    fontWeight: "500",
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  questionCard: {
    backgroundColor: "#ffffff",
    borderRadius: 15,
    padding: 20,
    marginTop: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  questionHeader: {
    marginBottom: 15,
  },
  questionTypeContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  questionType: {
    fontSize: 14,
    fontWeight: "600",
    color: "#667eea",
    backgroundColor: "#f0f2ff",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  pointContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  pointText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 4,
    fontWeight: "500",
  },
  questionText: {
    fontSize: 16,
    lineHeight: 24,
    color: "#333",
    marginBottom: 20,
  },
  optionsContainer: {
    gap: 12,
  },
  optionButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#e0e0e0",
    backgroundColor: "#fafafa",
  },
  selectedOption: {
    borderColor: "#667eea",
    backgroundColor: "#f0f2ff",
  },
  optionCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#e0e0e0",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  selectedOptionCircle: {
    backgroundColor: "#667eea",
  },
  optionLetter: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#666",
  },
  selectedOptionLetter: {
    color: "#ffffff",
  },
  optionText: {
    flex: 1,
    fontSize: 15,
    color: "#333",
    lineHeight: 22,
  },
  selectedOptionText: {
    color: "#667eea",
    fontWeight: "500",
  },
  essayContainer: {
    marginTop: 10,
  },
  essayInput: {
    borderWidth: 2,
    borderColor: "#e0e0e0",
    borderRadius: 12,
    padding: 15,
    fontSize: 15,
    color: "#333",
    backgroundColor: "#fafafa",
    minHeight: 120,
  },
  essayCounter: {
    alignItems: "flex-end",
    marginTop: 8,
  },
  essayCounterText: {
    fontSize: 12,
    color: "#666",
  },
  clearButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginTop: 15,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#ffebee",
  },
  clearButtonText: {
    color: "#FF6B6B",
    fontSize: 12,
    marginLeft: 5,
    fontWeight: "500",
  },
  questionNavigator: {
    backgroundColor: "#ffffff",
    borderRadius: 15,
    padding: 20,
    marginTop: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  navigatorTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 15,
    textAlign: "center",
  },
  questionNumbersContainer: {
    flexDirection: "row",
  },
  questionNumberButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
    backgroundColor: "#f0f0f0",
    borderWidth: 2,
    borderColor: "#e0e0e0",
  },
  currentQuestionNumber: {
    borderColor: "#667eea",
    backgroundColor: "#f0f2ff",
  },
  answeredQuestionNumber: {
    backgroundColor: "#e8f5e8",
    borderColor: "#4CAF50",
  },
  questionNumberText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#666",
  },
  currentQuestionNumberText: {
    color: "#667eea",
    fontWeight: "bold",
  },
  answeredQuestionNumberText: {
    color: "#4CAF50",
    fontWeight: "bold",
  },
  summaryContainer: {
    backgroundColor: "#ffffff",
    borderRadius: 15,
    padding: 20,
    marginTop: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 15,
    textAlign: "center",
  },
  summaryStats: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  statItem: {
    alignItems: "center",
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#667eea",
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
  },
  bottomNavigation: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: "#ffffff",
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
  },
  navButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    backgroundColor: "#667eea",
  },
  disabledButton: {
    backgroundColor: "#ccc",
    opacity: 0.6,
  },
  navButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "500",
    marginHorizontal: 5,
  },
  submitContainer: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: "#ffffff",
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
  },
  submitButton: {
    borderRadius: 25,
    overflow: "hidden",
  },
  submitButtonInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 15,
  },
  submitButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },
});
