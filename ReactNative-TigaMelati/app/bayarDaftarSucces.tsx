import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";

type DetailRowProps = {
  label: string;
  value: string | number;
};

const bayarDaftarSucces = () => {
  const params = useLocalSearchParams<{
    order_id?: string;
    status?: string;
    id_pendaftar?: string;
    nama_lengkap?: string;
    transaction_status?: string;
    payment_type?: string;
    gross_amount?: string;
  }>();

  const orderId = params.order_id || "N/A";
  const id_pendaftar = params.id_pendaftar || "N/A";
  const nama_lengkap = params.nama_lengkap || "N/A";
  const transactionStatus = params.transaction_status || "Unknown";
  const paymentType = params.payment_type || "Unknown";
  const grossAmount = params.gross_amount
    ? parseFloat(params.gross_amount).toLocaleString("id-ID")
    : "0";
  const handleGoHome = () => {
    router.replace("/");
  };

  const handleDownloadReceipt = () => {
    console.log("Download receipt");
  };

  return (
    <LinearGradient colors={["#667eea", "#764ba2"]} style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Success Animation Container */}
        <View style={styles.animationContainer}>
          <View style={styles.successCircle}>
            <Text style={styles.successIcon}>✓</Text>
          </View>
          <View style={styles.successRipple} />
          <View style={styles.successRipple2} />
        </View>

        {/* Main Card */}
        <View style={styles.card}>
          <Text style={styles.successTitle}>Pembayaran Berhasil!</Text>
          <Text style={styles.message}>
            Selamat! Pembayaran pendaftaran Anda telah berhasil diverifikasi dan
            diproses dengan aman.
          </Text>

          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>VERIFIED</Text>
          </View>

          <View style={styles.detailsContainer}>
            <Text style={styles.sectionTitle}>Detail Pembayaran</Text>

            <View style={styles.detailCard}>
              <DetailRow label="ID Pendaftar" value={id_pendaftar} />
              <DetailRow label="Nama Lengkap" value={nama_lengkap} />
              <DetailRow label="Nomor Order" value={orderId} />
              <DetailRow label="Status Transaksi" value={transactionStatus} />

              <View style={styles.amountContainer}>
                <Text style={styles.amountLabel}>Total Pembayaran</Text>
                <Text style={styles.amountValue}>Rp {grossAmount}</Text>
              </View>
            </View>
          </View>
          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.homeButton} onPress={handleGoHome}>
              <LinearGradient
                colors={["#4facfe", "#00f2fe"]}
                style={styles.gradientButton}
              >
                <Text style={styles.homeButtonText}> Lanjutkan</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          <Text style={styles.footerNote}>
            Bukti transaksi telah berhasil
          </Text>
        </View>
      </ScrollView>
    </LinearGradient>
  );
};

const DetailRow = ({ label, value }: DetailRowProps) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={styles.detailValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    paddingTop: 60,
  },
  animationContainer: {
    alignItems: "center",
    marginBottom: 30,
    position: "relative",
  },
  successCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#4CAF50",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#4CAF50",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 10,
    zIndex: 3,
  },
  successIcon: {
    fontSize: 50,
    color: "#fff",
    fontWeight: "bold",
  },
  successRipple: {
    position: "absolute",
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 2,
    borderColor: "#4CAF50",
    opacity: 0.3,
    zIndex: 2,
  },
  successRipple2: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 1,
    borderColor: "#4CAF50",
    opacity: 0.2,
    zIndex: 1,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 25,
    padding: 30,
    width: "100%",
    maxWidth: 400,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 15,
  },
  successTitle: {
    fontSize: 32,
    fontWeight: "800",
    color: "#2E7D32",
    marginBottom: 15,
    textAlign: "center",
    letterSpacing: 0.5,
  },
  message: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    marginBottom: 25,
    lineHeight: 24,
    paddingHorizontal: 10,
  },
  statusBadge: {
    backgroundColor: "#E8F5E8",
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: "#4CAF50",
  },
  statusText: {
    color: "#2E7D32",
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 1,
  },
  detailsContainer: {
    width: "100%",
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#333",
    marginBottom: 15,
    textAlign: "center",
  },
  detailCard: {
    backgroundColor: "#f8f9fa",
    borderRadius: 15,
    padding: 20,
    borderWidth: 1,
    borderColor: "#e9ecef",
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e9ecef",
  },
  detailLabel: {
    fontSize: 14,
    color: "#6c757d",
    fontWeight: "500",
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    color: "#495057",
    fontWeight: "600",
    flex: 1,
    textAlign: "right",
  },
  amountContainer: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 2,
    borderTopColor: "#4CAF50",
    alignItems: "center",
  },
  amountLabel: {
    fontSize: 16,
    color: "#666",
    fontWeight: "500",
    marginBottom: 5,
  },
  amountValue: {
    fontSize: 24,
    fontWeight: "800",
    color: "#4CAF50",
    letterSpacing: 0.5,
  },
  buttonContainer: {
    width: "100%",
    gap: 15,
  },
  downloadButton: {
    backgroundColor: "#f8f9fa",
    paddingVertical: 15,
    paddingHorizontal: 25,
    borderRadius: 15,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#6c757d",
  },
  downloadButtonText: {
    color: "#495057",
    fontSize: 16,
    fontWeight: "600",
  },
  homeButton: {
    borderRadius: 15,
    overflow: "hidden",
  },
  gradientButton: {
    paddingVertical: 18,
    paddingHorizontal: 25,
    alignItems: "center",
    justifyContent: "center",
  },
  homeButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  footerNote: {
    fontSize: 12,
    color: "#999",
    textAlign: "center",
    marginTop: 20,
    fontStyle: "italic",
  },
});
export default bayarDaftarSucces;
