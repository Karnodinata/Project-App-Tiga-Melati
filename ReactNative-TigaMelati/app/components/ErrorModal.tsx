// app/components/ErrorModal.tsx
import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";

interface ErrorModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  message: string;
  iconName?: keyof typeof Ionicons.glyphMap;
  type?: "error" | "warning" | "info" | "success";
}

const ErrorModal: React.FC<ErrorModalProps> = ({
  visible,
  onClose,
  title,
  message,
  iconName,
  type = "error",
}) => {
  // Dynamic styling based on type
  const getTypeConfig = () => {
    switch (type) {
      case "error":
        return {
          iconName: iconName || "close-circle",
          iconColor: "#FF3B30",
          accentColor: "#FF3B30",
          title: title || "Terjadi Kesalahan",
          backgroundColor: "#FFF5F5",
        };
      case "warning":
        return {
          iconName: iconName || "warning",
          iconColor: "#FF9500",
          accentColor: "#FF9500",
          title: title || "Peringatan",
          backgroundColor: "#FFFBF0",
        };
      case "info":
        return {
          iconName: iconName || "information-circle",
          iconColor: "#007AFF",
          accentColor: "#007AFF",
          title: title || "Informasi",
          backgroundColor: "#F0F8FF",
        };
      case "success":
        return {
          iconName: iconName || "checkmark-circle",
          iconColor: "#34C759",
          accentColor: "#34C759",
          title: title || "Berhasil",
          backgroundColor: "#F0FFF4",
        };
      default:
        return {
          iconName: "close-circle",
          iconColor: "#FF3B30",
          accentColor: "#FF3B30",
          title: "Terjadi Kesalahan",
          backgroundColor: "#FFF5F5",
        };
    }
  };

  const config = getTypeConfig();

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.modalOverlay}>
        <BlurView intensity={20} style={styles.blurOverlay}>
          <View style={styles.modalContainer}>
            <View
              style={[
                styles.modalContent,
                { backgroundColor: config.backgroundColor },
              ]}
            >
              {/* Close button */}
              <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>

              {/* Icon */}
              <View
                style={[
                  styles.iconContainer,
                  { backgroundColor: config.accentColor + "20" },
                ]}
              >
                <Ionicons
                  name={config.iconName}
                  size={48}
                  color={config.iconColor}
                />
              </View>

              {/* Content */}
              <View style={styles.contentContainer}>
                <Text style={styles.modalTitle}>{config.title}</Text>
                <Text style={styles.modalMessage}>{message}</Text>
              </View>

              {/* Action Button */}
              <TouchableOpacity
                style={[
                  styles.actionButton,
                  { backgroundColor: config.accentColor },
                ]}
                onPress={onClose}
                activeOpacity={0.8}
              >
                <Text style={styles.actionButtonText}>Mengerti</Text>
              </TouchableOpacity>
            </View>
          </View>
        </BlurView>
      </View>
    </Modal>
  );
};

const { width, height } = Dimensions.get("window");

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  blurOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    width: width * 0.85,
    maxWidth: 400,
  },
  modalContent: {
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  closeButton: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0, 0, 0, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 16,
  },
  contentContainer: {
    alignItems: "center",
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1A1A1A",
    textAlign: "center",
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  modalMessage: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    lineHeight: 24,
    paddingHorizontal: 8,
  },
  actionButton: {
    width: "100%",
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  actionButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: -0.3,
  },
});

export default ErrorModal;
