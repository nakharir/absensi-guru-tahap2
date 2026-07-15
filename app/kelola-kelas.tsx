import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Modal,
  TextInput,
  Alert,
} from "react-native";
import { useState, useEffect } from "react";
import { useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Users,
  BookOpen,
  Edit3,
} from "lucide-react-native";

type Kelas = { id: number; name: string; subject: string };

export default function KelolaKelas() {
  const router = useRouter();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();

  const [classes, setClasses] = useState<Kelas[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [namaKelas, setNamaKelas] = useState("");
  const [editClassId, setEditClassId] = useState<number | null>(null);

  const loadClasses = async () => {
    try {
      const result = await db.getAllAsync<Kelas>(
        "SELECT * FROM classes ORDER BY id DESC",
      );
      setClasses(result);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  const handleSimpanKelas = async () => {
    if (!namaKelas.trim()) {
      Alert.alert("Data Tidak Lengkap", "Nama kelas wajib diisi!");
      return;
    }

    try {
      if (editClassId !== null) {
        // Mode Edit Kelas
        await db.runAsync("UPDATE classes SET name = ? WHERE id = ?", [
          namaKelas,
          editClassId,
        ]);
        Alert.alert("Berhasil", "Nama kelas berhasil diperbarui!");
      } else {
        // Mode Tambah Baru
        await db.runAsync(
          "INSERT INTO classes (name, subject) VALUES (?, ?)",
          [namaKelas, "-"], // subject diisi '-' secara default karena kolom mapel dihapus
        );
        Alert.alert("Berhasil", "Kelas baru berhasil ditambahkan!");
      }

      setNamaKelas("");
      setEditClassId(null);
      setModalVisible(false);
      loadClasses();
    } catch (error) {
      Alert.alert("Gagal", "Terjadi kesalahan saat menyimpan data.");
    }
  };

  const bukaModalEdit = (kelas: Kelas) => {
    setNamaKelas(kelas.name);
    setEditClassId(kelas.id);
    setModalVisible(true);
  };

  const hapusKelas = (id: number) => {
    Alert.alert(
      "Hapus Kelas",
      "Yakin ingin menghapus kelas ini? Semua data siswa dan absensinya akan ikut terhapus permanen.",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: async () => {
            try {
              await db.runAsync("DELETE FROM classes WHERE id = ?", [id]);
              await db.runAsync("DELETE FROM students WHERE class_id = ?", [
                id,
              ]);
              await db.runAsync("DELETE FROM attendance WHERE class_id = ?", [
                id,
              ]);
              loadClasses();
            } catch (error) {
              Alert.alert("Gagal", "Tidak dapat menghapus kelas.");
            }
          },
        },
      ],
    );
  };

  return (
    <View
      className="flex-1 bg-gray-50"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <View className="flex-row items-center p-4 bg-white border-b border-gray-200 shadow-sm">
        <TouchableOpacity
          onPress={() => router.back()}
          className="p-2 mr-3 bg-gray-100 rounded-full"
        >
          <ArrowLeft size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text className="text-2xl font-bold">Kelola Kelas</Text>
      </View>

      <View className="p-4">
        <TouchableOpacity
          className="bg-blue-600 p-4 rounded-xl flex-row items-center justify-center shadow-sm"
          onPress={() => {
            setNamaKelas("");
            setEditClassId(null);
            setModalVisible(true);
          }}
        >
          <Plus color="white" size={24} />
          <Text className="text-white font-bold text-lg ml-2">
            Tambah Kelas Baru
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={classes}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
        renderItem={({ item }) => (
          <View className="bg-white p-5 rounded-2xl mb-4 border border-gray-200 shadow-sm flex-row justify-between items-center">
            <View className="flex-1">
              <Text className="text-2xl font-bold text-gray-900 mb-3">
                {item.name}
              </Text>

              <TouchableOpacity
                className="bg-green-100 py-2 px-4 rounded-lg flex-row items-center self-start"
                onPress={() =>
                  router.push({
                    pathname: "/kelola-siswa",
                    params: { classId: item.id, className: item.name },
                  })
                }
              >
                <Users size={18} color="#15803d" />
                <Text className="text-green-700 font-bold ml-2">
                  Kelola Siswa
                </Text>
              </TouchableOpacity>
            </View>

            <View className="flex-row items-center">
              <TouchableOpacity
                className="bg-yellow-50 p-3 rounded-xl ml-2 border border-yellow-200"
                onPress={() => bukaModalEdit(item)}
              >
                <Edit3 size={22} color="#D97706" />
              </TouchableOpacity>
              <TouchableOpacity
                className="bg-red-100 p-3 rounded-xl ml-2"
                onPress={() => hapusKelas(item.id)}
              >
                <Trash2 size={22} color="#DC2626" />
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      <Modal visible={modalVisible} transparent animationType="fade">
        <View className="flex-1 bg-black/50 justify-center p-4">
          <View className="bg-white p-6 rounded-3xl shadow-lg">
            <View className="flex-row items-center mb-6">
              <BookOpen size={28} color="#2563EB" />
              <Text className="text-2xl font-bold ml-2">
                {editClassId ? "Edit Nama Kelas" : "Tambah Kelas Baru"}
              </Text>
            </View>

            <Text className="text-gray-600 mb-2 font-medium">
              Nama Kelas (Contoh: X RPL 1)
            </Text>
            <TextInput
              className="bg-gray-50 border border-gray-300 p-4 rounded-xl mb-6 text-lg"
              placeholder="Masukkan nama kelas"
              value={namaKelas}
              onChangeText={setNamaKelas}
              autoFocus={true}
            />

            <View className="flex-row justify-end space-x-3 gap-3">
              <TouchableOpacity
                className="bg-gray-200 py-3 px-6 rounded-xl"
                onPress={() => setModalVisible(false)}
              >
                <Text className="font-bold text-gray-700">Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="bg-blue-600 py-3 px-6 rounded-xl flex-1 items-center"
                onPress={handleSimpanKelas}
              >
                <Text className="text-white font-bold">Simpan Kelas</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
