import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Search, FileText, Calendar, MoreVertical } from "lucide-react";
import toast from "react-hot-toast";
import { Card, CardContent } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Select } from "../components/ui/select";
import { Header } from "../components/layout/Header";
import { RiskBadge } from "../components/contract/RiskBadge";
import { EmptyState } from "../components/common/EmptyState";
import { LoadingState } from "../components/common/LoadingState";
import { getContracts, type Contract as APIContract } from "../utils/api";

interface ContractDisplay {
  id: string;
  name: string;
  type: string;
  pageCount: number;
  overallRiskScore: number;
  uploadDate: string;
}

export function Saved() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [filterRisk, setFilterRisk] = useState<"all" | "critical" | "high" | "medium" | "low">("all");
  const [contracts, setContracts] = useState<ContractDisplay[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchContracts = async () => {
      try {
        setLoading(true);
        const response = await getContracts();
        const transformed: ContractDisplay[] = response.contracts.map((c) => ({
          id: c.id,
          name: c.name,
          type: c.type || "Contract",
          pageCount: c.page_count,
          overallRiskScore: c.overall_risk_score,
          uploadDate: c.upload_date,
        }));
        setContracts(transformed);
      } catch (error: any) {
        console.error("Failed to fetch contracts:", error);
        toast.error("Failed to load contracts");
      } finally {
        setLoading(false);
      }
    };

    fetchContracts();
  }, []);

  let filteredContracts = contracts.filter((contract) =>
    contract.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (filterRisk !== "all") {
    filteredContracts = filteredContracts.filter((contract) => {
      const riskLevel =
        contract.overallRiskScore >= 80
          ? "critical"
          : contract.overallRiskScore >= 60
          ? "high"
          : contract.overallRiskScore >= 40
          ? "medium"
          : "low";
      return riskLevel === filterRisk;
    });
  }

  if (sortBy === "date") {
    filteredContracts.sort(
      (a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime()
    );
  } else if (sortBy === "risk") {
    filteredContracts.sort((a, b) => b.overallRiskScore - a.overallRiskScore);
  } else if (sortBy === "name") {
    filteredContracts.sort((a, b) => a.name.localeCompare(b.name));
  }

  const getRiskLevel = (score: number): "critical" | "high" | "medium" | "low" => {
    if (score >= 80) return "critical";
    if (score >= 60) return "high";
    if (score >= 40) return "medium";
    return "low";
  };

  return (
    <div>
      <Header
        title="Saved Contracts"
        subtitle="Access and manage all your analyzed contracts"
      />

      <div className="p-8 max-w-7xl mx-auto">
        {loading ? (
          <LoadingState />
        ) : (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="space-y-6"
          >
            {/* Search and Filters */}
            <Card>
            <CardContent className="p-6">
              <div className="grid md:grid-cols-3 gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    placeholder="Search contracts..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                  <option value="date">Sort by Date</option>
                  <option value="risk">Sort by Risk</option>
                  <option value="name">Sort by Name</option>
                </Select>
                <Select
                  value={filterRisk}
                  onChange={(e) =>
                    setFilterRisk(e.target.value as "all" | "critical" | "high" | "medium" | "low")
                  }
                >
                  <option value="all">All Risk Levels</option>
                  <option value="critical">Critical Risk</option>
                  <option value="high">High Risk</option>
                  <option value="medium">Medium Risk</option>
                  <option value="low">Low Risk</option>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Contracts Table */}
          {filteredContracts.length > 0 ? (
            <Card>
              <CardContent className="p-6">
                <div className="space-y-2">
                  {/* Table Header */}
                  <div className="grid grid-cols-12 gap-4 px-4 py-3 text-sm font-medium text-muted-foreground border-b border-border">
                    <div className="col-span-5">Contract Name</div>
                    <div className="col-span-2">Type</div>
                    <div className="col-span-2">Date</div>
                    <div className="col-span-2">Risk</div>
                    <div className="col-span-1"></div>
                  </div>

                  {/* Table Rows */}
                  {filteredContracts.map((contract, index) => (
                    <motion.div
                      key={contract.id}
                      initial={{ x: -20, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: index * 0.05 }}
                      className="grid grid-cols-12 gap-4 px-4 py-4 rounded-xl hover:bg-accent transition-colors cursor-pointer items-center"
                      onClick={() => navigate(`/report/${contract.id}`)}
                    >
                      <div className="col-span-5 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <FileText className="w-5 h-5 text-primary" />
                      </div>
                        <div>
                          <p className="font-medium text-foreground">{contract.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {contract.pageCount} pages
                          </p>
                        </div>
                      </div>
                      <div className="col-span-2 text-sm text-foreground">
                        {contract.type}
                      </div>
                      <div className="col-span-2 flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="w-4 h-4" />
                        {new Date(contract.uploadDate).toLocaleDateString()}
                      </div>
                      <div className="col-span-2">
                        <RiskBadge level={getRiskLevel(contract.overallRiskScore)} />
                      </div>
                      <div className="col-span-1 flex justify-end">
                        <button className="p-2 hover:bg-accent rounded-lg transition-colors">
                          <MoreVertical className="w-4 h-4 text-muted-foreground" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : (
            <EmptyState
              icon={<FileText className="w-8 h-8 text-muted-foreground" />}
              title="No contracts found"
              description={
                searchQuery
                  ? `No contracts match "${searchQuery}"`
                  : "Upload your first contract to get started"
              }
            />
          )}
          </motion.div>
        )}
      </div>
    </div>
  );
}

