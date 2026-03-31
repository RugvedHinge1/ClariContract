import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowRight, AlertCircle, AlertTriangle, CheckCircle, FileText, Save } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Header } from "../components/layout/Header";
import { RiskMeter } from "../components/contract/RiskMeter";
import { LoadingState } from "../components/common/LoadingState";
import { getContractById } from "../utils/api";

export function Summary() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [contract, setContract] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchContract = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const data = await getContractById(id);
        
        const transformedContract = {
          id: data.contract.id,
          name: data.contract.name,
          type: data.contract.type || "Contract",
          pageCount: data.contract.page_count,
          overallRiskScore: data.contract.overall_risk_score,
          uploadDate: data.contract.upload_date,
          summary: data.report
            ? {
                highRisk: data.report.summary_high_risk,
                mediumRisk: data.report.summary_medium_risk,
                lowRisk: data.report.summary_low_risk,
                criticalRisk: data.report.summary_critical_risk || 0,
              }
            : { highRisk: 0, mediumRisk: 0, lowRisk: 0, criticalRisk: 0 },
          recommendation: data.report?.recommendation || "review-carefully",
          overview: data.report?.overview || "",
          markdownReport: data.report?.markdown_report || "",
        };

        setContract(transformedContract);
      } catch (error: any) {
        console.error("Failed to fetch contract:", error);
        toast.error("Failed to load contract");
        navigate("/dashboard");
      } finally {
        setLoading(false);
      }
    };

    fetchContract();
  }, [id, navigate]);

  const handleSave = () => {
    // Contract is already saved when created
    toast.success("Contract saved successfully!");
  };

  if (loading || !contract) {
    return (
      <div>
        <Header title="Contract Summary" subtitle="Loading..." />
        <div className="p-8">
          <LoadingState />
        </div>
      </div>
    );
  }

  const getRecommendation = () => {
    switch (contract.recommendation) {
      case "not-recommended":
        return {
          icon: AlertCircle,
          color: "text-red-400",
          bg: "bg-red-500/10",
          border: "border-red-500/30",
          title: "Not Recommended",
          description: "This contract contains significant risks that could negatively impact you. Strongly consider negotiating or seeking legal counsel before signing.",
        };
      case "review-carefully":
        return {
          icon: AlertTriangle,
          color: "text-yellow-400",
          bg: "bg-yellow-500/10",
          border: "border-yellow-500/30",
          title: "Review Carefully",
          description: "This contract has some concerning clauses. Review the high-risk items and consider negotiating them before signing.",
        };
      case "generally-safe":
        return {
          icon: CheckCircle,
          color: "text-green-400",
          bg: "bg-green-500/10",
          border: "border-green-500/30",
          title: "Generally Safe",
          description: "This contract appears reasonable with minimal risk. Still review the details to ensure everything aligns with your expectations.",
        };
      default:
        return {
          icon: AlertTriangle,
          color: "text-yellow-400",
          bg: "bg-yellow-500/10",
          border: "border-yellow-500/30",
          title: "Review Carefully",
          description: "This contract requires careful review. Please examine all clauses before signing.",
        };
    }
  };

  const recommendation = getRecommendation();
  const Icon = recommendation.icon;

  return (
    <div>
      <Header
        title="Contract Summary"
        subtitle="Analysis complete - review the risk assessment below"
      />

      <div className="p-8 max-w-6xl mx-auto">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="space-y-8"
        >
          {/* Contract Info */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <FileText className="w-8 h-8 text-primary" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold mb-1 text-foreground">{contract.name}</h2>
                  <p className="text-muted-foreground">
                    {contract.type} • {contract.pageCount} pages • Analyzed on{" "}
                    {new Date(contract.uploadDate).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Risk Score */}
            <Card>
              <CardHeader>
                <CardTitle>Overall Risk Assessment</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-center py-8">
                <RiskMeter score={contract.overallRiskScore} />
              </CardContent>
            </Card>

            {/* Clause Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle>Clause Risk Breakdown</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {contract.summary.criticalRisk > 0 && (
                  <div className="flex items-center justify-between p-4 rounded-xl bg-red-600/20 border border-red-600/40">
                    <div className="flex items-center gap-3">
                      <AlertCircle className="w-6 h-6 text-red-500" />
                      <span className="font-semibold">Critical Risk Clauses</span>
                    </div>
                    <span className="text-3xl font-bold text-red-500">
                      {contract.summary.criticalRisk}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between p-4 rounded-xl bg-red-500/10 border border-red-500/30">
                  <div className="flex items-center gap-3">
                    <AlertCircle className="w-6 h-6 text-red-400" />
                    <span className="font-semibold">High Risk Clauses</span>
                  </div>
                  <span className="text-3xl font-bold text-red-400">
                    {contract.summary.highRisk}
                  </span>
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/30">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="w-6 h-6 text-yellow-400" />
                    <span className="font-semibold">Medium Risk Clauses</span>
                  </div>
                  <span className="text-3xl font-bold text-yellow-400">
                    {contract.summary.mediumRisk}
                  </span>
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl bg-green-500/10 border border-green-500/30">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-6 h-6 text-green-400" />
                    <span className="font-semibold">Low Risk Clauses</span>
                  </div>
                  <span className="text-3xl font-bold text-green-400">
                    {contract.summary.lowRisk}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Contract Overview */}
          {contract.overview && (
            <Card>
              <CardHeader>
                <CardTitle>Contract Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-foreground/90 leading-relaxed">
                  {contract.overview}
                </p>
              </CardContent>
            </Card>
          )}


          {/* Recommendation */}
          <Card className={`${recommendation?.bg} border ${recommendation?.border}`}>
            <CardContent className="p-8">
              <div className="flex items-start gap-4">
                <div
                  className={`w-16 h-16 rounded-2xl ${recommendation?.bg} border ${recommendation?.border} flex items-center justify-center flex-shrink-0`}
                >
                  <Icon className={`w-8 h-8 ${recommendation?.color}`} />
                </div>
                <div className="flex-1">
                  <h3 className={`text-2xl font-bold mb-2 ${recommendation?.color}`}>
                    Should I Sign? {recommendation?.title}
                  </h3>
                  <p className="text-foreground/80 leading-relaxed mb-6">
                    {recommendation?.description}
                  </p>
                  <div className="flex gap-3">
                    <Button size="lg" onClick={() => navigate(`/report/${id}`)}>
                      View Detailed Report
                      <ArrowRight className="w-5 h-5 ml-2" />
                    </Button>
                    <Button 
                      size="lg" 
                      variant="outline" 
                      onClick={handleSave}
                    >
                      <Save className="w-5 h-5 mr-2" />
                      Save Contract
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}

