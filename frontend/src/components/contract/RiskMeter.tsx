import { motion } from "framer-motion";
import { AlertCircle, AlertTriangle, CheckCircle } from "lucide-react";
import { cn } from "../../utils/cn";

interface RiskMeterProps {
  score: number; // 0-100
  size?: "sm" | "lg";
}

export function RiskMeter({ score, size = "lg" }: RiskMeterProps) {
  const getColor = () => {
    if (score >= 70) return "text-red-400";
    if (score >= 40) return "text-yellow-400";
    return "text-green-400";
  };

  const getIcon = () => {
    if (score >= 70) return AlertCircle;
    if (score >= 40) return AlertTriangle;
    return CheckCircle;
  };

  const getLabel = () => {
    if (score >= 70) return "High Risk";
    if (score >= 40) return "Moderate Risk";
    return "Low Risk";
  };

  const Icon = getIcon();
  const isLarge = size === "lg";

  return (
    <div className={cn("text-center", isLarge ? "space-y-4" : "space-y-2")}>
      <div className="relative">
        <svg
          className={cn("transform -rotate-90", isLarge ? "w-48 h-48" : "w-24 h-24")}
          viewBox="0 0 200 200"
        >
          {/* Background circle */}
          <circle
            cx="100"
            cy="100"
            r="90"
            fill="none"
            stroke="currentColor"
            strokeWidth="12"
            className="text-border"
          />
          {/* Progress circle */}
          <motion.circle
            cx="100"
            cy="100"
            r="90"
            fill="none"
            stroke="currentColor"
            strokeWidth="12"
            strokeLinecap="round"
            className={getColor()}
            strokeDasharray={`${score * 5.65} 565`}
            initial={{ strokeDasharray: "0 565" }}
            animate={{ strokeDasharray: `${score * 5.65} 565` }}
            transition={{ duration: 1.5, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.5, type: "spring" }}
          >
            <Icon className={cn(getColor(), isLarge ? "w-12 h-12 mb-2" : "w-6 h-6 mb-1")} />
            <p className={cn("font-bold", getColor(), isLarge ? "text-4xl" : "text-2xl")}>
              {score}
            </p>
          </motion.div>
        </div>
      </div>
      <div>
        <p className={cn("font-semibold", isLarge ? "text-lg" : "text-sm")}>{getLabel()}</p>
        <p className={cn("text-muted-foreground", isLarge ? "text-sm" : "text-xs")}>
          Overall Risk Score
        </p>
      </div>
    </div>
  );
}

