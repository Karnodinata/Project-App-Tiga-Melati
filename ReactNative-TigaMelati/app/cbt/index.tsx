// app/cbt/index.tsx

import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { supabase } from "../../constants/supabase"; // <-- Sesuaikan path jika perlu

// Interface untuk mendefinisikan tipe data tes
interface CbtTest {
  id_cbt: number;
  nama_cbt: string;
  jenis_cbt: string;
  durasi_menit: number;
}

export default function TestListScreen() {
  const [tests, setTests] = useState<CbtTest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTests = async () => {
      setLoading(true);
      const { data, error } = await supabase.from("tb_cbt").select("*");

      if (error) {
        console.error("Error fetching tests:", error);
        alert("Gagal memuat daftar tes.");
      } else {
        setTests(data as CbtTest[]);
      }
      setLoading(false);
    };

    fetchTests();
  }, []);

  if (loading) {
    return (
      <ActivityIndicator style={styles.centered} size="large" color="#007bff" />
    );
  }

  const renderItem = ({ item }: { item: CbtTest }) => (
    <TouchableOpacity
      style={styles.itemContainer}
      onPress={() =>
        router.push(`/cbt/${item.id_cbt}?durasi_menit=${item.durasi_menit}`)
      }
    >
      <Text style={styles.itemTitle}>{item.nama_cbt}</Text>
      <Text style={styles.itemSubtitle}>Jenis: {item.jenis_cbt}</Text>
      <Text style={styles.itemSubtitle}>Durasi: {item.durasi_menit} menit</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={tests}
        renderItem={renderItem}
        keyExtractor={(item) => item.id_cbt.toString()}
        contentContainerStyle={{ padding: 10 }}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            Tidak ada tes yang tersedia saat ini.
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  container: { flex: 1, backgroundColor: "#f0f0f0" },
  itemContainer: {
    backgroundColor: "white",
    padding: 20,
    marginVertical: 8,
    marginHorizontal: 10,
    borderRadius: 10,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  itemTitle: { fontSize: 18, fontWeight: "bold", color: "#333" },
  itemSubtitle: { fontSize: 14, color: "gray", marginTop: 4 },
  emptyText: {
    textAlign: "center",
    marginTop: 50,
    fontSize: 16,
    color: "gray",
  },
});
