import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Plus, FileText, AlertCircle, CheckCircle, Layers } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Header } from "../components/layout/Header";
import { LoadingState } from "../components/common/LoadingState";
import { getContracts, getAnalytics, type Contract as APIContract } from "../utils/api";

interface ContractDisplay {
  id: string;
  name: string;
  type: string;
  pageCount: number;
  overallRiskScore: number;
  recommendation: "not-recommended" | "review-carefully" | "generally-safe";
}

export function Dashboard() {
  const navigate = useNavigate();
  const [contracts, setContracts] = useState<ContractDisplay[]>([]);
  const [stats, setStats] = useState({
    totalContracts: "0",
    highRisk: "0",
    contractTypes: "0",
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [contractsRes, analyticsRes] = await Promise.all([
          getContracts(),
          getAnalytics(),
        ]);

        // Transform contracts for display (show all except failed)
        const transformedContracts: ContractDisplay[] = contractsRes.contracts
          .filter((c) => c.status !== "failed")
          .slice(0, 5)
          .map((c) => ({
            id: c.id,
            name: c.name,
            type: c.type || "Contract",
            pageCount: c.page_count,
            overallRiskScore: c.overall_risk_score,
            recommendation: c.overall_risk_score >= 70
              ? "not-recommended"
              : c.overall_risk_score >= 40
                ? "review-carefully"
                : "generally-safe",
          }));

        setContracts(transformedContracts);

        // Update stats
        const analytics = analyticsRes.analytics;
        const uniqueTypes = new Set(contractsRes.contracts.map((c) => c.type)).size;
        setStats({
          totalContracts: analytics.total_contracts.toString(),
          highRisk: analytics.high_risk_count.toString(),
          contractTypes: uniqueTypes.toString(),
        });
      } catch (error: any) {
        console.error("Failed to fetch dashboard data:", error);
        // Silently fail - UI will show empty state
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const statsDisplay = [
    {
      icon: FileText,
      label: "Contracts Analyzed",
      value: stats.totalContracts,
      change: "+3 this month",
      trend: "up" as const,
    },
    {
      icon: AlertCircle,
      label: "High Risk Detected",
      value: stats.highRisk,
      change: "Clauses flagged",
      trend: "warning" as const,
    },
    {
      icon: Layers,
      label: "Type of Contracts",
      value: stats.contractTypes,
      change: "across all analyses",
      trend: "neutral" as const,
    },
  ];

  const getRecommendationBadge = (rec: string) => {
    switch (rec) {
      case "not-recommended":
        return <Badge variant="high">Not Recommended</Badge>;
      case "review-carefully":
        return <Badge variant="medium">Review Carefully</Badge>;
      case "generally-safe":
        return <Badge variant="low">Generally Safe</Badge>;
      default:
        return null;
    }
  };

  return (
    <div>
      <Header title="Dashboard" subtitle="Welcome back! Here's your contract overview." />

      <div className="p-8">
        {loading ? (
          <LoadingState />
        ) : (
          <>
            {/* Stats */}
            <div className="grid md:grid-cols-3 gap-6 mb-8">
              {statsDisplay.map((stat, index) => (
                <motion.div
                  key={index}
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className={`border-l-4 ${stat.trend === "up"
                      ? "border-l-chart-1"
                      : stat.trend === "warning"
                        ? "border-l-destructive"
                        : "border-l-primary"
                    }`}>
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <p className="text-4xl font-bold text-foreground mb-2">{stat.value}</p>
                          <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                        </div>
                        <div
                          className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.trend === "up"
                              ? "bg-chart-1/10"
                              : stat.trend === "warning"
                                ? "bg-destructive/10"
                                : "bg-primary/10"
                            }`}
                        >
                          <stat.icon
                            className={`w-6 h-6 ${stat.trend === "up"
                                ? "text-chart-1"
                                : stat.trend === "warning"
                                  ? "text-destructive"
                                  : "text-primary"
                              }`}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* Quick Action */}
            <Card className="mb-8 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
              <CardContent className="p-6 flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-semibold mb-2 text-foreground">Analyze New Contract</h3>
                  <p className="text-muted-foreground">Upload a contract to get instant risk analysis</p>
                </div>
                <Button size="lg" onClick={() => navigate("/upload")}>
                  <Plus className="w-5 h-5 mr-2" />
                  New Analysis
                </Button>
              </CardContent>
            </Card>

            {/* Recent Contracts */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Contract Reports</CardTitle>
              </CardHeader>
              <CardContent>
                {contracts.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No contracts yet. Upload your first contract to get started.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {contracts.map((contract) => (
                      <div
                        key={contract.id}
                        className="flex items-center justify-between p-4 rounded-xl border border-border hover:bg-accent transition-colors cursor-pointer"
                        onClick={() => navigate(`/report/${contract.id}`)}
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center">
                            <FileText className="w-6 h-6 text-primary" />
                          </div>
                          <div>
                            <h4 className="font-semibold mb-1 text-foreground">{contract.name}</h4>
                            <p className="text-sm text-muted-foreground">{contract.type} • {contract.pageCount} pages</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-sm text-muted-foreground">Risk Score</p>
                            <p className="text-2xl font-bold text-foreground">{contract.overallRiskScore}</p>
                          </div>
                          {getRecommendationBadge(contract.recommendation)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}

