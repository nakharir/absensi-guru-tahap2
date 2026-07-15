import { View, Text, TouchableOpacity, FlatList, Alert } from "react-native";
import { useState, useCallback } from "react";
import { useFocusEffect, useRouter } from "expo-router"; // Tambah useRouter
import { useSQLiteContext } from "expo-sqlite";
import { useSafeAreaInsets } from "react-native-safe-area-context"; // Ganti SafeAreaView
import {
  ArrowLeft,
  CheckCircle,
  Save,
  BookOpen,
  Users,
} from "lucide-react-native";

type Kelas = { id: number; name: string; subject: string };
type Siswa = { id: number; class_id: number; name: string };
type StatusAbsen = "Hadir" | "Izin" | "Sakit" | "Alpha";

export default function Absensi() {
  const db = useSQLiteContext();
  const router = useRouter(); // Inisialisasi router
  const insets = useSafeAreaInsets(); // Untuk menghitung area poni & navigasi HP

  const [classes, setClasses] = useState<Kelas[]>([]);
  const [selectedClass, setSelectedClass] = useState<Kelas | null>(null);

  const [students, setStudents] = useState<Siswa[]>([]);
  const [attendanceData, setAttendanceData] = useState<
    Record<number, StatusAbsen>
  >({});

  const todayDate = new Date().toISOString().split("T")[0];
  const displayDate = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  useFocusEffect(
    useCallback(() => {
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
      loadClasses();
    }, []),
  );

  const handlePilihKelas = async (kelas: Kelas) => {
    try {
      const resultSiswa = await db.getAllAsync<Siswa>(
        "SELECT * FROM students WHERE class_id = ? ORDER BY name ASC",
        [kelas.id],
      );

      if (resultSiswa.length === 0) {
        Alert.alert(
          "Info",
          "Belum ada siswa di kelas ini. Silakan tambah siswa di menu Kelola Kelas.",
        );
        return;
      }

      const resultAbsen = await db.getAllAsync<{
        student_id: number;
        status: string;
      }>(
        "SELECT student_id, status FROM attendance WHERE class_id = ? AND date = ?",
        [kelas.id, todayDate],
      );

      const existingData: Record<number, StatusAbsen> = {};
      resultAbsen.forEach((item) => {
        existingData[item.student_id] = item.status as StatusAbsen;
      });

      setStudents(resultSiswa);
      setAttendanceData(existingData);
      setSelectedClass(kelas);
    } catch (error) {
      Alert.alert("Error", "Gagal memuat data siswa");
    }
  };

  const handleSemuaHadir = () => {
    const newData: Record<number, StatusAbsen> = {};
    students.forEach((s) => {
      newData[s.id] = "Hadir";
    });
    setAttendanceData(newData);
  };

  const updateStatus = (studentId: number, status: StatusAbsen) => {
    setAttendanceData((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleSimpanAbsensi = async () => {
    const unrecorded = students.filter((s) => !attendanceData[s.id]);
    if (unrecorded.length > 0) {
      Alert.alert(
        "Perhatian",
        `Masih ada ${unrecorded.length} siswa yang belum diabsen!`,
      );
      return;
    }

    try {
      await db.runAsync(
        "DELETE FROM attendance WHERE class_id = ? AND date = ?",
        [selectedClass!.id, todayDate],
      );

      const statement = await db.prepareAsync(
        "INSERT INTO attendance (student_id, class_id, date, status) VALUES (?, ?, ?, ?)",
      );
      for (const siswa of students) {
        await statement.executeAsync([
          siswa.id,
          selectedClass!.id,
          todayDate,
          attendanceData[siswa.id],
        ]);
      }
      await statement.finalizeAsync();

      Alert.alert("Berhasil", "Data absensi hari ini berhasil disimpan!", [
        { text: "OK", onPress: () => setSelectedClass(null) },
      ]);
    } catch (error) {
      Alert.alert("Error", "Gagal menyimpan absensi");
      console.error(error);
    }
  };

  // --- TAMPILAN 1: DAFTAR KELAS ---
  if (!selectedClass) {
    return (
      // Gunakan View biasa dengan insets agar atas dan bawahnya responsif terhadap layar HP
      <View
        className="flex-1 bg-background"
        style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
      >
        <View className="flex-row items-center p-5 border-b border-border bg-card">
          {/* Tombol Kembali ke Dashboard */}
          <TouchableOpacity
            onPress={() => router.back()}
            className="p-2 mr-4 bg-gray-100 rounded-full"
          >
            <ArrowLeft size={24} color="#111827" />
          </TouchableOpacity>
          <View>
            <Text className="text-2xl font-bold text-text">Pilih Kelas</Text>
            <Text className="text-base text-gray-500 mt-1">
              Untuk absensi hari ini
            </Text>
          </View>
        </View>

        <FlatList
          data={classes}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ padding: 16 }}
          ListEmptyComponent={() => (
            <View className="items-center justify-center mt-20">
              <BookOpen size={64} color="#9CA3AF" />
              <Text className="text-lg text-gray-500 mt-4 text-center">
                Belum ada kelas.
              </Text>
            </View>
          )}
          renderItem={({ item }) => (
            <TouchableOpacity
              className="bg-card p-6 rounded-2xl mb-4 shadow-sm border border-border flex-row items-center justify-between"
              onPress={() => handlePilihKelas(item)}
              activeOpacity={0.7}
            >
              <View>
                <Text className="text-2xl font-bold text-text mb-1">
                  {item.name}
                </Text>
                <Text className="text-lg text-primary font-semibold">
                  {item.subject}
                </Text>
              </View>
              <Users size={32} color="#2563EB" />
            </TouchableOpacity>
          )}
        />
      </View>
    );
  }

  // --- TAMPILAN 2: DAFTAR ABSENSI ---
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center p-4 border-b border-border bg-card">
        {/* Tombol Kembali ke Pemilihan Kelas */}
        <TouchableOpacity
          onPress={() => setSelectedClass(null)}
          className="p-2 mr-3 bg-gray-100 rounded-full"
        >
          <ArrowLeft size={24} color="#111827" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-xl font-bold text-text">
            {selectedClass.name}
          </Text>
          <Text className="text-sm text-primary font-bold">{displayDate}</Text>
        </View>
      </View>

      <View className="p-4 bg-background">
        <TouchableOpacity
          className="bg-success h-[56px] rounded-xl flex-row items-center justify-center shadow-sm"
          onPress={handleSemuaHadir}
          activeOpacity={0.8}
        >
          <CheckCircle size={28} color="#FFFFFF" className="mr-2" />
          <Text className="text-white text-xl font-bold">Set Semua Hadir</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={students}
        keyExtractor={(item) => item.id.toString()}
        // Tambahkan paddingBottom ekstra agar list tidak tertutup tombol simpan yang melayang
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: insets.bottom + 120,
        }}
        renderItem={({ item, index }) => {
          const status = attendanceData[item.id];
          return (
            <View className="bg-card p-4 rounded-2xl mb-4 shadow-sm border border-border">
              <Text className="text-xl font-bold text-text mb-4">
                {index + 1}. {item.name}
              </Text>

              <View className="flex-row justify-between">
                <TouchableOpacity
                  onPress={() => updateStatus(item.id, "Hadir")}
                  className={`flex-1 h-[56px] rounded-xl items-center justify-center border-2 mr-1 
                    ${status === "Hadir" ? "bg-success border-success" : "bg-transparent border-gray-200"}`}
                >
                  <Text
                    className={`text-lg font-bold ${status === "Hadir" ? "text-white" : "text-gray-500"}`}
                  >
                    Hadir
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => updateStatus(item.id, "Izin")}
                  className={`flex-1 h-[56px] rounded-xl items-center justify-center border-2 mx-1 
                    ${status === "Izin" ? "bg-warning border-warning" : "bg-transparent border-gray-200"}`}
                >
                  <Text
                    className={`text-lg font-bold ${status === "Izin" ? "text-white" : "text-gray-500"}`}
                  >
                    Izin
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => updateStatus(item.id, "Sakit")}
                  className={`flex-1 h-[56px] rounded-xl items-center justify-center border-2 mx-1 
                    ${status === "Sakit" ? "bg-orange-500 border-orange-500" : "bg-transparent border-gray-200"}`}
                >
                  <Text
                    className={`text-lg font-bold ${status === "Sakit" ? "text-white" : "text-gray-500"}`}
                  >
                    Sakit
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => updateStatus(item.id, "Alpha")}
                  className={`flex-1 h-[56px] rounded-xl items-center justify-center border-2 ml-1 
                    ${status === "Alpha" ? "bg-danger border-danger" : "bg-transparent border-gray-200"}`}
                >
                  <Text
                    className={`text-lg font-bold ${status === "Alpha" ? "text-white" : "text-gray-500"}`}
                  >
                    Alpha
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
      />

      {/* Tombol Simpan Absensi (Melayang) dengan posisi dinamis */}
      <View
        className="absolute left-4 right-4 bg-transparent"
        style={{ bottom: Math.max(insets.bottom + 16, 24) }}
      >
        <TouchableOpacity
          className="bg-primary h-[64px] rounded-2xl flex-row items-center justify-center shadow-lg"
          onPress={handleSimpanAbsensi}
          activeOpacity={0.9}
        >
          <Save size={28} color="#FFFFFF" className="mr-2" />
          <Text className="text-white text-xl font-bold">Simpan Absensi</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
