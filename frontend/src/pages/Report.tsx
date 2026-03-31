import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useParams, useNavigate } from "react-router-dom";
import { Filter, Info, Save, FileBarChart, X } from "lucide-react";
import toast from "react-hot-toast";
import { Card, CardContent } from "../components/ui/card";
import { Select } from "../components/ui/select";
import { Button } from "../components/ui/button";
import { Header } from "../components/layout/Header";
import { PDFViewer } from "../components/contract/PDFViewer";
import { ClauseCard } from "../components/contract/ClauseCard";
import { ClauseFocus } from "../components/contract/ClauseFocus";
import { AskAI } from "../components/contract/AskAI";
import { RiskMeter } from "../components/contract/RiskMeter";
import { LoadingState } from "../components/common/LoadingState";
import { DetailedReport } from "../components/contract/DetailedReport";
import { getContractById, type Clause as APIClause } from "../utils/api";
import type { Clause } from "../data/mockContractData";

export function Report() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [contract, setContract] = useState<any>(null);
  const [clauses, setClauses] = useState<Clause[]>([]);
  const [selectedClause, setSelectedClause] = useState<Clause | null>(null);
  const [riskFilter, setRiskFilter] = useState<"all" | "critical" | "high" | "medium" | "low">("all");
  const [loading, setLoading] = useState(true);
  const [showDetailedReport, setShowDetailedReport] = useState(false);

  useEffect(() => {
    const fetchContract = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const data = await getContractById(id);

        // Transform backend data to match frontend format
        const transformedClauses: Clause[] = data.clauses.map((c: APIClause, idx: number) => ({
          id: c.id,
          title: c.title,
          content: c.content,
          riskLevel: c.risk_level,
          explanation: c.explanation,
          whyRisky: c.why_risky,
          suggestedRewrite: c.suggested_rewrite,
          pageNumber: c.page_number,
          isNegotiable: c.is_negotiable,
          clauseNumber: (c as any).clause_number || idx + 1, // Store clause number for matching
        }));

        const transformedContract = {
          id: data.contract.id,
          name: data.contract.name,
          type: data.contract.type || "Contract",
          pageCount: data.contract.page_count,
          overallRiskScore: data.contract.overall_risk_score,
          storagePath: data.contract.storage_path,
          clauses: transformedClauses,
          summary: data.report
            ? {
              highRisk: data.report.summary_high_risk,
              mediumRisk: data.report.summary_medium_risk,
              lowRisk: data.report.summary_low_risk,
              criticalRisk: data.report.summary_critical_risk || 0,
            }
            : { highRisk: 0, mediumRisk: 0, lowRisk: 0, criticalRisk: 0 },
          recommendation: data.report?.recommendation || "review-carefully",
          keyRiskyClauses: data.report?.key_risky_clauses || [],
          markdownReport: data.report?.markdown_report || "",
          reportData: (() => {
            // Get base data source
            const rawReport = data.report?.raw_json?.report || {};
            const rawJson = data.report?.raw_json || {};

            // Construct reliable summary combining ML data with verified DB data
            const summary = {
              ...(rawReport.summary || {}),
              // Force use of verified counts from DB/contract data
              total_clauses: data.clauses.length || rawJson.total_clauses || data.contract.page_count || 0,
              overall_risk_score: data.contract.overall_risk_score ?? rawJson.overall_risk_score ?? 0,
              // Ensure other fields exist
              overall_assessment: rawReport.summary?.overall_assessment ||
                (data.report?.recommendation === "not-recommended" ? "High Risk" :
                  data.report?.recommendation === "review-carefully" ? "Moderate Risk" : "Low Risk"),
              clause_type_distribution: rawReport.summary?.clause_type_distribution ||
                rawJson.report?.summary?.clause_type_distribution || {},
              risk_distribution: rawReport.summary?.risk_distribution || {
                Low: data.report?.summary_low_risk || 0,
                Medium: data.report?.summary_medium_risk || 0,
                High: data.report?.summary_high_risk || 0,
                Critical: data.report?.summary_critical_risk || 0,
              },
            };

            return {
              ...rawReport,
              overview: rawReport.overview || data.report?.overview || "",
              summary: summary,
              key_risky_clauses: rawReport.key_risky_clauses || data.report?.key_risky_clauses || [],
              markdown: rawReport.markdown || data.report?.markdown_report || "",
            };
          })(),
        };

        // Debug: Log report data
        console.log("📊 Report Data Debug:", {
          hasReport: !!data.report,
          summaryHigh: data.report?.summary_high_risk,
          summaryMedium: data.report?.summary_medium_risk,
          summaryLow: data.report?.summary_low_risk,
          summaryCritical: data.report?.summary_critical_risk,
          overallRiskScore: data.contract.overall_risk_score,
          clausesCount: data.clauses.length,
        });

        setContract(transformedContract);
        setClauses(transformedClauses);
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
        <Header title="Contract Analysis" subtitle="Loading..." />
        <div className="p-8">
          <LoadingState />
        </div>
      </div>
    );
  }

  const filteredClauses =
    riskFilter === "all"
      ? clauses
      : clauses.filter((clause) => clause.riskLevel === riskFilter);

  return (
    <div className="min-h-screen">
      <Header title="Contract Analysis" subtitle={contract.name} />

      <div className="flex h-[calc(100vh-88px)]">
        {/* Left Panel - PDF Viewer */}
        <div className="w-1/2 p-6 border-r border-border overflow-auto">
          <PDFViewer
            contractName={contract.name}
            pageCount={contract.pageCount}
            storagePath={contract.storagePath}
            contractId={contract.id}
          />
        </div>

        {/* Right Panel - Clause Intelligence */}
        <div className="w-1/2 p-6 overflow-auto">
          <div className="space-y-6">
            {/* Risk Overview */}
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold mb-1 text-foreground">Overall Risk</h3>
                    <p className="text-sm text-muted-foreground">
                      {clauses.length} clauses analyzed
                    </p>
                  </div>
                  <RiskMeter score={contract.overallRiskScore} size="sm" />
                </div>
                <div className="space-y-2">
                  <Button
                    onClick={() => setShowDetailedReport(true)}
                    className="w-full"
                    variant="default"
                  >
                    <FileBarChart className="w-4 h-4 mr-2" />
                    Show Detailed Report
                  </Button>
                  <Button
                    onClick={handleSave}
                    className="w-full"
                    variant="outline"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    Save Contract
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Filter Controls */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Filter className="w-5 h-5 text-muted-foreground" />
                  <Select
                    value={riskFilter}
                    onChange={(e) =>
                      setRiskFilter(e.target.value as "all" | "critical" | "high" | "medium" | "low")
                    }
                  >
                    <option value="all">All Clauses</option>
                    <option value="critical">Critical Risk Only</option>
                    <option value="high">High Risk Only</option>
                    <option value="medium">Medium Risk Only</option>
                    <option value="low">Low Risk Only</option>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Key Risky Clauses Section */}
            {contract.keyRiskyClauses && contract.keyRiskyClauses.length > 0 && (
              <Card className="bg-yellow-500/10 border-yellow-500/30">
                <CardContent className="p-4">
                  <h3 className="text-lg font-semibold mb-3 text-foreground">
                    ⚠️ Key Risky Clauses
                  </h3>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {contract.keyRiskyClauses.slice(0, 5).map((riskyClause: any, idx: number) => {
                      // Find clause by clause_number (ML returns numeric id which is clause_number)
                      const clause = clauses.find(c => {
                        const clauseNum = (c as any).clauseNumber;
                        return clauseNum === riskyClause.id;
                      }) || clauses[riskyClause.id - 1]; // Fallback to index-based lookup

                      return (
                        <div
                          key={idx}
                          className="p-3 rounded-lg bg-background/50 border border-border hover:bg-accent cursor-pointer transition-colors"
                          onClick={() => {
                            if (clause) setSelectedClause(clause);
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-xs font-semibold text-yellow-400">
                                  {riskyClause.clause_type}
                                </span>
                                <span className={`text-xs px-2 py-0.5 rounded ${riskyClause.risk_level === 'Critical' ? 'bg-red-500/20 text-red-400' :
                                    riskyClause.risk_level === 'High' ? 'bg-red-400/20 text-red-300' :
                                      'bg-yellow-500/20 text-yellow-400'
                                  }`}>
                                  {riskyClause.risk_level}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {(riskyClause.risk_confidence * 100).toFixed(0)}% confidence
                                </span>
                              </div>
                              <p className="text-xs text-muted-foreground line-clamp-2">
                                {riskyClause.text_preview}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Info Banner */}
            <Card className="bg-primary/10 border-primary/20">
              <CardContent className="p-4">
                <div className="flex gap-3">
                  <Info className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-foreground">
                    Click any clause to see detailed analysis and ask AI questions specific to that clause.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Clauses List */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-foreground">
                {riskFilter === "all" ? "All Clauses" : `${riskFilter.charAt(0).toUpperCase() + riskFilter.slice(1)} Risk Clauses`}
              </h3>
              <motion.div layout className="space-y-3">
                {filteredClauses.map((clause) => (
                  <motion.div
                    key={clause.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                  >
                    <ClauseCard
                      clause={clause}
                      isSelected={selectedClause?.id === clause.id}
                      onClick={() => setSelectedClause(clause)}
                    />
                  </motion.div>
                ))}
              </motion.div>

              {filteredClauses.length === 0 && (
                <Card>
                  <CardContent className="p-8 text-center">
                    <p className="text-muted-foreground">
                      No clauses found with {riskFilter} risk level.
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Clause Focus Modal with Ask AI */}
      <AnimatePresence>
        {selectedClause && id && (
          <ClauseFocus
            clause={selectedClause}
            onClose={() => setSelectedClause(null)}
          >
            <AskAI clause={selectedClause} contractId={id} />
          </ClauseFocus>
        )}
      </AnimatePresence>

      {/* Detailed Report Modal */}
      <AnimatePresence>
        {showDetailedReport && contract.reportData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-auto"
            onClick={() => setShowDetailedReport(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-background border border-border rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-auto p-6"
            >
              <DetailedReport
                report={contract.reportData}
                onClose={() => setShowDetailedReport(false)}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

