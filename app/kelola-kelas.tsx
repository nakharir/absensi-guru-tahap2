import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Modal,
  TextInput,
  Alert,
  ScrollView,
} from "react-native";
import { useState, useEffect } from "react";
import { useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, Plus, Trash2, Users, BookOpen } from "lucide-react-native";

type Kelas = { id: number; name: string; subject: string };

export default function KelolaKelas() {
  const router = useRouter();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();

  const [classes, setClasses] = useState<Kelas[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [namaKelas, setNamaKelas] = useState("");
  const [mapel, setMapel] = useState("");
  const [copyClassId, setCopyClassId] = useState<number | null>(null);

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

  const tambahKelas = async () => {
    if (!namaKelas || !mapel) {
      Alert.alert(
        "Data Tidak Lengkap",
        "Nama kelas dan mata pelajaran wajib diisi!",
      );
      return;
    }

    try {
      const result = await db.runAsync(
        "INSERT INTO classes (name, subject) VALUES (?, ?)",
        [namaKelas, mapel],
      );
      const newClassId = result.lastInsertRowId;

      if (copyClassId !== null) {
        const studentsToCopy = await db.getAllAsync<{ name: string }>(
          "SELECT name FROM students WHERE class_id = ?",
          [copyClassId],
        );

        for (const st of studentsToCopy) {
          await db.runAsync(
            "INSERT INTO students (class_id, name) VALUES (?, ?)",
            [newClassId, st.name],
          );
        }
      }

      setNamaKelas("");
      setMapel("");
      setCopyClassId(null);
      setModalVisible(false);
      loadClasses();

      Alert.alert(
        "Berhasil",
        "Kelas dan Mata Pelajaran baru berhasil ditambahkan!",
      );
    } catch (error) {
      Alert.alert("Gagal", "Terjadi kesalahan saat menyimpan data.");
    }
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
    <View className="flex-1 bg-gray-50" style={{ paddingTop: insets.top }}>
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
            setMapel("");
            setCopyClassId(null);
            setModalVisible(true);
          }}
        >
          <Plus color="white" size={24} />
          <Text className="text-white font-bold text-lg ml-2">
            Tambah Kelas & Mapel Baru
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
              <Text className="text-xl font-bold text-gray-900">
                {item.name}
              </Text>
              <Text className="text-blue-600 font-semibold mb-3">
                {item.subject}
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

            <TouchableOpacity
              className="bg-red-100 p-3 rounded-xl ml-4"
              onPress={() => hapusKelas(item.id)}
            >
              <Trash2 size={24} color="#DC2626" />
            </TouchableOpacity>
          </View>
        )}
      />

      <Modal visible={modalVisible} transparent animationType="fade">
        <View className="flex-1 bg-black/50 justify-center p-4">
          <View className="bg-white p-6 rounded-3xl shadow-lg">
            <View className="flex-row items-center mb-4">
              <BookOpen size={28} color="#2563EB" />
              <Text className="text-2xl font-bold ml-2">Tambah Mapel Baru</Text>
            </View>

            <Text className="text-gray-600 mb-1 font-medium">
              Nama Kelas (Contoh: X RPL 1)
            </Text>
            <TextInput
              className="bg-gray-50 border border-gray-300 p-4 rounded-xl mb-4 text-lg"
              placeholder="Masukkan nama kelas"
              value={namaKelas}
              onChangeText={setNamaKelas}
            />

            <Text className="text-gray-600 mb-1 font-medium">
              Mata Pelajaran (Contoh: Matematika)
            </Text>
            <TextInput
              className="bg-gray-50 border border-gray-300 p-4 rounded-xl mb-4 text-lg"
              placeholder="Masukkan mapel"
              value={mapel}
              onChangeText={setMapel}
            />

            <Text className="text-gray-600 mb-2 font-bold">
              Salin Siswa Dari: (Opsional)
            </Text>
            <Text className="text-gray-400 text-sm mb-2">
              Pilih kelas di bawah ini agar tidak perlu mengetik nama siswa
              lagi.
            </Text>

            <View className="h-14 mb-6">
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="flex-row"
              >
                <TouchableOpacity
                  onPress={() => setCopyClassId(null)}
                  className={`px-4 justify-center rounded-xl border mr-2 ${copyClassId === null ? "bg-blue-600 border-blue-600" : "bg-gray-100 border-gray-300"}`}
                >
                  <Text
                    className={
                      copyClassId === null
                        ? "text-white font-bold"
                        : "text-gray-600 font-medium"
                    }
                  >
                    Kosong (Baru)
                  </Text>
                </TouchableOpacity>

                {classes.map((kls) => (
                  <TouchableOpacity
                    key={kls.id}
                    onPress={() => {
                      setCopyClassId(kls.id);
                      setNamaKelas(kls.name);
                    }}
                    className={`px-4 justify-center rounded-xl border mr-2 ${copyClassId === kls.id ? "bg-blue-600 border-blue-600" : "bg-gray-100 border-gray-300"}`}
                  >
                    <Text
                      className={
                        copyClassId === kls.id
                          ? "text-white font-bold"
                          : "text-gray-600 font-medium"
                      }
                    >
                      {kls.name} ({kls.subject})
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View className="flex-row justify-end space-x-3 gap-3">
              <TouchableOpacity
                className="bg-gray-200 py-3 px-6 rounded-xl"
                onPress={() => setModalVisible(false)}
              >
                <Text className="font-bold text-gray-700">Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="bg-blue-600 py-3 px-6 rounded-xl flex-1 items-center"
                onPress={tambahKelas}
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
