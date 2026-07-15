import { View, Text } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { COLORS } from "../constants/colors";

interface StatCardProps {
  label: string;
  value: number;
  icon: LucideIcon;
}

export function StatCard({ label, value, icon: Icon }: StatCardProps) {
  return (
    <View className="flex-1 bg-card rounded-2xl border border-border px-4 py-5 items-center">
      <Icon color={COLORS.primary} size={28} />
      <Text className="text-3xl font-bold text-textMain mt-2">{value}</Text>
      <Text className="text-sm text-gray-500 mt-1 text-center">{label}</Text>
    </View>
  );
}
