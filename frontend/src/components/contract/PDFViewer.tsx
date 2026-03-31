import { useState, useEffect } from "react";
import { FileText, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent } from "../ui/card";
import { Button } from "../ui/button";

interface PDFViewerProps {
  contractName: string;
  pageCount: number;
  currentPage?: number;
  pdfUrl?: string;
  storagePath?: string;
  file?: File;
}

export function PDFViewer({ contractName, pageCount, currentPage: initialPage = 1, pdfUrl, storagePath, file, contractId }: PDFViewerProps & { contractId?: string }) {
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  // Construct PDF URL from storage path if available
  const storageUrl = storagePath ? `https://rtcwluqoyqqifzlhobcu.supabase.co/storage/v1/object/public/contracts/${storagePath}` : null;
  const displayUrl = pdfUrl || storageUrl;

  // Get data URL from localStorage if contract ID provided
  useEffect(() => {
    if (contractId && !displayUrl && !file) {
      const storedDataUrl = localStorage.getItem(`pdf_${contractId}`);
      if (storedDataUrl) {
        setBlobUrl(storedDataUrl);
      }
    }
    
    // Create blob URL from file if provided
    if (file && !displayUrl) {
      const fileReader = new FileReader();
      fileReader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        if (dataUrl) {
          setBlobUrl(dataUrl);
        }
      };
      fileReader.readAsDataURL(file);
    }
  }, [file, displayUrl, contractId]);

  const finalUrl = displayUrl || blobUrl;

  const handlePrevious = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < pageCount) {
      setCurrentPage(currentPage + 1);
    }
  };

  return (
    <Card className="h-full">
      <CardContent className="p-6 h-full flex flex-col">
        <div className="flex items-center justify-between mb-4 pb-4 border-b border-border">
          <h3 className="font-semibold text-foreground">{contractName}</h3>
          <span className="text-sm text-muted-foreground">
            Page {currentPage} of {pageCount}
          </span>
        </div>
        
        {/* PDF Viewer */}
        <div className="flex-1 rounded-xl bg-muted border border-border overflow-hidden relative">
          {finalUrl ? (
            <object
              data={`${finalUrl}#page=${currentPage}`}
              type="application/pdf"
              className="w-full h-full"
              style={{ minHeight: '600px' }}
            >
              <iframe
                src={`${finalUrl}#page=${currentPage}`}
                className="w-full h-full border-0"
                title="PDF Viewer"
              />
            </object>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center mx-auto mb-4">
                  <FileText className="w-8 h-8 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground mb-2 font-medium">PDF Viewer</p>
                <p className="text-sm text-muted-foreground/70">
                  PDF file not available
                </p>
              </div>
            </div>
          )}
        </div>

        {/* PDF Navigation Controls */}
        <div className="flex items-center justify-center gap-4 mt-4 pt-4 border-t border-border">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrevious}
            disabled={currentPage === 1}
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            {currentPage} / {pageCount}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={handleNext}
            disabled={currentPage === pageCount}
          >
            Next
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

