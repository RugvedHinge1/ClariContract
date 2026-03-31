import { AlertCircle, AlertTriangle, CheckCircle, XCircle } from "lucide-react";
import { Badge } from "../ui/badge";

interface RiskBadgeProps {
  level: "critical" | "high" | "medium" | "low";
  showIcon?: boolean;
}

export function RiskBadge({ level, showIcon = true }: RiskBadgeProps) {
  const config = {
    critical: {
      icon: XCircle,
      label: "Critical Risk",
      variant: "critical" as const,
    },
    high: {
      icon: AlertCircle,
      label: "High Risk",
      variant: "high" as const,
    },
    medium: {
      icon: AlertTriangle,
      label: "Medium Risk",
      variant: "medium" as const,
    },
    low: {
      icon: CheckCircle,
      label: "Low Risk",
      variant: "low" as const,
    },
  };

  const { icon: Icon, label, variant } = config[level];

  return (
    <Badge variant={variant} className="flex items-center gap-1.5">
      {showIcon && <Icon className="w-3.5 h-3.5" />}
      {label}
    </Badge>
  );
}

