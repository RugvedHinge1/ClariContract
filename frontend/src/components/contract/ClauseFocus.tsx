import { motion } from "framer-motion";
import { X, AlertCircle, Lightbulb } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { RiskBadge } from "./RiskBadge";
import type { Clause } from "../../data/mockContractData";

interface ClauseFocusProps {
  clause: Clause;
  onClose: () => void;
  children?: React.ReactNode;
}

export function ClauseFocus({ clause, onClose, children }: ClauseFocusProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <Card>
          <CardHeader className="border-b border-border">
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="mb-3">{clause.title}</CardTitle>
                <RiskBadge level={clause.riskLevel} />
              </div>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </CardHeader>
          
          <CardContent className="p-6 space-y-6">
            {/* Original Text */}
            <div>
              <h4 className="text-sm font-semibold text-muted-foreground mb-2">Original Clause</h4>
              <div className="p-4 rounded-xl bg-muted border border-border">
                <p className="text-sm leading-relaxed italic text-foreground/80">
                  "{clause.content}"
                </p>
              </div>
            </div>

            {/* Plain English Explanation */}
            <div>
              <h4 className="text-sm font-semibold text-muted-foreground mb-2 flex items-center gap-2">
                <Lightbulb className="w-4 h-4" />
                Plain English Explanation
              </h4>
              <p className="text-foreground leading-relaxed">{clause.explanation}</p>
            </div>

            {/* Why It's Risky */}
            {(clause.riskLevel === "high" || clause.riskLevel === "medium") && (
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground mb-2 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  Why This Is Risky
                </h4>
                <div className={`p-4 rounded-xl border ${
                  clause.riskLevel === "high" 
                    ? "bg-red-500/10 border-red-500/30" 
                    : "bg-yellow-500/10 border-yellow-500/30"
                }`}>
                  <p className="text-sm leading-relaxed">{clause.whyRisky}</p>
                </div>
              </div>
            )}

            {/* Suggested Rewrite */}
            {clause.isNegotiable && (
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground mb-2">
                  Suggested Safer Alternative
                </h4>
                <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/30">
                  <p className="text-sm leading-relaxed italic text-foreground/80">
                    "{clause.suggestedRewrite}"
                  </p>
                </div>
              </div>
            )}

            {/* Ask AI Component will be inserted here */}
            {children}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}

