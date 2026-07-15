import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  SafeAreaView,
} from "react-native";
import { useState, useEffect } from "react";
import { useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import {
  ArrowLeft,
  History,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Calendar,
} from "lucide-react-native";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";

type Kelas = { id: number; name: string; subject: string };
type DataRiwayat = { id: number; name: string; status: string | null };

export default function RiwayatHarian() {
  const router = useRouter();
  const db = useSQLiteContext();

  const [classes, setClasses] = useState<Kelas[]>([]);
  const [selectedClass, setSelectedClass] = useState<Kelas | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [riwayatData, setRiwayatData] = useState<DataRiwayat[]>([]);
  const [showDatePicker, setShowDatePicker] = useState(false);

  useEffect(() => {
    const loadClasses = async () => {
      const result = await db.getAllAsync<Kelas>(
        "SELECT * FROM classes ORDER BY id DESC",
      );
      setClasses(result);
    };
    loadClasses();
  }, []);

  const loadRiwayat = async (kelasId: number, tanggal: Date) => {
    const dateString = tanggal.toISOString().split("T")[0];
    const query = `
      SELECT s.id, s.name, a.status 
      FROM students s
      LEFT JOIN attendance a ON s.id = a.student_id AND a.date = ?
      WHERE s.class_id = ?
      ORDER BY s.name ASC
    `;
    const result = await db.getAllAsync<DataRiwayat>(query, [
      dateString,
      kelasId,
    ]);
    setRiwayatData(result);
  };

  const handlePilihKelas = (kelas: Kelas) => {
    setSelectedClass(kelas);
    loadRiwayat(kelas.id, selectedDate);
  };

  const gantiHari = (arah: number) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + arah);
    setSelectedDate(newDate);
    if (selectedClass) loadRiwayat(selectedClass.id, newDate);
  };

  const displayDate = selectedDate.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const getStatusColor = (status: string | null) => {
    switch (status) {
      case "Hadir":
        return "text-green-600";
      case "Izin":
        return "text-yellow-600";
      case "Sakit":
        return "text-orange-600";
      case "Alpha":
        return "text-red-600";
      default:
        return "text-gray-400";
    }
  };

  if (!selectedClass) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50">
        <View className="flex-row items-center p-4 bg-white border-b border-gray-200">
          <TouchableOpacity onPress={() => router.back()} className="p-2 mr-2">
            <ArrowLeft size={28} />
          </TouchableOpacity>
          <Text className="text-2xl font-bold">Riwayat Harian</Text>
        </View>
        <FlatList
          data={classes}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              className="bg-white p-6 rounded-2xl mb-4 border border-gray-200 flex-row justify-between items-center"
              onPress={() => handlePilihKelas(item)}
            >
              <View>
                <Text className="text-xl font-bold">{item.name}</Text>
                <Text className="text-blue-600 font-semibold">
                  {item.subject}
                </Text>
              </View>
              <History size={28} color="#2563EB" />
            </TouchableOpacity>
          )}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="flex-row items-center p-4 bg-white border-b border-gray-200">
        <TouchableOpacity
          onPress={() => setSelectedClass(null)}
          className="p-2 mr-2"
        >
          <ArrowLeft size={28} />
        </TouchableOpacity>
        <Text className="text-xl font-bold">{selectedClass.name}</Text>
      </View>

      <View className="flex-row items-center justify-between p-4 bg-white mb-4 shadow-sm">
        <TouchableOpacity
          className="p-3 bg-blue-50 rounded-xl"
          onPress={() => gantiHari(-1)}
        >
          <ChevronLeft size={32} color="#2563EB" />
        </TouchableOpacity>
        <TouchableOpacity
          className="items-center"
          onPress={() => setShowDatePicker(true)}
        >
          <Text className="text-gray-500 font-bold">Tanggal</Text>
          <Text className="text-lg font-bold">{displayDate}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          className="p-3 bg-blue-50 rounded-xl"
          onPress={() => gantiHari(1)}
        >
          <ChevronRight size={32} color="#2563EB" />
        </TouchableOpacity>
      </View>

      {showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          onChange={(e: DateTimePickerEvent, d?: Date) => {
            setShowDatePicker(false);
            if (d) {
              setSelectedDate(d);
              loadRiwayat(selectedClass.id, d);
            }
          }}
        />
      )}

      <FlatList
        data={riwayatData}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item, index }) => (
          <View className="bg-white p-5 rounded-2xl mb-3 flex-row justify-between items-center border border-gray-100">
            <Text className="text-lg font-bold flex-1">
              {index + 1}. {item.name}
            </Text>
            <View className="bg-gray-50 px-4 py-2 rounded-lg">
              <Text className={`font-bold ${getStatusColor(item.status)}`}>
                {item.status || "Belum"}
              </Text>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}
