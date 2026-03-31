import { motion } from "framer-motion";
import { ArrowRight, TrendingDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { RiskBadge } from "./RiskBadge";
import type { Clause } from "../../data/mockContractData";

interface NegotiationViewProps {
  clauses: Clause[];
}

export function NegotiationView({ clauses }: NegotiationViewProps) {
  const negotiableClauses = clauses.filter((c) => c.isNegotiable);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Negotiation Strategy</h2>
        <p className="text-muted-foreground">
          {negotiableClauses.length} clauses can be negotiated to reduce risk
        </p>
      </div>

      <div className="space-y-4">
        {negotiableClauses.map((clause, index) => (
          <motion.div
            key={clause.id}
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <CardTitle className="text-lg">{clause.title}</CardTitle>
                  <RiskBadge level={clause.riskLevel} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Current Version */}
                  <div>
                    <p className="text-sm font-semibold text-muted-foreground mb-2">
                      Current Language
                    </p>
                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30">
                      <p className="text-sm italic text-foreground/80">{clause.content}</p>
                    </div>
                  </div>

                  {/* Arrow */}
                  <div className="flex items-center justify-center">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <ArrowRight className="w-5 h-5" />
                      <span className="text-sm font-medium">Negotiate to</span>
                      <ArrowRight className="w-5 h-5" />
                    </div>
                  </div>

                  {/* Suggested Version */}
                  <div>
                    <p className="text-sm font-semibold text-muted-foreground mb-2">
                      Suggested Alternative
                    </p>
                    <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/30">
                      <p className="text-sm italic text-foreground/80">
                        {clause.suggestedRewrite}
                      </p>
                    </div>
                  </div>

                  {/* Risk Reduction */}
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-muted">
                    <TrendingDown className="w-5 h-5 text-green-400" />
                    <span className="text-sm text-foreground/80">
                      This change could significantly reduce your risk exposure
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

