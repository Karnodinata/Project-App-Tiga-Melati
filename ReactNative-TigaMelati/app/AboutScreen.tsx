import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  TouchableOpacity,
  Animated,
  Dimensions,
  Linking,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get("window");

interface CardData {
  id: string;
  title: string;
  shortDesc: string;
  fullDesc: string;
  color: string;
}

const MAROON = '#800000';
const MAROON_DARK = '#3B1F1F';
const CREAM = '#FFF5E1';
const GOLD = '#FFD700';

const cardData: CardData[] = [
  {
    id: "pre-elementary",
    title: "Pre Elementary",
    shortDesc: "Dasar-dasar bahasa",
    fullDesc:
      "Kelas ini dirancang untuk pemula yang belum memiliki dasar bahasa Inggris. Materi fokus pada pengenalan alfabet, kosakata dasar, angka, warna, dan kalimat sederhana. Sangat cocok bagi yang baru mulai belajar dari nol.",
    color: CREAM,
  },
  {
    id: "elementary",
    title: "Elementary",
    shortDesc: "Tata bahasa dasar",
    fullDesc:
      "Peserta akan belajar struktur kalimat dasar, tata bahasa sederhana, dan percakapan umum seperti memperkenalkan diri, bertanya arah, dan aktivitas sehari-hari. Cocok bagi yang sudah mengenal dasar tapi ingin memperkuat pondasi.",
    color: CREAM,
  },
  {
    id: "intermediate",
    title: "Intermediate",
    shortDesc: "Kemampuan menengah",
    fullDesc:
      "Di tingkat ini, peserta mulai diajak memahami teks bacaan, menulis paragraf sederhana, dan berdiskusi topik umum. Fokusnya pada pengembangan kemampuan komunikasi yang lebih lancar dan percaya diri.",
    color: CREAM,
  },
  {
    id: "conversation",
    title: "Conversation",
    shortDesc: "Praktek percakapan",
    fullDesc:
      "Kelas ini berfokus pada praktik berbicara dalam situasi nyata. Diskusi, presentasi, dan role-play digunakan untuk meningkatkan kefasihan, pelafalan, dan kepercayaan diri dalam menggunakan bahasa Inggris secara aktif.",
    color: CREAM,
  },
];

const AboutScreen: React.FC = () => {
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  const [animations] = useState(() =>
    cardData.reduce((acc, card) => {
      acc[card.id] = new Animated.Value(0);
      return acc;
    }, {} as Record<string, Animated.Value>)
  );

  const handleCardPress = (cardId: string) => {
    if (expandedCard === cardId) {
      // Collapse
      Animated.spring(animations[cardId], {
        toValue: 0,
        useNativeDriver: false,
        tension: 100,
        friction: 8,
      }).start();
      setExpandedCard(null);
    } else {
      // Collapse previous if any
      if (expandedCard) {
        Animated.spring(animations[expandedCard], {
          toValue: 0,
          useNativeDriver: false,
          tension: 100,
          friction: 8,
        }).start();
      }

      // Expand new
      Animated.spring(animations[cardId], {
        toValue: 1,
        useNativeDriver: false,
        tension: 100,
        friction: 8,
      }).start();
      setExpandedCard(cardId);
    }
  };

  const openMaps = () => {
    const url =
      "https://www.google.com/maps/place/Tiga+melati/@-6.5206146,107.6726195,17.09z/data=!4m14!1m7!3m6!1s0x2e693ddadaa7354d:0x71f917a33987f3b7!2sTiga+melati!8m2!3d-6.5207422!4d107.6726563!16s%2Fg%2F11n5t2cgbc!3m5!1s0x2e693ddadaa7354d:0x71f917a33987f3b7!8m2!3d-6.5207422!4d107.6726563!16s%2Fg%2F11n5t2cgbc?entry=ttu&g_ep=EgoyMDI1MDYwNC4wIKXMDSoASAFQAw%3D%3D";
    Linking.openURL(url);
  };

  const renderCard = (card: CardData, index: number) => {
    const isExpanded = expandedCard === card.id;

    // Tinggi yang lebih besar untuk menampung teks panjang
    const animatedHeight = animations[card.id].interpolate({
      inputRange: [0, 1],
      outputRange: [120, 260], // Diperbesar dari 180 ke 260
    });

    const animatedScale = animations[card.id].interpolate({
      inputRange: [0, 1],
      outputRange: [1, 1.02], // Dikurangi sedikit untuk menghindari overflow
    });

    return (
      <Animated.View
        key={card.id}
        style={[
          styles.card,
          {
            backgroundColor: card.color,
            height: animatedHeight,
            transform: [{ scale: animatedScale }],
            marginBottom: isExpanded ? 20 : 10, // Margin lebih besar saat expanded
          },
        ]}
      >
        <TouchableOpacity
          onPress={() => handleCardPress(card.id)}
          style={styles.cardContent}
          activeOpacity={0.8}
        >
          <Text style={styles.cardTitle}>{card.title}</Text>
          <Text style={styles.cardShortDesc}>{card.shortDesc}</Text>

          {isExpanded && (
            <Animated.View
              style={[
                styles.expandedContent,
                {
                  opacity: animations[card.id],
                },
              ]}
            >
              <Text style={styles.cardFullDesc}>{card.fullDesc}</Text>
            </Animated.View>
          )}

          <View style={styles.cardIcon}>
            <Ionicons
              name={isExpanded ? "chevron-up" : "chevron-down"}
              size={20}
              color="white"
            />
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <LinearGradient
      colors={[MAROON, CREAM]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.container}
    >
      <View style={styles.overlay}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title}>Level Kelas</Text>
          <Text style={styles.subtitle}>
            Pilih level yang sesuai dengan kemampuan Anda
          </Text>

          <View style={styles.cardsContainer}>
            <View style={styles.cardRow}>
              {cardData
                .slice(0, 2)
                .map((card, index) => renderCard(card, index))}
            </View>
            <View style={styles.cardRow}>
              {cardData
                .slice(2, 4)
                .map((card, index) => renderCard(card, index + 2))}
            </View>
          </View>
        </ScrollView>

        <TouchableOpacity style={styles.mapsButton} onPress={openMaps} activeOpacity={0.85}>
          <Ionicons name="location" size={24} color={CREAM} />
          <Text style={styles.mapsText}>Tiga Melati</Text>
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
};

export default AboutScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.15)", // lebih tipis agar gradasi kelihatan
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 100,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: CREAM,
    textAlign: "center",
    marginBottom: 20,
    letterSpacing: 1,
    textShadowColor: MAROON_DARK,
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  subtitle: {
    fontSize: 16,
    color: CREAM,
    textAlign: "center",
    marginBottom: 30,
    fontWeight: "600",
    textShadowColor: MAROON_DARK,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  cardsContainer: {
    flex: 1,
    justifyContent: "center",
  },
  cardRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  card: {
    flex: 0.48,
    borderRadius: 20,
    elevation: 7,
    shadowColor: MAROON,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: MAROON,
    backgroundColor: CREAM,
  },
  cardContent: {
    flex: 1,
    padding: 18,
    position: "relative",
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: MAROON,
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  cardShortDesc: {
    fontSize: 13,
    color: MAROON_DARK,
    marginBottom: 10,
    fontWeight: "600",
  },
  expandedContent: {
    marginTop: 7,
    paddingRight: 25,
    paddingBottom: 35,
  },
  cardFullDesc: {
    fontSize: 12,
    color: MAROON_DARK,
    lineHeight: 17,
    textAlign: "justify",
    fontWeight: "400",
  },
  cardIcon: {
    position: "absolute",
    bottom: 12,
    right: 18,
    backgroundColor: MAROON,
    borderRadius: 12,
    padding: 3,
    elevation: 2,
  },
  mapsButton: {
    position: "absolute",
    bottom: 20,
    right: 20,
    backgroundColor: MAROON,
    borderRadius: 25,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    elevation: 4,
    shadowColor: MAROON,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  mapsText: {
    marginLeft: 10,
    fontSize: 15,
    color: CREAM,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
});
