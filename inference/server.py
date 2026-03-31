import os
import time
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional

from models import ContractAnalyzer

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

# Global analyzer instance
analyzer: Optional[ContractAnalyzer] = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load models on startup, cleanup on shutdown."""
    global analyzer
    logger.info("🚀 Starting inference server...")

    try:
        analyzer = ContractAnalyzer(models_dir="../models")
        logger.info("✅ Models loaded successfully")
    except Exception as e:
        logger.error(f"❌ Failed to load models: {e}")
        raise

    yield

    logger.info("🛑 Shutting down inference server...")


# Initialize FastAPI app
app = FastAPI(
    title="ClariContract Inference API",
    description="Production-ready contract analysis using Longformer + DeBERTa models",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:5000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Request/Response models
class AnalyzeRequest(BaseModel):
    text: str = Field(..., min_length=1, description="Raw contract text to analyze")


class HealthResponse(BaseModel):
    status: str
    device: str
    models_loaded: bool


@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint."""
    return {
        "status": "ok",
        "device": str(analyzer.device) if analyzer else "not_loaded",
        "models_loaded": analyzer is not None,
    }


@app.post("/analyze")
async def analyze_contract(request: AnalyzeRequest):
    """
    Analyze a contract through the complete pipeline:
    1. Segment into clauses (Longformer)
    2. Classify clause types (DeBERTa)
    3. Classify risk levels (DeBERTa)
    
    Returns merged results with all classifications.
    """
    if analyzer is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Models not loaded",
        )

    if len(request.text.strip()) < 50:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Contract text too short (minimum 50 characters)",
        )

    try:
        start_time = time.time()
        logger.info(f"📄 Analyzing contract ({len(request.text)} chars)...")

        result = analyzer.analyze_contract(request.text)

        elapsed = time.time() - start_time
        logger.info(
            f"✅ Analysis complete: {result.get('total_clauses', 0)} clauses in {elapsed:.2f}s"
        )

        return result

    except Exception as e:
        logger.error(f"❌ Analysis failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Analysis failed: {str(e)}",
        )


@app.post("/segment")
async def segment_only(request: AnalyzeRequest):
    """
    Segment contract into clauses only (no classification).
    Useful for testing or partial processing.
    """
    if analyzer is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Models not loaded",
        )

    try:
        clauses = analyzer.segment_contract(request.text)
        return {
            "status": "success",
            "total_clauses": len(clauses),
            "clauses": [
                {"id": i + 1, "text": clause} for i, clause in enumerate(clauses)
            ],
        }
    except Exception as e:
        logger.error(f"❌ Segmentation failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Segmentation failed: {str(e)}",
        )


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("INFERENCE_PORT", "8001"))
    uvicorn.run(
        "server:app",
        host="0.0.0.0",
        port=port,
        reload=False,  # Set True for development
        log_level="info",
    )