import { useCallback, useEffect, useState } from "react";
import { useSQLiteContext } from "expo-sqlite";
import type { ClassItem } from "../types";

export interface ClassWithCount extends ClassItem {
  student_count: number;
}

/**
 * Hook untuk mengelola data kelas (Kelola Kelas).
 * Otomatis memuat ulang daftar kelas setiap ada perubahan (tambah/edit/hapus).
 */
export function useClasses() {
  const db = useSQLiteContext();
  const [classes, setClasses] = useState<ClassWithCount[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await db.getAllAsync<ClassWithCount>(
        `SELECT c.id, c.name, c.subject, COUNT(s.id) AS student_count
         FROM classes c
         LEFT JOIN students s ON s.class_id = c.id
         GROUP BY c.id
         ORDER BY c.name ASC`
      );
      setClasses(rows);
    } finally {
      setLoading(false);
    }
  }, [db]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addClass = useCallback(
    async (name: string, subject: string) => {
      await db.runAsync(
        "INSERT INTO classes (name, subject) VALUES (?, ?)",
        name.trim(),
        subject.trim()
      );
      await refresh();
    },
    [db, refresh]
  );

  const updateClass = useCallback(
    async (id: number, name: string, subject: string) => {
      await db.runAsync(
        "UPDATE classes SET name = ?, subject = ? WHERE id = ?",
        name.trim(),
        subject.trim(),
        id
      );
      await refresh();
    },
    [db, refresh]
  );

  const deleteClass = useCallback(
    async (id: number) => {
      // Siswa & absensi terkait ikut terhapus otomatis (ON DELETE CASCADE)
      await db.runAsync("DELETE FROM classes WHERE id = ?", id);
      await refresh();
    },
    [db, refresh]
  );

  return { classes, loading, refresh, addClass, updateClass, deleteClass };
}
