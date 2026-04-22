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
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { WebView } from "react-native-webview";

const LARAVEL_BACKEND_URL = "https://7fcc1584d129.ngrok-free.app";
const MIDTRANS_CLIENT_KEY_SANDBOX = "SB-Mid-client-vY2duRX6PjROTq1j";

const generateSnapHtml = (snapToken: string, clientKey: string) => `
  <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
      <script type="text/javascript"
        src="https://app.sandbox.midtrans.com/snap/snap.js"
        data-client-key="${clientKey}"></script>
      <style>
        body { margin: 0; padding: 0; overflow: hidden; display: flex; justify-content: center; align-items: center; height: 100vh; background-color: #f0f0f0; }
        .loader { border: 8px solid #f3f3f3; border-radius: 50%; border-top: 8px solid #3498db; width: 60px; height: 60px; animation: spin 2s linear infinite; }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
      </style>
    </head>
    <body style="margin:0; padding:0; overflow:hidden;">
      <div id="payment-container" class="loader"></div>
      <script>
        var intervalId = setInterval(function() {
          if (typeof snap !== 'undefined' && snap.pay) {
            clearInterval(intervalId);
            snap.pay('${snapToken}', {
              onSuccess: function(result){ window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'onSuccess', data: result })); },
              onPending: function(result){ window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'onPending', data: result })); },
              onError: function(result){ window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'onError', data: result })); },
              onClose: function(){ window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'onClose' })); }
            });
            // Hapus loader setelah Snap UI muncul
            document.getElementById('payment-container').remove(); 
          }
        }, 100);

        setTimeout(function() {
          var container = document.getElementById('payment-container');
          if(container) {
            container.innerHTML = '<p style="color:#555; text-align:center;">Gagal memuat halaman pembayaran. Coba lagi.</p>';
            container.classList.remove('loader');
          }
        }, 10000); // 10 detik
      </script>
    </body>
  </html>
`;

const BayarDaftarScreen = () => {
  const params = useLocalSearchParams<{
    id_peserta?: string;
    nama_lengkap?: string;
    email?: string;
    nomor_tlp?: string;
  }>();

  const [snapToken, setSnapToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showWebViewModal, setShowWebViewModal] = useState(false);

  const [webViewHtml, setWebViewHtml] = useState("");
  const [currentOrderId, setCurrentOrderId] = useState<string | null>(null);

  const [paymentStatus, setPaymentStatus] = useState<
    "idle" | "success" | "pending" | "error" | "closed"
  >("idle");
  const [paymentResult, setPaymentResult] = useState<any>(null);

  const id_peserta = params.id_peserta || "TIDAK_ADA_ID";
  const nama_lengkap = params.nama_lengkap || "Nama Tidak Ada";
  const emailPendaftar = params.email || `test-${id_peserta}@example.com`;
  const nomorTlpPendaftar = "085236521452";

  const registrationAmount = 120000;

  const handleBayarSekarang = async () => {
    console.log("Tombol 'Lanjutkan ke Pembayaran' DIKLIK!");
    console.log("Parameter diterima:", JSON.stringify(params, null, 2));
    console.log("ID pendaftar:", id_peserta);

    if (id_peserta === "TIDAK_ADA_ID") {
      Alert.alert(
        "Error Data",
        "ID Pendaftar tidak ditemukan. Silakan coba daftar ulang."
      );
      return;
    }

    setIsLoading(true);
    setPaymentStatus("idle");
    setPaymentResult(null);

    try {
      const payload = {
        id_peserta: id_peserta,
        nama_lengkap: nama_lengkap,
        email: emailPendaftar,
        nomor_tlp: nomorTlpPendaftar,
        amount: registrationAmount,
        item_name: "Biaya Pendaftaran Kursus",
      };

      console.log("Mengirim payload:", JSON.stringify(payload, null, 2));

      const response = await fetch(
        `${LARAVEL_BACKEND_URL}/api/payment/create-transaction`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            "ngrok-skip-browser-warning": "true",
          },
          body: JSON.stringify(payload),
        }
      );

      console.log("Status Respons:", response.status);
      const responseData = await response.json();
      console.log("Data Respons:", responseData);

      // Debug: Log full response untuk troubleshooting
      console.log("Full Response Headers:", response.headers);
      console.log("Response URL:", response.url);

      if (
        response.ok &&
        responseData.status === "success" &&
        responseData.snap_token
      ) {
        setSnapToken(responseData.snap_token);
        setCurrentOrderId(responseData.order_id);
        // *** Ganti ini untuk menggunakan generateSnapHtml ***
        setWebViewHtml(
          generateSnapHtml(responseData.snap_token, MIDTRANS_CLIENT_KEY_SANDBOX)
        );
        setShowWebViewModal(true);
      } else {
        throw new Error(
          responseData.message ||
            "Gagal mendapatkan token pembayaran dari server."
        );
      }
    } catch (error: any) {
      console.error("Kesalahan saat memulai pembayaran:", error);
      Alert.alert(
        "Error Proses Pembayaran",
        `Tidak dapat memproses pembayaran saat ini. Pastikan server backend Laravel Anda berjalan dan bisa diakses. \n\nDetail: ${error.message}`
      );
    } finally {
      setIsLoading(false);
    }
  };
  const handleWebViewMessage = (event: any) => {
    const eventDataString = event.nativeEvent.data;
    console.log("Pesan dari WebView:", eventDataString);

    let eventData;
    try {
      eventData = JSON.parse(eventDataString);
    } catch (e) {
      console.error("Gagal parse pesan dari WebView:", e);
      return;
    }

    const orderId = eventData.data?.order_id || currentOrderId || "N/A";

    console.log("Event dari Midtrans:", eventData.event);

    switch (eventData.event) {
      case "onSuccess":
        console.log("✅ Pembayaran BERHASIL! Setting status success...");
        setPaymentStatus("success");
        setPaymentResult(eventData.data);

        setShowWebViewModal(false);
        setTimeout(() => {
          console.log("🚀 Meneruskan navigasi setelah pembayaran sukses...");
          router.replace({
            pathname: "/bayarDaftarSucces",
            params: {
              order_id: orderId,
              status: "success",
              id_peserta: id_peserta,
              nama_lengkap: nama_lengkap,
              transaction_status:
                eventData.data?.transaction_status || "settlement",
              payment_type: eventData.data?.payment_type || "unknown",
              gross_amount:
                eventData.data?.gross_amount || registrationAmount.toString(),
            },
          });
        }, 100);
        break;

      case "onPending":
        console.log("⏳ Pembayaran PENDING...");
        setPaymentStatus("pending");
        setPaymentResult(eventData.data);
        setShowWebViewModal(false);
        Alert.alert(
          "⏳ Pembayaran Pending",
          `Order ID: ${orderId}\nSilakan selesaikan pembayaran Anda.\nStatus: ${eventData.data?.transaction_status}`
        );
        break;

      case "onError":
        console.log("❌ Pembayaran ERROR...");
        setPaymentStatus("error");
        setPaymentResult(eventData.data);
        setShowWebViewModal(false);
        Alert.alert(
          "❌ Pembayaran Gagal",
          `Order ID: ${orderId}\nDetail: ${
            eventData.data?.status_message || "Terjadi kesalahan."
          }`
        );
        break;

      case "onClose":
        console.log("🚪 User menutup Midtrans popup (dari dalam WebView)!");
        if (paymentStatus === "idle" || paymentStatus === "error") {
          setPaymentStatus("closed");
          setShowWebViewModal(false);
          Alert.alert(
            "🚪 Pembayaran Ditutup",
            "Anda menutup jendela pembayaran sebelum selesai."
          );
        } else if (paymentStatus === "pending") {
          Alert.alert(
            "🚪 Pembayaran Ditutup",
            "Pembayaran Anda masih pending. Jika Anda menutup, Anda perlu memulai lagi."
          );
          setShowWebViewModal(false);
        }
        break;

      default:
        console.log("❓ Event tidak dikenal dari WebView:", eventData);
        break;
    }
  };

  const handleCloseWebView = () => {
    console.log("🔴 Tombol Tutup Pembayaran (luar modal) diklik!");
    console.log("📊 Status saat ini:", paymentStatus);

    if (paymentStatus === "success") {
      console.log(
        "✅ Status SUCCESS terdeteksi di tombol tutup! Navigating..."
      );
      const orderId = paymentResult?.order_id || currentOrderId || "N/A";
      setShowWebViewModal(false);
      setSnapToken(null);
      setCurrentOrderId(null);
      setPaymentStatus("idle");
      setPaymentResult(null);

      router.replace({
        pathname: "/bayarDaftarSucces",
        params: {
          order_id: orderId,
          status: "success",
          id_peserta: id_peserta,
          nama_lengkap: nama_lengkap,
          transaction_status: paymentResult?.transaction_status || "settlement",
          payment_type: paymentResult?.payment_type || "unknown",
          gross_amount:
            paymentResult?.gross_amount || registrationAmount.toString(),
        },
      });
      return;
    }

    if (paymentStatus === "pending") {
      Alert.alert(
        "⏳ Pembayaran Masih Pending",
        "Pembayaran Anda masih dalam proses. Apakah Anda ingin tetap menutup?",
        [
          {
            text: "Tunggu Lagi",
            style: "cancel",
          },
          {
            text: "Tutup Saja",
            style: "destructive",
            onPress: () => {
              setShowWebViewModal(false);
              setSnapToken(null);
              setCurrentOrderId(null);
              setPaymentStatus("idle");
              setPaymentResult(null);
            },
          },
        ]
      );
      return;
    }

    Alert.alert(
      "❓ Konfirmasi",
      "Apakah Anda yakin ingin menutup pembayaran? Transaksi yang belum selesai akan dibatalkan.",
      [
        {
          text: "Batal",
          style: "cancel",
        },
        {
          text: "Ya, Tutup",
          style: "destructive",
          onPress: () => {
            console.log("🚪 User memilih tutup paksa");
            setShowWebViewModal(false);
            setSnapToken(null);
            setCurrentOrderId(null);
            setPaymentStatus("idle");
            setPaymentResult(null);
          },
        },
      ]
    );
  };

  if (!id_peserta || id_peserta === "TIDAK_ADA_ID") {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>
          Data pendaftaran tidak valid atau tidak ditemukan.
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Text style={styles.payButtonText}>Kembali</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.screenTitle}>Konfirmasi & Pembayaran</Text>

      <View style={styles.detailsCard}>
        <Text style={styles.cardTitle}>Detail Pendaftaran</Text>
        <Text style={styles.detailText}>
          ID Peserta: <Text style={styles.detailValue}>{id_peserta}</Text>
        </Text>
        <Text style={styles.detailText}>
          Nama: <Text style={styles.detailValue}>{nama_lengkap}</Text>
        </Text>
        <Text style={styles.detailText}>
          Email: <Text style={styles.detailValue}>{emailPendaftar}</Text>
        </Text>
        <Text style={styles.detailText}>
          No. Telepon:{" "}
          <Text style={styles.detailValue}>{nomorTlpPendaftar}</Text>
        </Text>
        <Text style={styles.detailText}>
          Jenis:{" "}
          <Text style={styles.detailValue}>Biaya Pendaftaran Kursus</Text>
        </Text>
        <Text style={styles.detailText}>
          Biaya:{" "}
          <Text style={styles.amountValue}>
            Rp {registrationAmount.toLocaleString("id-ID")}
          </Text>
        </Text>

        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            💡 Pemilihan kelas akan dilakukan setelah pembayaran berhasil
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.payButton, isLoading && styles.disabledButton]}
        onPress={handleBayarSekarang}
        disabled={isLoading || showWebViewModal}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.payButtonText}>Lanjutkan ke Pembayaran</Text>
        )}
      </TouchableOpacity>

      {snapToken && (
        <Modal
          visible={showWebViewModal}
          onRequestClose={handleCloseWebView}
          animationType="slide"
        >
          <WebView
            source={{ html: webViewHtml }}
            onMessage={handleWebViewMessage}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            startInLoadingState={true}
            renderLoading={() => (
              <View
                style={{
                  flex: 1,
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <ActivityIndicator size="large" color="#4c669f" />
              </View>
            )}
            style={{ flex: 1, marginTop: Platform.OS === "ios" ? 40 : 0 }}
          />

          <TouchableOpacity
            onPress={handleCloseWebView}
            style={[
              styles.closeWebViewButton,
              paymentStatus === "success" && styles.successCloseButton,
            ]}
          >
            <Text style={styles.closeWebViewButtonText}>
              {paymentStatus === "success" ? "Lanjutkan ➤" : "Tutup Pembayaran"}
            </Text>
          </TouchableOpacity>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#f0f4f7",
    alignItems: "center",
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 20,
    textAlign: "center",
  },
  detailsCard: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 20,
    width: "100%",
    marginBottom: 30,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#4c669f",
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    paddingBottom: 10,
  },
  detailText: {
    fontSize: 16,
    color: "#555",
    marginBottom: 8,
  },
  detailValue: {
    fontWeight: "600",
    color: "#333",
  },
  amountValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#27ae60",
  },
  infoBox: {
    backgroundColor: "#e8f4fd",
    padding: 12,
    borderRadius: 8,
    marginTop: 15,
    borderLeftWidth: 4,
    borderLeftColor: "#4c669f",
  },
  infoText: {
    fontSize: 14,
    color: "#2c5282",
    fontStyle: "italic",
  },
  payButton: {
    backgroundColor: "#4c669f",
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 10,
    alignItems: "center",
    width: "90%",
    minHeight: 50,
    justifyContent: "center",
  },
  disabledButton: {
    backgroundColor: "#a0b4d1",
  },
  payButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  errorText: {
    fontSize: 16,
    color: "red",
    textAlign: "center",
    marginBottom: 20,
  },
  backButton: {
    backgroundColor: "#777",
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 8,
  },
  closeWebViewButton: {
    paddingVertical: 15,
    paddingHorizontal: 20,
    backgroundColor: "#e74c3c",
    alignItems: "center",
  },
  successCloseButton: {
    backgroundColor: "#27ae60",
  },
  closeWebViewButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
});

export default BayarDaftarScreen;
