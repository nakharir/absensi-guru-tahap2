import { useCallback, useEffect, useState } from "react";
import { useSQLiteContext } from "expo-sqlite";
import type { StudentItem } from "../types";

/**
 * Hook untuk mengelola data siswa di dalam satu kelas (Kelola Siswa).
 * @param classId id kelas yang sedang dibuka, null jika belum ada kelas dipilih.
 */
export function useStudents(classId: number | null) {
  const db = useSQLiteContext();
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (classId == null) {
      setStudents([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const rows = await db.getAllAsync<StudentItem>(
        "SELECT id, class_id, name FROM students WHERE class_id = ? ORDER BY name ASC",
        classId
      );
      setStudents(rows);
    } finally {
      setLoading(false);
    }
  }, [db, classId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addStudent = useCallback(
    async (name: string) => {
      if (classId == null) return;
      await db.runAsync(
        "INSERT INTO students (class_id, name) VALUES (?, ?)",
        classId,
        name.trim()
      );
      await refresh();
    },
    [db, classId, refresh]
  );

  const updateStudent = useCallback(
    async (id: number, name: string) => {
      await db.runAsync("UPDATE students SET name = ? WHERE id = ?", name.trim(), id);
      await refresh();
    },
    [db, refresh]
  );

  const deleteStudent = useCallback(
    async (id: number) => {
      await db.runAsync("DELETE FROM students WHERE id = ?", id);
      await refresh();
    },
    [db, refresh]
  );

  return { students, loading, refresh, addStudent, updateStudent, deleteStudent };
}
