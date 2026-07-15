export type AttendanceStatus = "hadir" | "izin" | "sakit" | "alpha";

export interface ClassItem {
  id: number;
  name: string; // contoh: "XI TKJ"
  subject: string; // contoh: "Pemrograman Web"
}

export interface StudentItem {
  id: number;
  class_id: number;
  name: string;
}

export interface AttendanceRecord {
  id: number;
  student_id: number;
  class_id: number;
  date: string; // format YYYY-MM-DD
  status: AttendanceStatus;
}

export interface AttendanceDraft {
  student_id: number;
  name: string;
  status: AttendanceStatus;
}

export interface RecapRow {
  student_id: number;
  name: string;
  hadir: number;
  izin: number;
  sakit: number;
  alpha: number;
}
