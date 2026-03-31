# ClariContract

ClariContract is an AI-powered, full-stack contract analysis application. It allows users to upload legal contracts (PDFs), automatically segments them into clauses, and uses specialized machine learning models (Longformer and DeBERTa) to classify clause types and identify potential legal and financial risks. The platform provides a user-friendly dashboard to review risk highlights, confidence scores, and AI-generated recommendations.

## Architecture Documentation

## Table of Contents

1. [System Overview](#system-overview)
2. [Architecture Diagram](#architecture-diagram)
3. [Component Details](#component-details)
4. [Data Flow](#data-flow)
5. [Contract Analysis Pipeline](#contract-analysis-pipeline)
6. [Model Integration](#model-integration)
7. [API Endpoints](#api-endpoints)
8. [Database Schema](#database-schema)
9. [Authentication & Security](#authentication--security)
10. [Deployment Architecture](#deployment-architecture)

---

## System Overview

ClariContract is a full-stack contract analysis application that uses machine learning models to analyze legal contracts, identify risks, and provide actionable insights. The system consists of three main components:

- **Frontend**: React/TypeScript application (Port 5173)
- **Backend**: Node.js/Express API server (Port 5000)
- **Inference Service**: Python/FastAPI ML service (Port 8001)
- **Database**: Supabase (PostgreSQL)

### Technology Stack

**Frontend:**
- React 19.x with TypeScript
- Vite for build tooling
- TailwindCSS for styling
- React Router for navigation
- PDF.js for PDF text extraction
- Framer Motion for animations

**Backend:**
- Node.js with Express.js
- Supabase client for database operations
- OpenAI API for AI-powered Q&A
- Axios for HTTP requests to inference service

**Inference Service:**
- Python 3.x with FastAPI
- PyTorch for model inference
- Transformers library (Hugging Face)
- Three ML models: Longformer, DeBERTa (classification), DeBERTa (risk)

**Database:**
- Supabase (PostgreSQL)
- Row Level Security (RLS) for data isolation
- JSONB for storing raw ML outputs

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        USER BROWSER                          │
│  ┌──────────────────────────────────────────────────────┐  │
│  │          Frontend (React/TypeScript)                 │  │
│  │  Port: 5173                                          │  │
│  │  - PDF Upload & Text Extraction                      │  │
│  │  - Contract Management                               │  │
│  │  - Results Visualization                             │  │
│  └────────────┬─────────────────────────────────────────┘  │
└───────────────┼─────────────────────────────────────────────┘
                │ HTTPS (REST API)
                │ Bearer Token Auth
                ▼
┌─────────────────────────────────────────────────────────────┐
│              Backend (Node.js/Express)                      │
│              Port: 5000                                     │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Routes:                                             │  │
│  │  - /auth/* (login, signup, me)                       │  │
│  │  - /contracts/* (CRUD operations)                    │  │
│  │  - /contracts/:id/analyze (trigger ML analysis)      │  │
│  │  - /contracts/:id/askai (AI Q&A)                     │  │
│  │  - /analytics/* (user statistics)                    │  │
│  │  - /notifications/* (user notifications)             │  │
│  │  - /me/preferences (user settings)                   │  │
│  └────────────┬──────────────────┬──────────────────────┘  │
└───────────────┼──────────────────┼──────────────────────────┘
                │                  │
                │                  │ HTTP (REST API)
                │                  │ JSON payload
                │                  ▼
                │       ┌──────────────────────────┐
                │       │  Inference Service       │
                │       │  (Python/FastAPI)        │
                │       │  Port: 8001              │
                │       │  - /analyze              │
                │       │  - /segment              │
                │       │  - /health               │
                │       └──────────────────────────┘
                │                  │
                │                  │ Model Inference
                │                  ▼
                │       ┌──────────────────────────┐
                │       │  ML Models Directory     │
                │       │  - Longformer (seg)      │
                │       │  - DeBERTa (type)        │
                │       │  - DeBERTa (risk)        │
                │       └──────────────────────────┘
                │
                │ Supabase Client
                │ PostgreSQL
                ▼
┌─────────────────────────────────────────────────────────────┐
│                   Supabase Database                         │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Tables:                                            │  │
│  │  - contracts (user contracts metadata)              │  │
│  │  - clauses (analyzed contract clauses)              │  │
│  │  - reports (analysis summaries)                     │  │
│  │  - analytics (user statistics)                      │  │
│  │  - notifications (user notifications)               │  │
│  │  - user_preferences (user settings)                 │  │
│  │  - auth.users (Supabase auth)                       │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

---

## Component Details

### Frontend (`frontend/`)

**Structure:**
```
frontend/
├── src/
│   ├── app/              # App-level components
│   ├── components/       # Reusable UI components
│   ├── pages/            # Route pages
│   ├── utils/            # Utility functions
│   │   ├── api.ts        # API client functions
│   │   └── pdfExtractor.ts  # PDF text extraction
│   └── main.tsx          # Entry point
```

**Key Features:**

1. **PDF Upload & Text Extraction** (`pages/Upload.tsx`)
   - Drag-and-drop file upload
   - Client-side PDF text extraction using PDF.js
   - Extracts text from all pages
   - Validates file type and size (max 50MB)
   - Stores extracted text in sessionStorage temporarily

2. **Contract Analysis Flow** (`pages/Processing.tsx`)
   - Shows progress indicators during analysis
   - Retrieves text from sessionStorage
   - Calls backend API to trigger ML analysis
   - Displays real-time progress updates
   - Navigates to results page on completion

3. **Results Display** (`pages/Summary.tsx`, `pages/Report.tsx`)
   - Visualizes risk scores and distributions
   - Displays clauses with risk levels
   - Shows recommendations and explanations
   - PDF viewer for original contract

**API Client** (`utils/api.ts`):
- Centralized API request handler
- Authentication token management
- Type-safe interfaces for all API responses
- Error handling and response parsing

**PDF Extraction** (`utils/pdfExtractor.ts`):
- Uses PDF.js library for text extraction
- Extracts text from all pages in parallel
- Returns text content, page count, and metadata
- Validates PDF files before processing

---

### Backend (`backend/`)

**Structure:**
```
backend/
├── server.js           # Main Express server
└── package.json        # Dependencies
```

**Key Responsibilities:**

1. **Authentication** (`/auth/*`)
   - User signup and login via Supabase Auth
   - JWT token validation
   - User profile retrieval
   - Bearer token middleware for protected routes

2. **Contract Management** (`/contracts/*`)
   - Create contract records in database
   - List user's contracts
   - Get contract details with clauses and reports
   - Update contract status

3. **Contract Analysis** (`/contracts/:id/analyze`)
   - Receives contract text from frontend
   - Calls inference service for ML analysis
   - Processes ML results and saves to database
   - Generates human-readable explanations
   - Updates contract status and analytics

4. **AI Q&A** (`/contracts/:id/askai`)
   - Builds context from contract analysis
   - Sends question and context to OpenAI API
   - Returns AI-generated answers about the contract
   - Uses GPT-4o-mini model

5. **Analytics & Preferences**
   - Tracks user contract statistics
   - Manages user preferences (explanation level, profile type)
   - Sends notifications for analysis completion

**Data Processing:**

The backend includes a knowledge base (`CLAUSE_KNOWLEDGE`) that provides:
- Clause type explanations
- Risk level descriptions
- Negotiation recommendations
- Confidence-aware explanations

**Helper Functions:**
- `generateClauseExplanation()`: Creates explanations based on clause type and ML confidence
- `generateWhyRisky()`: Explains why a clause is risky based on risk level and confidence
- `generateSuggestedRewrite()`: Provides actionable negotiation suggestions
- `updateUserAnalytics()`: Updates user statistics after analysis

---

### Inference Service (`inference/`)

**Structure:**
```
inference/
├── server.py          # FastAPI application
├── models.py          # ContractAnalyzer class
├── requirements.txt   # Python dependencies
└── venv/             # Virtual environment
```

**Key Features:**

1. **FastAPI Server** (`server.py`)
   - RESTful API endpoints
   - Health check endpoint
   - CORS configuration for frontend access
   - Model loading on startup
   - Error handling and logging

2. **Contract Analyzer** (`models.py`)
   - Manages three ML models
   - Implements complete analysis pipeline
   - Handles model inference with PyTorch
   - Generates comprehensive reports

**ML Models:**

1. **Longformer Model** (`clause-seg-longformer-FROZEN-v1`)
   - Purpose: Clause segmentation (BIO tagging)
   - Base: `allenai/longformer-base-4096`
   - Input: Full contract text (up to 4096 tokens)
   - Output: BIO labels (B=beginning, o=inside, I=outside)
   - Task: Token classification

2. **DeBERTa Classifier** (`debertclassifier`)
   - Purpose: Clause type classification
   - Base: DeBERTa architecture
   - Input: Individual clause text (up to 512 tokens)
   - Output: Clause type (Termination, Payment, Indemnity, etc.)
   - Task: Sequence classification

3. **DeBERTa Risk Model** (`deberta_risk`)
   - Purpose: Risk level classification
   - Base: DeBERTa architecture
   - Input: Individual clause text (up to 512 tokens)
   - Output: Risk level (Low, Medium, High, Critical)
   - Task: Sequence classification
   - Uses hybrid approach (model + keyword rules)

**Analysis Pipeline:**

```python
def analyze_contract(text: str) -> Dict:
    # Step 1: Segment contract into clauses
    clauses = self.segment_contract(text)
    
    # Step 2: For each clause:
    for clause_text in clauses:
        # Classify clause type
        clause_type, type_conf = self.classify_clause_type(clause_text)
        
        # Classify risk level (with hybrid approach)
        risk_level, risk_conf = self.classify_risk(
            clause_text, 
            clause_type=clause_type, 
            use_hybrid=True
        )
    
    # Step 3: Calculate overall risk score (Confidence-Weighted)
    overall_risk_score = calculate_weighted_risk_score(clauses)
    
    # Step 4: Generate comprehensive report
    report = self._generate_report(clauses, risk_counts, overall_risk_score)
    
    return {
        "status": "success",
        "total_clauses": len(clauses),
        "overall_risk_score": overall_risk_score,
        "risk_distribution": risk_counts,
        "clauses": analyzed_clauses,
        "report": report
    }
```

**Hybrid Risk Classification:**

The risk model uses a hybrid approach combining ML predictions with keyword-based rules:

1. **Base Model Prediction**: DeBERTa provides initial risk probabilities
2. **Keyword Detection**: Scans for critical/high-risk terms
3. **Probability Boosting**: Adjusts probabilities based on keyword matches
4. **Clause Type Context**: Uses clause type to refine risk assessment (e.g. "Indemnity" + "Unlimited" = Critical)
5. **Normalization**: Ensures probabilities sum to 1.0

This approach addresses model bias toward "Medium" risk by boosting predictions when strong risk indicators are present.

---

## Data Flow

### 1. Contract Upload Flow

```
User uploads PDF
    │
    ▼
Frontend validates PDF (type, size)
    │
    ▼
PDF.js extracts text from all pages
    │
    ▼
Text stored in sessionStorage (temporary)
    │
    ▼
Frontend creates contract record via POST /contracts
    │
    ▼
Backend saves contract metadata to Supabase
    │
    ▼
Frontend navigates to /processing?contractId={id}
```

### 2. Contract Analysis Flow

```
Processing page loads
    │
    ▼
Frontend retrieves text from sessionStorage
    │
    ▼
Frontend calls POST /contracts/:id/analyze with text
    │
    ▼
Backend verifies contract ownership
    │
    ▼
Backend updates contract status to "processing"
    │
    ▼
Backend sends POST /analyze to Inference Service
    │
    ▼
Inference Service:
  ├─ Step 1: Longformer segments text into clauses (Divide & Conquer)
  ├─ Step 2: DeBERTa classifies clause type for each clause
  ├─ Step 3: DeBERTa classifies risk level for each clause
  ├─ Step 4: Calculates overall risk score
  └─ Step 5: Generates comprehensive report
    │
    ▼
Inference Service returns analysis results
    │
    ▼
Backend processes results:
  ├─ Generates human-readable explanations
  ├─ Maps ML outputs to database schema
  ├─ Saves clauses to database
  ├─ Saves report to database
  ├─ Updates contract status to "completed"
  ├─ Updates user analytics
  └─ Creates notification
    │
    ▼
Backend returns success response to frontend
    │
    ▼
Frontend navigates to /summary/:id
```

### 3. Results Display Flow

```
User navigates to summary page
    │
    ▼
Frontend calls GET /contracts/:id
    │
    ▼
Backend retrieves:
  ├─ Contract metadata
  ├─ Report (risk summary, recommendations)
  └─ Clauses (all analyzed clauses with details)
    │
    ▼
Frontend displays:
  ├─ Overall risk score visualization
  ├─ Risk distribution charts
  ├─ Clause list with filtering/sorting
  ├─ Detailed clause explanations
  └─ PDF viewer for original contract
```

---

## Contract Analysis Pipeline

### Detailed Step-by-Step Process

#### Step 1: Contract Segmentation (Longformer)

**Input**: Raw contract text (can be very long)

**Process**:
1. Text is tokenized using Longformer tokenizer (max 4096 tokens)
2. Token classification model predicts BIO labels for each token:
   - `B` (Beginning): Start of a new clause
   - `o` (Inside): Continuation of current clause
   - `I` (Outside): Not part of a clause
3. Offset mapping is used to map token positions back to original text
4. Clauses are extracted by finding boundaries marked with `B` tags
5. Post-processing:
   - Merges very short clauses (< 5 words) with previous clause
   - Cleans up whitespace and formatting

**Output**: List of clause text strings

**Example**:
```
Input: "This Agreement is entered into on [DATE]. Section 1. Payment Terms. 
The Client shall pay $10,000 within 30 days. Section 2. Confidentiality..."

Output: [
  "This Agreement is entered into on [DATE].",
  "Section 1. Payment Terms. The Client shall pay $10,000 within 30 days.",
  "Section 2. Confidentiality..."
]
```

#### Step 2: Clause Type Classification (DeBERTa)

**Input**: Individual clause text

**Process**:
1. Clause text is tokenized (max 512 tokens)
2. DeBERTa classifier processes the text
3. Model outputs probability distribution over clause types
4. Highest probability type is selected
5. Confidence score is extracted from the probability

**Output**: 
- Clause type (e.g., "Termination", "Payment", "Indemnity")
- Confidence score (0.0 to 1.0)

#### Step 3: Risk Level Classification (DeBERTa + Hybrid)

**Input**: Individual clause text + optional clause type

**Process**:

**A. Base Model Prediction**:
1. Clause text is tokenized (max 512 tokens)
2. DeBERTa risk model processes the text
3. Model outputs probability distribution: [Low, Medium, High, Critical]

**B. Hybrid Approach (Keyword Boosting)**:
1. Scans clause text for risk indicators:
   - **Critical terms**: "indemnify", "unlimited liability", "waive all rights", "perpetuity", etc.
   - **High terms**: "terminate immediately", "binding arbitration", "non-compete", etc.
2. Counts keyword matches
3. Applies clause-type-specific rules (e.g. Indemnity gets boosted)
4. Adjusts probabilities based on findings
5. Normalizes probabilities to sum to 1.0

**Output**:
- Risk level (Low, Medium, High, Critical)
- Confidence score (0.0 to 1.0)

#### Step 4: Overall Risk Score Calculation

**Process**:
1. Each clause contributes to overall score based on risk level:
   - Low = 20 points
   - Medium = 40 points
   - High = 70 points
   - Critical = 100 points

2. **Confidence-Weighted Calculation**:
   - Clauses with higher confidence (and especially High/Critical ones) have more weight in the final score.

3. Score is clamped to 0-100 range

#### Step 5: Report Generation

**Process**:
1. **Contract Overview**: Counts total clauses, top clause types, and risk distribution.
2. **Key Risky Clauses**: Identifies top 10 most risky clauses for immediate review.
3. **Overall Assessment**: Determines "Safe", "Moderate", or "Critical" based on clause distribution.
4. **Markdown Report**: Generates formatted markdown for download/viewing.

---

## Model Integration

### Model Loading

The inference service loads all three models at startup:

```python
class ContractAnalyzer:
    def __init__(self, models_dir: str = "../models"):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        
        # Load segmentation model (Longformer)
        self._load_segmentation_model()
        
        # Load classification model (DeBERTa)
        self._load_classification_model()
        
        # Load risk model (DeBERTa)
        self._load_risk_model()
```

**Model Paths**:
- Segmentation: `models/clause-seg-longformer-FROZEN-v1/`
- Classification: `models/debertclassifier/`
- Risk: `models/deberta_risk/`

### Model Inference

All models run in evaluation mode (`model.eval()`) with gradient computation disabled (`torch.no_grad()`) for efficient inference.

**Device Selection**:
- Automatically uses GPU (CUDA) if available
- Falls back to CPU if GPU not available
- Models are moved to selected device after loading

---

## API Endpoints

### Backend API (Port 5000)

#### Authentication
- `POST /auth/signup` - Create new user account
- `POST /auth/login` - Authenticate user
- `GET /auth/me` - Get current user profile

#### Contracts
- `POST /contracts` - Create new contract record
- `GET /contracts` - List all user's contracts
- `GET /contracts/:id` - Get contract with details (clauses, report)
- `POST /contracts/:id/analyze` - Trigger ML analysis
- `POST /contracts/:id/askai` - Ask AI question about contract

#### Analytics
- `GET /analytics/overview` - Get user analytics summary

#### Notifications
- `GET /notifications` - List user notifications

#### Preferences
- `GET /me/preferences` - Get user preferences
- `PUT /me/preferences` - Update user preferences

#### Health
- `GET /health` - Health check endpoint

### Inference Service API (Port 8001)

#### Analysis
- `POST /analyze` - Complete contract analysis pipeline
- `POST /segment` - Segment contract only (no classification)

#### Health
- `GET /health` - Health check with model status

---

## Database Schema

### Tables

#### `contracts`
Stores contract metadata for each uploaded contract.
- Columns: `id, user_id, name, type, upload_date, page_count, overall_risk_score, status`

#### `clauses`
Stores individual analyzed clauses from contracts.
- Columns: `id, contract_id, content, clause_type, risk_level, risk_confidence, explanation`

#### `reports`
Stores analysis summaries and reports.
- Columns: `id, contract_id, summary_risk_counts, overview, markdown_report`

#### `analytics`
User-level analytics summary.
- Columns: `user_id, total_contracts, high_risk_count, ...`

#### `notifications`
User notifications.
- Columns: `id, user_id, type, message, is_read`

#### `user_preferences`
User settings and preferences.
- Columns: `user_id, explanation_detail_level, auto_save_analyses`

---

## Authentication & Security

### Authentication Flow

1. **User Registration/Login**: Uses Supabase Auth to generate JWT.
2. **Token Storage**: Frontend stores JWT in localStorage `auth_token`.
3. **Token Validation**: Backend verifies JWT with Supabase on every protected request.

### Security Features

1. **Row Level Security (RLS)**: Database policies ensure users can ONLY access their own contracts.
2. **CORS Configuration**: Strict CORS policies for API access.
3. **Input Validation**: File size, type, and content validation.

---

## Deployment Architecture

### Development Setup

1. **Start Inference Service**: `.\start-inference.ps1` (Port 8001)
2. **Start Backend**: `.\start-backend.ps1` (Port 5000)
3. **Start Frontend**: `.\start-frontend.ps1` (Port 5173)

### Production Deployment

- **Frontend**: Static hosting (Vercel/Netlify).
- **Backend**: Node.js cloud hosting (EC2/Heroku).
- **Inference Service**: Python/GPU cloud hosting (EC2/GCP).
- **Database**: Supabase managed PostgreSQL.

### Environment Variables

**Backend** (`.env`):
```
PORT=5000
INFERENCE_URL=http://localhost:8001
SUPABASE_URL=...
SUPABASE_KEY=...
OPENAI_API_KEY=...
```

**Inference Service**:
```
INFERENCE_PORT=8001
```

---

## Conclusion

ClariContract is a sophisticated ML-powered contract analysis system designed for accuracy, speed, and privacy. The modular architecture ensures that heavy ML processing is isolated from the user-facing application, providing a seamless and responsive experience while delivering deep legal insights.
