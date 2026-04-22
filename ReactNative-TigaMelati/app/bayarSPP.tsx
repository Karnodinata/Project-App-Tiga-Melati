import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  ActivityIndicator,
  Platform,
  ScrollView,
  SafeAreaView,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { WebView } from "react-native-webview";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import AsyncStorage from "@react-native-async-storage/async-storage";

const BACKEND_URL = "https://7fcc1584d129.ngrok-free.app";
const MIDTRANS_CLIENT_KEY = "SB-Mid-client-vY2duRX6PjROTq1j";

const generateSnapHtml = (snapToken: string) => `
  <!DOCTYPE html>
  <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <script src="https://app.sandbox.midtrans.com/snap/snap.js" data-client-key="${MIDTRANS_CLIENT_KEY}"></script>
    </head>
    <body>
      <script type="text/javascript">
        document.addEventListener("DOMContentLoaded", function () {
          snap.pay('${snapToken}', {
            onSuccess: function(result) {
              window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'onSuccess', data: result }));
            },
            onPending: function(result) {
              window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'onPending', data: result }));
            },
            onError: function(result) {
              window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'onError', data: result }));
            },
            onClose: function() {
              window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'onClose' }));
            }
          });
        });
      </script>
    </body>
  </html>
`;

const BayarSPP = () => {
  const params = useLocalSearchParams<{
    id_spp?: string;
    nama?: string;
    bulan?: string;
    jumlah?: string;
  }>();

  const [snapToken, setSnapToken] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [webViewHtml, setWebViewHtml] = useState("");

  const handleBayar = async () => {
    try {
      const payload = {
        id_spp: params.id_spp,
        nama: params.nama,
        amount: params.jumlah,
        item_name: `SPP Bulan ${params.bulan}`,
      };

      const res = await fetch(`${BACKEND_URL}/api/payment/spp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "ngrok-skip-browser-warning": "true",
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok && data.snap_token) {
        setSnapToken(data.snap_token);
        setWebViewHtml(generateSnapHtml(data.snap_token));
        setModalVisible(true);
      } else {
        console.log("Respon:", data);
        Alert.alert("Gagal", "Gagal mendapatkan Snap Token dari server");
      }
    } catch (error) {
      Alert.alert("Error", "Terjadi kesalahan saat proses pembayaran");
      console.error("Snap error:", error);
    }
  };

  const handleMessage = (event: any) => {
    let message;
    try {
      message = JSON.parse(event.nativeEvent.data);
    } catch (e) {
      console.error("Data WebView bukan JSON valid:", event.nativeEvent.data);
      return;
    }

    if (message.event === "onSuccess") {
      console.log("✅ Pembayaran sukses, update status...");

      fetch(`${BACKEND_URL}/api/payment/spp/update-status`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ id_spp: params.id_spp }),
      })
        .then((res) => res.json())
        .then((data) => {
          console.log("🎯 Respons update-status:", data);
        })
        .catch((err) => {
          console.error("❌ Gagal kirim update-status:", err);
        });

      setModalVisible(false);
      Alert.alert("Sukses", "Pembayaran berhasil");
      router.replace("/tagihanSPP");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="#2d3748" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Konfirmasi & Pembayaran</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Detail Card */}
        <View style={styles.detailCard}>
          <Text style={styles.cardTitle}>Detail Pendaftaran</Text>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>ID Pendaftar:</Text>
            <Text style={styles.detailValue}>
              {params.id_spp || "id tidak ditemukan"}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Nama:</Text>
            <Text style={styles.detailValue}>
              {params.nama || "Nama tidak ditemukan"}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Jenis:</Text>
            <Text style={styles.detailValue}>SPP Bulan {params.bulan}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Biaya:</Text>
            <Text style={styles.biayaValue}>
              Rp {parseInt(params.jumlah || "120000").toLocaleString("id-ID")}
            </Text>
          </View>

          {/* Info Box */}
          <View style={styles.infoBox}>
            <Ionicons name="bulb" size={20} color="#3b82f6" />
            <Text style={styles.infoText}>
              Silahkan pilih metode pembayaran untuk membayar tagihan bulanan
              anda
            </Text>
          </View>
        </View>

        {/* Payment Button */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity onPress={handleBayar}>
            <LinearGradient
              colors={["#667eea", "#764ba2"]}
              style={styles.paymentButton}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Ionicons
                name="card"
                size={20}
                color="white"
                style={styles.buttonIcon}
              />
              <Text style={styles.paymentButtonText}>
                Lanjutkan ke Pembayaran
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Payment Modal */}
      <Modal visible={modalVisible} animationType="slide">
        <SafeAreaView style={{ flex: 1 }}>
          <View style={styles.modalHeader}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setModalVisible(false)}
            >
              <Ionicons name="close" size={24} color="#2d3748" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Pembayaran</Text>
            <View style={styles.placeholder} />
          </View>

          <WebView
            source={{ html: webViewHtml }}
            onMessage={handleMessage}
            javaScriptEnabled
            domStorageEnabled
            startInLoadingState
            renderLoading={() => (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#667eea" />
                <Text style={styles.loadingText}>Memuat pembayaran...</Text>
              </View>
            )}
            style={styles.webView}
          />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#f8f9fa",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "white",
    justifyContent: "center",
    alignItems: "center",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2d3748",
    flex: 1,
    textAlign: "center",
  },
  placeholder: {
    width: 40,
  },
  detailCard: {
    backgroundColor: "white",
    marginHorizontal: 20,
    marginVertical: 10,
    borderRadius: 16,
    padding: 24,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#667eea",
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  detailLabel: {
    fontSize: 14,
    color: "#64748b",
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    color: "#2d3748",
    fontWeight: "600",
    flex: 1,
    textAlign: "right",
  },
  biayaValue: {
    fontSize: 16,
    color: "#10b981",
    fontWeight: "bold",
    flex: 1,
    textAlign: "right",
  },
  infoBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#eff6ff",
    padding: 16,
    borderRadius: 12,
    marginTop: 20,
    borderLeftWidth: 4,
    borderLeftColor: "#3b82f6",
  },
  infoText: {
    fontSize: 13,
    color: "#1e40af",
    marginLeft: 12,
    flex: 1,
    lineHeight: 18,
  },
  buttonContainer: {
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  paymentButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: 12,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  buttonIcon: {
    marginRight: 8,
  },
  paymentButtonText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "white",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f1f5f9",
    justifyContent: "center",
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2d3748",
    flex: 1,
    textAlign: "center",
  },
  webView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "white",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#64748b",
  },
});

export default BayarSPP;
