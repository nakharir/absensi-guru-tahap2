import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Modal,
  Alert,
} from "react-native";
import { useState, useEffect } from "react";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, UserPlus, Trash2, Edit3, Users } from "lucide-react-native";

// Definisi tipe data Siswa
type Siswa = {
  id: number;
  class_id: number;
  name: string;
};

export default function KelolaSiswa() {
  const router = useRouter();
  const db = useSQLiteContext();

  // Mengambil parameter classId dan className dari halaman sebelumnya
  const { classId, className } = useLocalSearchParams();
  const classIdNumber = Number(classId);

  const [students, setStudents] = useState<Siswa[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [namaSiswa, setNamaSiswa] = useState("");
  const [editSiswaId, setEditSiswaId] = useState<number | null>(null);

  // Fungsi mengambil data siswa berdasarkan class_id
  const fetchStudents = async () => {
    try {
      const result = await db.getAllAsync<Siswa>(
        "SELECT * FROM students WHERE class_id = ? ORDER BY name ASC",
        [classIdNumber],
      );
      setStudents(result);
    } catch (error) {
      console.error("Gagal memuat data siswa:", error);
    }
  };

  useEffect(() => {
    if (classIdNumber) {
      fetchStudents();
    }
  }, [classIdNumber]);

  // Fungsi untuk menyimpan siswa (Baru / Edit)
  const handleSimpan = async () => {
    if (!namaSiswa.trim()) {
      Alert.alert("Perhatian", "Nama siswa tidak boleh kosong!");
      return;
    }

    try {
      if (editSiswaId) {
        // Mode Edit
        await db.runAsync("UPDATE students SET name = ? WHERE id = ?", [
          namaSiswa,
          editSiswaId,
        ]);
      } else {
        // Mode Tambah Baru
        await db.runAsync(
          "INSERT INTO students (class_id, name) VALUES (?, ?)",
          [classIdNumber, namaSiswa],
        );
      }

      tutupModal();
      fetchStudents(); // Refresh daftar siswa
    } catch (error) {
      Alert.alert("Error", "Gagal menyimpan data siswa");
    }
  };

  // Fungsi untuk menghapus siswa
  const handleHapus = (id: number, name: string) => {
    Alert.alert("Hapus Siswa", `Apakah Anda yakin ingin menghapus ${name}?`, [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: async () => {
          try {
            await db.runAsync("DELETE FROM students WHERE id = ?", [id]);
            fetchStudents(); // Refresh daftar siswa
          } catch (error) {
            Alert.alert("Error", "Gagal menghapus siswa");
          }
        },
      },
    ]);
  };

  // Fungsi untuk membuka modal dalam mode Edit
  const bukaModalEdit = (siswa: Siswa) => {
    setNamaSiswa(siswa.name);
    setEditSiswaId(siswa.id);
    setModalVisible(true);
  };

  // Fungsi untuk mereset dan menutup modal
  const tutupModal = () => {
    setNamaSiswa("");
    setEditSiswaId(null);
    setModalVisible(false);
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header */}
      <View className="flex-row items-center p-4 border-b border-border bg-card">
        <TouchableOpacity
          onPress={() => router.back()}
          className="p-2 mr-2 bg-background rounded-full"
        >
          <ArrowLeft size={28} color="#111827" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-xl font-bold text-text">Daftar Siswa</Text>
          <Text className="text-base text-primary font-semibold">
            Kelas {className}
          </Text>
        </View>
      </View>

      {/* Daftar Siswa */}
      <FlatList
        data={students}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        ListEmptyComponent={() => (
          <View className="items-center justify-center mt-20">
            <Users size={64} color="#9CA3AF" />
            <Text className="text-lg text-gray-500 mt-4 text-center">
              Belum ada siswa di kelas ini.
            </Text>
          </View>
        )}
        renderItem={({ item, index }) => (
          <View className="bg-card p-4 rounded-2xl mb-3 flex-row items-center justify-between shadow-sm border border-border">
            <View className="flex-row flex-1 items-center mr-2">
              <View className="w-10 h-10 bg-blue-50 rounded-full items-center justify-center mr-3">
                <Text className="text-primary font-bold">{index + 1}</Text>
              </View>
              <Text
                className="text-xl font-bold text-text flex-1"
                numberOfLines={2}
              >
                {item.name}
              </Text>
            </View>

            <View className="flex-row items-center">
              <TouchableOpacity
                onPress={() => bukaModalEdit(item)}
                className="p-3 bg-yellow-50 rounded-xl mr-2"
              >
                <Edit3 size={24} color="#F59E0B" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleHapus(item.id, item.name)}
                className="p-3 bg-red-100 rounded-xl"
              >
                <Trash2 size={24} color="#EF4444" />
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      {/* Tombol Tambah Siswa */}
      <View className="absolute bottom-6 left-4 right-4">
        <TouchableOpacity
          className="bg-primary h-[64px] rounded-2xl flex-row items-center justify-center shadow-lg"
          onPress={() => setModalVisible(true)}
          activeOpacity={0.8}
        >
          <UserPlus size={32} color="#FFFFFF" className="mr-2" />
          <Text className="text-white text-xl font-bold">Tambah Siswa</Text>
        </TouchableOpacity>
      </View>

      {/* Modal / Pop-up Tambah & Edit Siswa */}
      <Modal visible={modalVisible} transparent={true} animationType="fade">
        <View className="flex-1 bg-black/50 justify-center p-4">
          <View className="bg-card p-6 rounded-3xl shadow-xl">
            <Text className="text-2xl font-bold text-text mb-6">
              {editSiswaId ? "Edit Nama Siswa" : "Tambah Siswa Baru"}
            </Text>

            <Text className="text-base font-bold text-text mb-2">
              Nama Lengkap
            </Text>
            <TextInput
              className="bg-background border border-border rounded-xl px-4 min-h-[56px] text-lg text-text mb-8"
              placeholder="Masukkan nama siswa..."
              value={namaSiswa}
              onChangeText={setNamaSiswa}
              autoFocus={true}
            />

            <View className="flex-row gap-3">
              <TouchableOpacity
                className="flex-1 bg-background border border-border h-[56px] rounded-xl items-center justify-center"
                onPress={tutupModal}
              >
                <Text className="text-text text-lg font-bold">Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="flex-1 bg-primary h-[56px] rounded-xl items-center justify-center"
                onPress={handleSimpan}
              >
                <Text className="text-white text-lg font-bold">Simpan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
