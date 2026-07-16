import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Modal,
  ScrollView,
  Alert,
} from "react-native";
import { useState, useCallback } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Calendar,
  FileText,
  ChevronDown,
  Download,
} from "lucide-react-native";
import * as Sharing from "expo-sharing";
import * as FileSystem from "expo-file-system/legacy";
import * as XLSX from "xlsx";

type Kelas = { id: number; name: string; subject: string };
type RekapSiswa = {
  id: number;
  name: string;
  hadir: number;
  izin: number;
  sakit: number;
  alpha: number;
};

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

export default function Rekap() {
  const db = useSQLiteContext();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [classes, setClasses] = useState<Kelas[]>([]);
  const [selectedClass, setSelectedClass] = useState<Kelas | null>(null);

  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth());
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [modalBulanVisible, setModalBulanVisible] = useState(false);

  const [rekapData, setRekapData] = useState<RekapSiswa[]>([]);
  const [totalRingkasan, setTotalRingkasan] = useState({
    hadir: 0,
    izin: 0,
    sakit: 0,
    alpha: 0,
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

  const loadRekapData = async (
    kelasId: number,
    bulan: number,
    tahun: number,
  ) => {
    const bulanStr = (bulan + 1).toString().padStart(2, "0");
    const prefixTanggal = `${tahun}-${bulanStr}-%`;

    try {
      const query = `
        SELECT 
          s.id, 
          s.name,
          SUM(CASE WHEN a.status = 'Hadir' THEN 1 ELSE 0 END) as hadir,
          SUM(CASE WHEN a.status = 'Izin' THEN 1 ELSE 0 END) as izin,
          SUM(CASE WHEN a.status = 'Sakit' THEN 1 ELSE 0 END) as sakit,
          SUM(CASE WHEN a.status = 'Alpha' THEN 1 ELSE 0 END) as alpha
        FROM students s
        LEFT JOIN attendance a ON s.id = a.student_id AND a.date LIKE ?
        WHERE s.class_id = ?
        GROUP BY s.id, s.name
        ORDER BY s.name ASC
      `;
      const result = await db.getAllAsync<RekapSiswa>(query, [
        prefixTanggal,
        kelasId,
      ]);
      setRekapData(result);

      let tHadir = 0,
        tIzin = 0,
        tSakit = 0,
        tAlpha = 0;
      result.forEach((row) => {
        tHadir += row.hadir;
        tIzin += row.izin;
        tSakit += row.sakit;
        tAlpha += row.alpha;
      });
      setTotalRingkasan({
        hadir: tHadir,
        izin: tIzin,
        sakit: tSakit,
        alpha: tAlpha,
      });
    } catch (error) {
      console.error("Gagal memuat rekap:", error);
    }
  };

  const handlePilihKelas = (kelas: Kelas) => {
    setSelectedClass(kelas);
    loadRekapData(kelas.id, selectedMonth, selectedYear);
  };

  const handleGantiBulan = (bulanIndex: number) => {
    setSelectedMonth(bulanIndex);
    setModalBulanVisible(false);
    if (selectedClass) {
      loadRekapData(selectedClass.id, bulanIndex, selectedYear);
    }
  };

  // --- FUNGSI DOWNLOAD FORMAT MURNI .XLSX HORIZONTAL ---
  const handleDownloadExcel = async () => {
    if (rekapData.length === 0) {
      Alert.alert(
        "Info",
        "Tidak ada data absensi untuk diunduh pada bulan ini.",
      );
      return;
    }

    try {
      Alert.alert("Memproses", "Sedang menyusun laporan Excel (.xlsx)...");

      const totalHari = new Date(selectedYear, selectedMonth + 1, 0).getDate();
      const listHari = Array.from({ length: totalHari }, (_, i) => i + 1);
      const bulanStr = (selectedMonth + 1).toString().padStart(2, "0");
      const prefixTanggal = `${selectedYear}-${bulanStr}-%`;

      const detailAbsen = await db.getAllAsync<{
        student_id: number;
        date: string;
        status: string;
      }>(
        "SELECT student_id, date, status FROM attendance WHERE class_id = ? AND date LIKE ?",
        [selectedClass!.id, prefixTanggal],
      );

      // 1. Susun Baris Header 1 (Merged Label)
      const tglSpacers = Array(totalHari - 1).fill("");
      const headerRow1 = [
        "No",
        "Nama Siswa",
        "Tanggal",
        ...tglSpacers,
        "Jumlah",
        "",
        "",
        "",
      ];

      // 2. Susun Baris Header 2 (Tanggal & Inisial)
      const headerRow2 = [
        "",
        "",
        ...listHari.map((d) => `${d}`),
        "H",
        "I",
        "S",
        "A",
      ];

      // 3. Susun Baris Data Siswa
      const barisDataExcel = rekapData.map((siswa, index) => {
        const statusHarian = listHari.map((hari) => {
          const formatTgl = `${selectedYear}-${bulanStr}-${hari.toString().padStart(2, "0")}`;
          const cocok = detailAbsen.find(
            (a) => a.student_id === siswa.id && a.date === formatTgl,
          );

          if (cocok) {
            return cocok.status.charAt(0).toUpperCase();
          }
          return "-";
        });

        return [
          index + 1,
          siswa.name,
          ...statusHarian,
          siswa.hadir,
          siswa.izin,
          siswa.sakit,
          siswa.alpha,
        ];
      });

      const wsData = [headerRow1, headerRow2, ...barisDataExcel];
      const ws = XLSX.utils.aoa_to_sheet(wsData);

      // 4. Pengaturan Merge Cell agar Rapih
      ws["!merges"] = [
        { s: { r: 0, c: 0 }, e: { r: 1, c: 0 } }, // Merge "No" ke bawah
        { s: { r: 0, c: 1 }, e: { r: 1, c: 1 } }, // Merge "Nama Siswa" ke bawah
        { s: { r: 0, c: 2 }, e: { r: 0, c: 2 + totalHari - 1 } }, // Merge "Tanggal" horizontal
        { s: { r: 0, c: 2 + totalHari }, e: { r: 0, c: 2 + totalHari + 3 } }, // Merge "Jumlah" horizontal
      ];

      // 5. Build Workbook murni .xlsx
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Rekap Harian");

      const wbout = XLSX.write(wb, { type: "base64", bookType: "xlsx" });
      const namaBulan = NAMA_BULAN[selectedMonth];
      const fileName = `Rekap_Harian_${selectedClass?.name}_${namaBulan}_${selectedYear}.xlsx`;
      const filePath = FileSystem.cacheDirectory + fileName;

      await FileSystem.writeAsStringAsync(filePath, wbout, {
        encoding: "base64",
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(filePath, {
          mimeType:
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          dialogTitle: "Download Rekap Excel",
        });
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Gagal", "Terjadi kesalahan saat memproses file Excel.");
    }
  };

  // --- TAMPILAN 1: PILIH KELAS ---
  if (!selectedClass) {
    return (
      <View
        className="flex-1 bg-background"
        style={{
          paddingTop: insets?.top || 0,
          paddingBottom: insets?.bottom || 0,
        }}
      >
        <View className="p-5 border-b border-border bg-card flex-row items-center">
          <TouchableOpacity
            onPress={() => router.back()}
            className="p-2 mr-4 bg-gray-100 rounded-full"
          >
            <ArrowLeft size={24} color="#111827" />
          </TouchableOpacity>
          <View>
            <Text className="text-2xl font-bold text-text">Rekap Absensi</Text>
            <Text className="text-base text-gray-500 mt-1">
              Pilih kelas untuk melihat rekap
            </Text>
          </View>
        </View>

        <FlatList
          data={classes}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ padding: 16 }}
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
              <FileText size={32} color="#2563EB" />
            </TouchableOpacity>
          )}
        />
      </View>
    );
  }

  // --- TAMPILAN 2: TABEL REKAP VERTIKAL DI HP ---
  return (
    <View
      className="flex-1 bg-background"
      style={{ paddingTop: insets?.top || 0 }}
    >
      <View className="flex-row items-center p-4 border-b border-border bg-card">
        <TouchableOpacity
          onPress={() => setSelectedClass(null)}
          className="p-2 mr-2 bg-background rounded-full"
        >
          <ArrowLeft size={28} color="#111827" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-xl font-bold text-text">
            {selectedClass.name}
          </Text>
          <Text className="text-sm text-primary font-bold">Rekap Bulanan</Text>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: (insets?.bottom || 0) + 20 }}
      >
        {/* Filter Bulan */}
        <View className="p-4">
          <TouchableOpacity
            className="bg-card border border-border p-4 rounded-xl flex-row justify-between items-center shadow-sm"
            onPress={() => setModalBulanVisible(true)}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center">
              <Calendar size={24} color="#2563EB" className="mr-3" />
              <Text className="text-lg font-bold text-text">
                {NAMA_BULAN[selectedMonth]} {selectedYear}
              </Text>
            </View>
            <ChevronDown size={24} color="#9CA3AF" />
          </TouchableOpacity>
        </View>

        {/* Ringkasan Total Card */}
        <View className="px-4 pb-4 flex-row flex-wrap justify-between">
          <View className="bg-success/10 border border-success p-3 rounded-xl w-[48%] mb-3 items-center">
            <Text className="text-success text-2xl font-bold">
              {totalRingkasan.hadir}
            </Text>
            <Text className="text-success font-bold text-base">
              Total Hadir
            </Text>
          </View>
          <View className="bg-warning/10 border border-warning p-3 rounded-xl w-[48%] mb-3 items-center">
            <Text className="text-warning text-2xl font-bold">
              {totalRingkasan.izin}
            </Text>
            <Text className="text-warning font-bold text-base">Total Izin</Text>
          </View>
          <View className="bg-orange-100 border border-orange-500 p-3 rounded-xl w-[48%] mb-3 items-center">
            <Text className="text-orange-500 text-2xl font-bold">
              {totalRingkasan.sakit}
            </Text>
            <Text className="text-orange-500 font-bold text-base">
              Total Sakit
            </Text>
          </View>
          <View className="bg-danger/10 border border-danger p-3 rounded-xl w-[48%] mb-3 items-center">
            <Text className="text-danger text-2xl font-bold">
              {totalRingkasan.alpha}
            </Text>
            <Text className="text-danger font-bold text-base">Total Alpha</Text>
          </View>

          {/* Tombol Unduh Laporan */}
          <TouchableOpacity
            className="bg-green-600 p-4 rounded-xl w-full flex-row justify-center items-center shadow-sm"
            onPress={handleDownloadExcel}
            activeOpacity={0.8}
          >
            <Download size={24} color="#FFFFFF" className="mr-2" />
            <Text className="text-white font-bold text-lg">Download Excel</Text>
          </TouchableOpacity>
        </View>

        {/* Header Tabel di Aplikasi */}
        <View className="px-4 pt-2 pb-1 flex-row">
          <Text className="flex-1 text-base font-bold text-gray-500">
            Nama Siswa
          </Text>
          <View className="flex-row w-[120px] justify-between pr-2">
            <Text className="text-base font-bold text-success">H</Text>
            <Text className="text-base font-bold text-warning">I</Text>
            <Text className="text-base font-bold text-orange-500">S</Text>
            <Text className="text-base font-bold text-danger">A</Text>
          </View>
        </View>

        {/* List Baris Siswa di Aplikasi */}
        <View className="px-4 pb-10">
          {rekapData.length === 0 ? (
            <Text className="text-center text-gray-500 mt-10 text-lg">
              Tidak ada data absensi di bulan ini.
            </Text>
          ) : (
            rekapData.map((item, index) => (
              <View
                key={item.id}
                className="bg-card p-4 rounded-xl mb-2 flex-row items-center border border-border shadow-sm"
              >
                <Text
                  className="flex-1 text-lg font-bold text-text mr-2"
                  numberOfLines={1}
                >
                  {index + 1}. {item.name}
                </Text>
                <View className="flex-row w-[120px] justify-between">
                  <Text className="text-lg font-bold text-text w-6 text-center">
                    {item.hadir}
                  </Text>
                  <Text className="text-lg font-bold text-text w-6 text-center">
                    {item.izin}
                  </Text>
                  <Text className="text-lg font-bold text-text w-6 text-center">
                    {item.sakit}
                  </Text>
                  <Text className="text-lg font-bold text-text w-6 text-center">
                    {item.alpha}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Modal Pilihan Bulan */}
      <Modal
        visible={modalBulanVisible}
        transparent={true}
        animationType="slide"
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-card rounded-t-3xl p-6 h-[70%]">
            <Text className="text-2xl font-bold text-text mb-6">
              Pilih Bulan
            </Text>
            <ScrollView>
              {NAMA_BULAN.map((bulan, index) => (
                <TouchableOpacity
                  key={index}
                  className={`p-4 border-b border-border ${selectedMonth === index ? "bg-blue-50" : ""}`}
                  onPress={() => handleGantiBulan(index)}
                >
                  <Text
                    className={`text-xl ${selectedMonth === index ? "font-bold text-primary" : "text-text"}`}
                  >
                    {bulan} {selectedYear}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              className="mt-4 bg-background border border-border p-4 rounded-xl items-center"
              style={{ marginBottom: insets?.bottom || 0 }}
              onPress={() => setModalBulanVisible(false)}
            >
              <Text className="text-lg font-bold text-text">Batal</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
