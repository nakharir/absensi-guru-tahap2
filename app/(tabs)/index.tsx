import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useState, useCallback } from "react";
import {
  BookOpen,
  Users,
  ClipboardCheck,
  FileBarChart,
  Settings,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function Dashboard() {
  const router = useRouter();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();

  const [totalKelas, setTotalKelas] = useState(0);
  const [totalSiswa, setTotalSiswa] = useState(0);

  const NAMA_BULAN = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];

  const NAMA_HARI = [
    "Minggu",
    "Senin",
    "Selasa",
    "Rabu",
    "Kamis",
    "Jumat",
    "Sabtu",
  ];

  const today = new Date();
  const tanggalSekarang = `${NAMA_HARI[today.getDay()]}, ${today.getDate()} ${NAMA_BULAN[today.getMonth()]} ${today.getFullYear()}`;

  useFocusEffect(
    useCallback(() => {
      const loadStats = async () => {
        try {
          // 1. Hitung total Mapel/Kelas yang ada
          const resultKelas = await db.getFirstAsync<{ total: number }>(
            "SELECT COUNT(id) as total FROM classes",
          );

          // 2. Hitung total Siswa (Gunakan DISTINCT agar nama yang sama/ter-copy hanya dihitung 1 kali)
          const resultSiswa = await db.getFirstAsync<{ total: number }>(
            "SELECT COUNT(DISTINCT name) as total FROM students",
          );

          setTotalKelas(resultKelas?.total || 0);
          setTotalSiswa(resultSiswa?.total || 0);
        } catch (error) {
          console.error("Gagal memuat statistik:", error);
        }
      };
      loadStats();
    }, []),
  );

  return (
    <ScrollView
      className="flex-1 bg-gray-50"
      contentContainerStyle={{
        paddingTop: insets.top + 16,
        paddingBottom: insets.bottom + 16,
        paddingHorizontal: 16,
      }}
    >
      <View className="bg-white p-5 rounded-2xl mb-6 shadow-sm border border-gray-100">
        <Text className="text-gray-500 text-lg mb-1">Hari ini,</Text>
        <Text className="text-2xl font-bold text-blue-600">
          {tanggalSekarang}
        </Text>
      </View>

      <View className="flex-row justify-between mb-8">
        <View className="bg-white p-6 rounded-2xl w-[48%] items-center shadow-sm border border-gray-100">
          <BookOpen size={40} color="#2563EB" />
          <Text className="text-2xl font-bold mt-2">{totalKelas}</Text>
          <Text className="text-gray-500 font-medium">Kelas / Mapel</Text>
        </View>
        <View className="bg-white p-6 rounded-2xl w-[48%] items-center shadow-sm border border-gray-100">
          <Users size={40} color="#2563EB" />
          <Text className="text-2xl font-bold mt-2">{totalSiswa}</Text>
          <Text className="text-gray-500 font-medium">Total Siswa</Text>
        </View>
      </View>

      <Text className="text-xl font-bold mb-4 ml-1">Menu Utama</Text>

      <TouchableOpacity
        className="bg-blue-600 p-5 rounded-2xl mb-4 flex-row items-center justify-center shadow-sm"
        onPress={() => router.push("/absensi")}
      >
        <ClipboardCheck color="white" size={28} />
        <Text className="text-white text-xl font-bold ml-3">Mulai Absensi</Text>
      </TouchableOpacity>

      <TouchableOpacity
        className="bg-yellow-500 p-5 rounded-2xl mb-4 flex-row items-center justify-center shadow-sm"
        onPress={() => router.push("/rekap")}
      >
        <FileBarChart color="white" size={28} />
        <Text className="text-white text-xl font-bold ml-3">
          Lihat Rekap Absen
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        className="bg-green-500 p-5 rounded-2xl flex-row items-center justify-center shadow-sm"
        onPress={() => router.push("/kelola-kelas")}
      >
        <Settings color="white" size={28} />
        <Text className="text-white text-xl font-bold ml-3">
          Kelola Kelas & Siswa
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
