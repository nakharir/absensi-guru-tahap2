// Tema warna aplikasi Absensi Guru
// Dipakai untuk komponen yang butuh warna langsung (misal icon Lucide),
// selain itu gunakan className NativeWind: bg-primary, text-danger, dst.
export const COLORS = {
  primary: "#2563EB",
  background: "#F8FAFC",
  card: "#FFFFFF",
  text: "#111827",
  success: "#22C55E",
  warning: "#F59E0B",
  danger: "#EF4444",
  border: "#E5E7EB",
} as const;

export const STATUS_COLORS: Record<string, string> = {
  hadir: COLORS.success,
  izin: COLORS.warning,
  sakit: "#F97316", // oranye - dibedakan dari warning agar mudah dibedakan
  alpha: COLORS.danger,
};

export const STATUS_LABELS: Record<string, string> = {
  hadir: "Hadir",
  izin: "Izin",
  sakit: "Sakit",
  alpha: "Alpha",
};
