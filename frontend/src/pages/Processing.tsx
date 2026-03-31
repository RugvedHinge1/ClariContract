import { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FileText, Scan, Shield, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";
import { Card, CardContent } from "../components/ui/card";
import { Progress } from "../components/ui/progress";
import { Stepper } from "../components/common/Stepper";
import { getContractById } from "../utils/api";

const steps = [
  { label: "Upload", status: "completed" as const },
  { label: "Processing", status: "current" as const },
  { label: "Analysis", status: "pending" as const },
  { label: "Report", status: "pending" as const },
];

const processingSteps = [
  { icon: FileText, label: "Extracting text from PDF", progress: 0 },
  { icon: Scan, label: "Identifying clauses", progress: 25 },
  { icon: Shield, label: "Analyzing risk levels", progress: 50 },
  { icon: CheckCircle, label: "Generating report", progress: 75 },
];

export function Processing() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const contractId = searchParams.get("contractId");
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const hasRunRef = useRef(false);

  useEffect(() => {
    // Prevent duplicate runs (React Strict Mode in dev)
    if (hasRunRef.current) return;
    hasRunRef.current = true;

    if (!contractId) {
      toast.error("No contract ID provided");
      navigate("/upload");
      return;
    }

    let stepTimer: ReturnType<typeof setTimeout>;
    let analysisStarted = false;
    let isMounted = true;

    const runProcessing = async () => {
      // Step 1: Get extracted text
      const contractText = sessionStorage.getItem(`contract_text_${contractId}`);
      
      if (!contractText) {
        toast.error("Contract text not found. Please upload again.");
        navigate("/upload");
        return;
      }

      // Step 2: Start visual progress tied to analysis
      const startAnalysis = async () => {
        if (analysisStarted || !isMounted) return;
        analysisStarted = true;

        try {
          const { analyzeContract } = await import("../utils/api");
          
          // Step 1: Extracting text (already done, but show progress)
          setCurrentStep(0);
          setProgress(5);
          await new Promise(resolve => setTimeout(resolve, 300));

          // Step 2: Identifying clauses
          setCurrentStep(1);
          setProgress(15);
          await new Promise(resolve => setTimeout(resolve, 500));
          
          // Step 3: Analyzing risk levels (start ML call)
          setCurrentStep(2);
          setProgress(30);
          
          // Start the actual analysis
          const analysisPromise = analyzeContract(contractId, contractText);
          
          // Simulate progress during analysis (ML takes 30-120 seconds)
          const progressInterval = setInterval(() => {
            setProgress(prev => {
              if (prev < 80) return Math.min(prev + 1.5, 80);
              return prev;
            });
          }, 800);
          
          await analysisPromise;
          
          clearInterval(progressInterval);
          
          // Step 4: Generating report
          setCurrentStep(3);
          setProgress(85);
          await new Promise(resolve => setTimeout(resolve, 500));
          
          // Clean up stored text
          sessionStorage.removeItem(`contract_text_${contractId}`);
          
          // Complete
          setProgress(100);
          await new Promise(resolve => setTimeout(resolve, 500));
          
          toast.success("Analysis complete!");
          navigate(`/summary/${contractId}`);
          
          return true;
        } catch (error: any) {
          console.error("Analysis error:", error);
          
          // Check if it's a service unavailable error
          if (error.message.includes("unavailable") || error.message.includes("503")) {
            toast.dismiss();
            toast.error(
              "ML service is not running. Please start the inference server.",
              { duration: 5000 }
            );
          } else {
            toast.dismiss();
            toast.error(error.message || "Analysis failed. Please try again.");
          }
          
          // Update contract status to failed
          setTimeout(() => navigate("/upload"), 2000);
          return false;
        }
      };

      await startAnalysis();
    };

    runProcessing();

    return () => {
      isMounted = false;
      if (stepTimer) clearTimeout(stepTimer);
    };
  }, [navigate, contractId]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8">
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="w-full max-w-4xl"
      >
        <div className="mb-12">
          <Stepper steps={steps} />
        </div>

        <Card className="mb-8">
          <CardContent className="p-12">
            <div className="text-center mb-8">
              <motion.div
                animate={{
                  scale: [1, 1.05, 1],
                  rotate: [0, 5, -5, 0],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="w-24 h-24 rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center mx-auto mb-6"
              >
                <Scan className="w-12 h-12 text-primary-foreground" />
              </motion.div>
              <h2 className="text-2xl font-bold mb-2 text-foreground">Analyzing Your Contract</h2>
              <p className="text-muted-foreground">
                This usually takes 30-60 seconds depending on contract length
              </p>
            </div>

            <div className="space-y-6 mb-8">
              {processingSteps.map((step, index) => (
                <motion.div
                  key={index}
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: index * 0.2 }}
                  className={`flex items-center gap-4 p-4 rounded-xl transition-all ${
                    index === currentStep
                      ? "bg-primary/10 border border-primary/20"
                      : index < currentStep
                      ? "bg-chart-1/10 border border-chart-1/20"
                      : "bg-muted border border-border"
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      index === currentStep
                        ? "bg-primary text-primary-foreground"
                        : index < currentStep
                        ? "bg-chart-1 text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {index < currentStep ? (
                      <CheckCircle className="w-5 h-5" />
                    ) : (
                      <step.icon className="w-5 h-5" />
                    )}
                  </div>
                  <span
                    className={`font-medium ${
                      index <= currentStep ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {step.label}
                  </span>
                  {index === currentStep && (
                    <motion.div
                      animate={{ opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                      className="ml-auto"
                    >
                      <div className="w-2 h-2 rounded-full bg-primary" />
                    </motion.div>
                  )}
                </motion.div>
              ))}
            </div>

            <Progress
              value={progress}
              indicatorClassName="bg-primary"
            />
            <p className="text-center text-sm text-muted-foreground mt-4">
              {Math.round(progress)}% Complete
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

