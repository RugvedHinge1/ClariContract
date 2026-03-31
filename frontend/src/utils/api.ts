/**
 * API Client for ClariContract Backend
 * Handles authentication and all backend API calls
 */

const API_BASE_URL = "http://127.0.0.1:5000";

/**
 * Get auth token from localStorage
 */
function getAuthToken(): string | null {
  return localStorage.getItem("auth_token");
}

/**
 * Make authenticated API request
 */
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();
  
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Request failed" }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

// ==================== Contracts API ====================

export interface Contract {
  id: string;
  name: string;
  type: string;
  upload_date: string;
  page_count: number;
  overall_risk_score: number;
  status: "uploaded" | "processing" | "ready" | "failed";
}

export interface Report {
  id: string;
  contract_id: string;
  summary_high_risk: number;
  summary_medium_risk: number;
  summary_low_risk: number;
  summary_critical_risk?: number;
  recommendation: "not-recommended" | "review-carefully" | "generally-safe";
  overview?: string;
  markdown_report?: string;
  key_risky_clauses?: Array<{
    id: number;
    clause_type: string;
    risk_level: string;
    risk_confidence: number;
    text_preview: string;
  }>;
  raw_json?: any;
}

export interface Clause {
  id: string;
  contract_id: string;
  title: string;
  content: string;
  risk_level: "high" | "medium" | "low" | "critical";
  explanation: string;
  why_risky: string;
  suggested_rewrite: string;
  page_number: number;
  is_negotiable: boolean;
  clause_number?: number;
  clause_type?: string;
  clause_type_confidence?: number;
  risk_confidence?: number;
}

export interface ContractWithDetails {
  contract: Contract;
  report: Report | null;
  clauses: Clause[];
}

/**
 * Create a new contract
 */
export async function createContract(data: {
  name: string;
  type?: string;
  pageCount?: number;
  storagePath?: string;
  overallRiskScore?: number;
  status?: string;
}): Promise<{ contract: Contract }> {
  return apiRequest("/contracts", {
    method: "POST",
    body: JSON.stringify({
      name: data.name,
      type: data.type,
      page_count: data.pageCount,
      storage_path: data.storagePath,
      overall_risk_score: data.overallRiskScore,
      status: data.status || "uploaded",
    }),
  });
}

/**
 * Get all contracts for current user
 */
export async function getContracts(): Promise<{ contracts: Contract[] }> {
  return apiRequest("/contracts");
}

/**
 * Get contract by ID with full details
 */
export async function getContractById(id: string): Promise<ContractWithDetails> {
  return apiRequest(`/contracts/${id}`);
}

/**
 * Analyze a contract using ML pipeline
 */
export async function analyzeContract(
  contractId: string,
  text: string
): Promise<{
  status: string;
  contract_id: string;
  total_clauses: number;
  overall_risk_score: number;
  risk_distribution: {
    Low: number;
    Medium: number;
    High: number;
    Critical: number;
  };
}> {
  return apiRequest(`/contracts/${contractId}/analyze`, {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}

// ==================== Analytics API ====================

export interface Analytics {
  user_id: string;
  total_contracts: number;
  high_risk_count: number;
  medium_risk_count: number;
  low_risk_count: number;
  last_analyzed_at: string | null;
}

/**
 * Get analytics overview for current user
 */
export async function getAnalytics(): Promise<{ analytics: Analytics }> {
  return apiRequest("/analytics/overview");
}

// ==================== Notifications API ====================

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

/**
 * Get all notifications for current user
 */
export async function getNotifications(): Promise<{ notifications: Notification[] }> {
  return apiRequest("/notifications");
}

/**
 * Mark notifications as read
 */
export async function markNotificationsRead(ids?: string[]): Promise<{ success: boolean }> {
  return apiRequest("/notifications/mark-read", {
    method: "POST",
    body: JSON.stringify({ ids }),
  });
}

// ==================== User Preferences API ====================

export interface UserPreferences {
  explanation_detail_level: "simple" | "balanced" | "detailed" | "expert";
  auto_save_analyses: boolean;
  show_negotiation_suggestions: boolean;
  profile_type: string | null;
}

/**
 * Get user preferences
 */
export async function getPreferences(): Promise<{ preferences: UserPreferences }> {
  return apiRequest("/me/preferences");
}

/**
 * Update user preferences
 */
export async function updatePreferences(data: {
  explanationDetailLevel?: "simple" | "balanced" | "detailed" | "expert";
  autoSaveAnalyses?: boolean;
  showNegotiationSuggestions?: boolean;
  profileType?: string;
}): Promise<{ preferences: UserPreferences }> {
  return apiRequest("/me/preferences", {
    method: "PUT",
    body: JSON.stringify({
      explanationDetailLevel: data.explanationDetailLevel,
      autoSaveAnalyses: data.autoSaveAnalyses,
      showNegotiationSuggestions: data.showNegotiationSuggestions,
      profileType: data.profileType,
    }),
  });
}

// ==================== User Profile API ====================

export interface UserProfile {
  id: string;
  email: string;
  name: string | null;
}

/**
 * Get current user profile
 */
export async function getProfile(): Promise<{ user: UserProfile }> {
  return apiRequest("/auth/me");
}

// ==================== AskAI API ====================

export interface AskAIResponse {
  success: boolean;
  question: string;
  answer: string;
  contract_id: string;
  contract_name: string;
  timestamp: string;
}

/**
 * Ask AI a question about a contract
 */
export async function askContractAI(
  contractId: string,
  question: string
): Promise<AskAIResponse> {
  return apiRequest(`/contracts/${contractId}/askai`, {
    method: "POST",
    body: JSON.stringify({ question }),
  });
}

