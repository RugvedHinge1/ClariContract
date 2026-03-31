import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Upload as UploadIcon, FileText, X } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Select } from "../components/ui/select";
import { Header } from "../components/layout/Header";
import { getPreferences, updatePreferences } from "../utils/api";

export function Upload() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [userType, setUserType] = useState("business-owner");
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const response = await getPreferences();
        if (response.preferences.profile_type) {
          setUserType(response.preferences.profile_type);
        }
      } catch (error) {
        // Use default on error
      }
    };

    loadPreferences();
  }, []);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type === "application/pdf") {
        setFile(droppedFile);
        toast.success("File uploaded successfully!");
      } else {
        toast.error("Please upload a PDF file");
      }
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      toast.success("File selected successfully!");
    }
  };

  const handleAnalyze = async () => {
    if (!file) {
      toast.error("Please select a file first");
      return;
    }

    try {
      // Step 1: Validate file
      const { validatePDFFile } = await import("../utils/pdfExtractor");
      const validation = validatePDFFile(file);
      
      if (!validation.valid) {
        toast.error(validation.error || "Invalid PDF file");
        return;
      }

      // Step 2: Extract text from PDF
      toast.loading("Extracting text from PDF...");
      const { extractTextFromPDF } = await import("../utils/pdfExtractor");
      
      let extractionResult;
      try {
        extractionResult = await extractTextFromPDF(file);
      } catch (error: any) {
        toast.dismiss();
        toast.error(error.message || "Failed to extract text from PDF");
        return;
      }

      if (!extractionResult.text || extractionResult.text.length < 100) {
        toast.dismiss();
        toast.error("PDF appears to be empty or text could not be extracted");
        return;
      }

      toast.dismiss();
      toast.loading("Creating contract record...");

      // Step 3: Create contract record
      const { createContract } = await import("../utils/api");
      
      const response = await createContract({
        name: file.name.replace(/\.pdf$/i, ""),
        type: userType === "student" ? "Student Agreement" 
              : userType === "freelancer" ? "Freelance Contract"
              : userType === "business-owner" ? "Business Contract"
              : "Employment Contract",
        pageCount: extractionResult.pageCount,
        status: "processing",
      });

      // Store file as base64 data URL in localStorage for PDF viewer
      const fileReader = new FileReader();
      fileReader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        if (dataUrl) {
          localStorage.setItem(`pdf_${response.contract.id}`, dataUrl);
        }
      };
      fileReader.readAsDataURL(file);

      // Store extracted text for processing page
      sessionStorage.setItem(`contract_text_${response.contract.id}`, extractionResult.text);

      toast.dismiss();
      toast.success("Contract uploaded! Starting analysis...");
      
      // Navigate to processing with contract ID
      navigate(`/processing?contractId=${response.contract.id}`);
    } catch (error: any) {
      toast.dismiss();
      toast.error(error.message || "Failed to upload contract");
    }
  };

  return (
    <div>
      <Header title="Analyze Contract" subtitle="Upload your contract for instant risk analysis" />

      <div className="p-8 max-w-4xl mx-auto">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
        >
          {/* Upload Area */}
          <Card className="mb-8">
            <CardContent className="p-8">
              <div
                className={`border-2 border-dashed rounded-2xl p-12 text-center transition-all ${
                  dragActive
                    ? "border-blue-500 bg-blue-500/5"
                    : "border-border hover:border-border/80"
                }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
              >
                {!file ? (
                  <>
                    <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                      <UploadIcon className="w-8 h-8 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2 text-foreground">Drop your contract here</h3>
                    <p className="text-muted-foreground mb-6">or click to browse files</p>
                    <input
                      type="file"
                      id="file-upload"
                      className="hidden"
                      accept=".pdf"
                      onChange={handleFileSelect}
                    />
                    <label htmlFor="file-upload">
                      <Button type="button" onClick={() => document.getElementById("file-upload")?.click()}>
                        Select PDF File
                      </Button>
                    </label>
                    <p className="text-xs text-muted-foreground mt-4">Supports PDF files up to 50MB</p>
                  </>
                ) : (
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex items-center justify-between p-6 rounded-xl bg-muted"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
                        <FileText className="w-6 h-6 text-primary" />
                      </div>
                      <div className="text-left">
                        <p className="font-semibold text-foreground">{file.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {(file.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setFile(null);
                        toast.success("File removed");
                      }}
                    >
                      <X className="w-5 h-5" />
                    </Button>
                  </motion.div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Configuration */}
          <Card className="mb-8">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4 text-foreground">Analysis Settings</h3>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Who are you?
                </label>
                <Select
                  value={userType}
                  onChange={async (e) => {
                    const newType = e.target.value;
                    setUserType(newType);
                    // Save preference
                    try {
                      await updatePreferences({ profileType: newType });
                    } catch (error) {
                      // Silently fail
                    }
                  }}
                >
                  <option value="student">Student</option>
                  <option value="freelancer">Freelancer</option>
                  <option value="business-owner">Business Owner</option>
                  <option value="employee">Employee</option>
                </Select>
                <p className="text-xs text-muted-foreground mt-2">
                  We'll tailor explanations to your experience level
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Action */}
          <div className="flex items-center justify-between">
            <Button variant="outline" onClick={() => navigate("/dashboard")}>
              Cancel
            </Button>
            <Button size="lg" onClick={handleAnalyze} disabled={!file}>
              <UploadIcon className="w-5 h-5 mr-2" />
              Analyze Contract
            </Button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

