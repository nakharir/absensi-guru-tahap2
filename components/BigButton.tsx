import { Pressable, Text, View } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { COLORS } from "../constants/colors";

interface BigButtonProps {
  label: string;
  icon: LucideIcon;
  onPress: () => void;
  variant?: "primary" | "outline" | "success";
}

export function BigButton({
  label,
  icon: Icon,
  onPress,
  variant = "primary",
}: BigButtonProps) {
  const isSolid = variant === "primary" || variant === "success";
  const bgClass =
    variant === "primary"
      ? "bg-primary"
      : variant === "success"
        ? "bg-success"
        : "bg-card";
  const textClass = isSolid ? "text-white" : "text-textMain";
  const iconColor = isSolid ? "#FFFFFF" : COLORS.primary;

  return (
    <Pressable
      onPress={onPress}
      className={`${bgClass} ${
        variant === "outline" ? "border-2 border-primary" : ""
      } rounded-2xl flex-row items-center justify-center px-6`}
      style={({ pressed }) => [{ minHeight: 64, opacity: pressed ? 0.85 : 1 }]}
    >
      <View className="mr-3">
        <Icon color={iconColor} size={26} />
      </View>
      <Text className={`${textClass} text-lg font-bold`}>{label}</Text>
    </Pressable>
  );
}
