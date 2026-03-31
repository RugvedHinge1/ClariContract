import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { Card, CardContent } from "../ui/card";
import { RiskBadge } from "./RiskBadge";
import type { Clause } from "../../data/mockContractData";
import { cn } from "../../utils/cn";

interface ClauseCardProps {
  clause: Clause;
  isSelected?: boolean;
  onClick: () => void;
}

export function ClauseCard({ clause, isSelected, onClick }: ClauseCardProps) {
  const getRiskGradient = () => {
    switch (clause.riskLevel) {
      case "critical":
        return "gradient-risk-critical border-l-red-700";
      case "high":
        return "gradient-risk-high";
      case "medium":
        return "gradient-risk-medium";
      case "low":
        return "gradient-risk-low";
      default:
        return "gradient-risk-medium";
    }
  };

  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
    >
      <Card
          className={cn(
            "cursor-pointer transition-all border-l-4",
            getRiskGradient(),
            isSelected && "ring-2 ring-primary"
          )}
        onClick={onClick}
      >
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <h4 className="font-semibold">{clause.title}</h4>
                {clause.isNegotiable && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-primary/20 text-primary border border-primary/30">
                    Negotiable
                  </span>
                )}
              </div>
              <RiskBadge level={clause.riskLevel} />
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </div>
          <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
            {clause.explanation}
          </p>
          <p className="text-xs text-muted-foreground">Page {clause.pageNumber}</p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

