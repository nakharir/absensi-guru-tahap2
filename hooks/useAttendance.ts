import { useCallback, useEffect, useState } from "react";
import { useSQLiteContext } from "expo-sqlite";
import type { AttendanceStatus, AttendanceDraft } from "../types";

interface StudentRow {
  id: number;
  name: string;
}

interface AttendanceRow {
  student_id: number;
  status: AttendanceStatus;
}

/**
 * Hook utama fitur Absensi.
 * Memuat seluruh siswa di satu kelas, digabung dengan status absensi yang
 * sudah tersimpan (jika ada) untuk tanggal tertentu. Default status siswa
 * yang belum diisi adalah "hadir" (mendukung tombol "Semua Hadir").
 *
 * @param classId id kelas yang sedang diabsen
 * @param date    tanggal absensi, format "YYYY-MM-DD"
 */
export function useAttendance(classId: number | null, date: string) {
  const db = useSQLiteContext();
  const [drafts, setDrafts] = useState<AttendanceDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (classId == null) {
      setDrafts([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const students = await db.getAllAsync<StudentRow>(
        "SELECT id, name FROM students WHERE class_id = ? ORDER BY name ASC",
        classId
      );

      const existing = await db.getAllAsync<AttendanceRow>(
        "SELECT student_id, status FROM attendance WHERE class_id = ? AND date = ?",
        classId,
        date
      );
      const existingMap = new Map(existing.map((row) => [row.student_id, row.status]));

      setDrafts(
        students.map((s) => ({
          student_id: s.id,
          name: s.name,
          status: existingMap.get(s.id) ?? "hadir",
        }))
      );
    } finally {
      setLoading(false);
    }
  }, [db, classId, date]);

  useEffect(() => {
    load();
  }, [load]);

  /** Ubah status satu siswa secara lokal (belum tersimpan ke DB). */
  const setStatus = useCallback((studentId: number, status: AttendanceStatus) => {
    setDrafts((prev) =>
      prev.map((d) => (d.student_id === studentId ? { ...d, status } : d))
    );
  }, []);

  /** Fitur utama: tandai seluruh siswa Hadir sekaligus. */
  const markAllPresent = useCallback(() => {
    setDrafts((prev) => prev.map((d) => ({ ...d, status: "hadir" as const })));
  }, []);

  /** Simpan seluruh draft absensi ke database (upsert per siswa per tanggal). */
  const save = useCallback(async () => {
    if (classId == null || drafts.length === 0) return;
    setSaving(true);
    try {
      await db.withTransactionAsync(async () => {
        for (const d of drafts) {
          await db.runAsync(
            `INSERT INTO attendance (student_id, class_id, date, status)
             VALUES (?, ?, ?, ?)
             ON CONFLICT (student_id, date)
             DO UPDATE SET status = excluded.status`,
            d.student_id,
            classId,
            date,
            d.status
          );
        }
      });
    } finally {
      setSaving(false);
    }
  }, [db, classId, date, drafts]);

  return { drafts, loading, saving, setStatus, markAllPresent, save, reload: load };
}
