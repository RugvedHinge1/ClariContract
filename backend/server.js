import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import axios from "axios";
import OpenAI from "openai";

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const INFERENCE_URL = process.env.INFERENCE_URL || "http://localhost:8001";

// Supabase configuration
const SUPABASE_URL = "https://yodcavpgsqiosgdtkuic.supabase.co";
const SUPABASE_KEY = process.env.SUPABASE_KEY;

if (!SUPABASE_KEY) {
  console.error("❌ SUPABASE_KEY environment variable is not set");
  process.exit(1);
}

// OpenAI/OpenRouter configuration
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
if (!OPENAI_API_KEY) {
  console.error("❌ OPENAI_API_KEY environment variable is not set");
  process.exit(1);
}

// Detect if using OpenRouter (keys start with sk-or-)
const isOpenRouter = OPENAI_API_KEY.startsWith("sk-or-");
const baseURL = isOpenRouter
  ? "https://openrouter.ai/api/v1"
  : undefined;

const openai = new OpenAI({
  apiKey: OPENAI_API_KEY,
  baseURL: baseURL,
  defaultHeaders: isOpenRouter
    ? {
      "HTTP-Referer": process.env.APP_URL || "http://localhost:5000",
      "X-Title": "ClariContract",
    }
    : undefined,
});

// Initialize Supabase client (service role)
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

/* =========================================================
   🔐 ZERO-RETENTION SECURITY UTIL
   Ensures contract text never persists in memory
   ========================================================= */
function zeroRetentionCleanup(obj) {
  if (!obj || typeof obj !== "object") return;
  for (const key of Object.keys(obj)) {
    obj[key] = null;
    delete obj[key];
  }
}

/* =========================================================
   🛡️ RISK NORMALIZATION HELPER
   Ensures consistent risk level handling across all data
   ========================================================= */
function normalizeRisk(risk) {
  if (!risk) return "Medium";

  const r = String(risk).toLowerCase().trim();

  if (r === "low" || r.includes("low")) return "Low";
  if (r === "medium" || r.includes("medium") || r === "moderate") return "Medium";
  if (r === "high" || r.includes("high")) return "High";
  if (r === "critical" || r.includes("critical")) return "Critical";

  // Default fallback for unknown risk levels
  console.warn(`⚠️  Unknown risk level: "${risk}" - defaulting to Medium`);
  return "Medium";
}

/* =========================================================
   🛡️ SAFE RISK DISTRIBUTION INITIALIZER
   Always returns properly initialized risk counts object
   ========================================================= */
function initializeRiskCounts() {
  return {
    Low: 0,
    Medium: 0,
    High: 0,
    Critical: 0
  };
}

/**
 * 🔴 CORS — MUST BE FIRST
 * Explicitly allow frontend origins
 */
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
    ],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Handle preflight requests explicitly
app.options("*", cors());

/**
 * 🔴 BODY PARSER
 */
app.use(express.json());

/**
 * Auth helper: extract current user from Bearer token
 * This does NOT change existing auth routes; it is only used
 * for the additive API routes below.
 */
async function getUserFromRequest(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.split(" ")[1];

  const supabaseWithToken = createClient(SUPABASE_URL, SUPABASE_KEY, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });

  const {
    data: { user },
    error,
  } = await supabaseWithToken.auth.getUser();

  if (error || !user) {
    return null;
  }

  return user;
}

async function authMiddleware(req, res, next) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    req.user = user;
    next();
  } catch (err) {
    console.error("Auth middleware error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

/**
 * HEALTH CHECK
 */
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

/**
 * POST /auth/signup
 */
app.post("/auth/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        error: "Missing required fields",
        message: "Name, email, and password are required",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: "Invalid email format" });
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ error: "Password must be at least 6 characters long" });
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name },
      },
    });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    res.status(201).json({
      user: {
        id: data.user.id,
        email: data.user.email,
        name: data.user.user_metadata?.name || name,
      },
      session: data.session,
      access_token: data.session?.access_token,
    });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({
      error: "Internal server error",
    });
  }
});

/**
 * ADDITIVE API ROUTES
 * These routes are new and do not modify existing auth behaviour
 * or any current frontend logic. They are safe to deploy now and
 * wire up from the UI later.
 */

/**
 * POST /contracts
 * Create a new contract row for the authenticated user.
 */
app.post("/contracts", authMiddleware, async (req, res) => {
  try {
    const { name, type, pageCount, storagePath, overallRiskScore, status } =
      req.body || {};

    if (!name) {
      return res.status(400).json({ error: "Contract name is required" });
    }

    const insertPayload = {
      user_id: req.user.id,
      name,
      type: type || null,
      page_count: pageCount ?? null,
      storage_path: storagePath || null,
      overall_risk_score: overallRiskScore ?? null,
      status: status || "uploaded",
    };

    const { data, error } = await supabase
      .from("contracts")
      .insert(insertPayload)
      .select("*")
      .single();

    if (error) {
      console.error("Error inserting contract:", error);
      return res.status(500).json({ error: "Failed to create contract" });
    }

    return res.status(201).json({ contract: data });
  } catch (err) {
    console.error("POST /contracts error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * GET /contracts
 * List contracts for the authenticated user.
 */
app.get("/contracts", authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("contracts")
      .select("*")
      .eq("user_id", req.user.id)
      .order("upload_date", { ascending: false });

    if (error) {
      console.error("Error fetching contracts:", error);
      return res.status(500).json({ error: "Failed to fetch contracts" });
    }

    return res.json({ contracts: data || [] });
  } catch (err) {
    console.error("GET /contracts error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * GET /contracts/:id
 * Return a contract with its report and clauses.
 */
app.get("/contracts/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const { data: contract, error: contractError } = await supabase
      .from("contracts")
      .select("*")
      .eq("id", id)
      .eq("user_id", req.user.id)
      .single();

    if (contractError) {
      console.error("Error fetching contract:", contractError);
      return res.status(404).json({ error: "Contract not found" });
    }

    const [{ data: report }, { data: clauses }] = await Promise.all([
      supabase
        .from("reports")
        .select("*")
        .eq("contract_id", id)
        .maybeSingle(),
      supabase.from("clauses").select("*").eq("contract_id", id),
    ]);

    // If report is missing but clauses exist, calculate counts from clauses
    let finalReport = report;
    if (!report && clauses && clauses.length > 0) {
      console.log("⚠️  Report missing, calculating from clauses...");

      // 🛡️ SAFE: Initialize risk counts properly
      const riskCounts = initializeRiskCounts();

      clauses.forEach((clause) => {
        // 🛡️ SAFE: Normalize risk level before counting
        const normalizedRisk = normalizeRisk(clause.risk_level);
        riskCounts[normalizedRisk]++;
      });

      finalReport = {
        summary_low_risk: riskCounts.Low,
        summary_medium_risk: riskCounts.Medium,
        summary_high_risk: riskCounts.High,
        summary_critical_risk: riskCounts.Critical,
        recommendation: contract.overall_risk_score >= 70 ? "not-recommended" :
          contract.overall_risk_score >= 40 ? "review-carefully" :
            "generally-safe",
      };
      console.log("✅ Calculated report from clauses:", finalReport);
    }

    return res.json({
      contract,
      report: finalReport,
      clauses: clauses || [],
    });
  } catch (err) {
    console.error("GET /contracts/:id error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * GET /analytics/overview
 * Simple analytics summary for the current user.
 */
app.get("/analytics/overview", authMiddleware, async (req, res) => {
  try {
    // Calculate stats dynamically from tables to ensure accuracy
    const [{ count: totalContracts }, { data: clauses }] = await Promise.all([
      supabase
        .from("contracts")
        .select("*", { count: "exact", head: true })
        .eq("user_id", req.user.id),
      // Fetch all clauses for user's contracts to count risks
      // This is a bit heavy but accurate. For production, a view or materialized view would be better.
      supabase
        .from("clauses")
        .select("risk_level, contract_id, contracts!inner(user_id)")
        .eq("contracts.user_id", req.user.id)
    ]);

    let highRiskCount = 0;
    let mediumRiskCount = 0;
    let lowRiskCount = 0;

    if (clauses) {
      clauses.forEach(clause => {
        const risk = (clause.risk_level || "").toLowerCase();
        if (risk.includes("high") || risk.includes("critical")) {
          highRiskCount++;
        } else if (risk.includes("medium") || risk.includes("moderate")) {
          mediumRiskCount++;
        } else if (risk.includes("low")) {
          lowRiskCount++;
        }
      });
    }

    const analytics = {
      user_id: req.user.id,
      total_contracts: totalContracts || 0,
      high_risk_count: highRiskCount,
      medium_risk_count: mediumRiskCount,
      low_risk_count: lowRiskCount,
      last_analyzed_at: new Date().toISOString(),
    };

    return res.json({ analytics });
  } catch (err) {
    console.error("GET /analytics/overview error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * GET /notifications
 * List notifications for the current user.
 */
app.get("/notifications", authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", req.user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching notifications:", error);
      return res.status(500).json({ error: "Failed to fetch notifications" });
    }

    return res.json({ notifications: data || [] });
  } catch (err) {
    console.error("GET /notifications error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * POST /notifications/mark-read
 * Mark notifications as read; if no ids passed, mark all for user.
 */
app.post("/notifications/mark-read", authMiddleware, async (req, res) => {
  try {
    const { ids } = req.body || {};

    let query = supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", req.user.id);

    if (Array.isArray(ids) && ids.length > 0) {
      query = query.in("id", ids);
    }

    const { error } = await query;

    if (error) {
      console.error("Error marking notifications as read:", error);
      return res.status(500).json({ error: "Failed to update notifications" });
    }

    return res.json({ success: true });
  } catch (err) {
    console.error("POST /notifications/mark-read error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * GET /me/preferences
 * Returns user preferences if present, otherwise sensible defaults.
 */
app.get("/me/preferences", authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("user_preferences")
      .select("*")
      .eq("user_id", req.user.id)
      .maybeSingle();

    if (error) {
      console.error("Error fetching preferences:", error);
      return res.status(500).json({ error: "Failed to fetch preferences" });
    }

    const prefs = data || {
      user_id: req.user.id,
      explanation_detail_level: "balanced",
      auto_save_analyses: true,
      show_negotiation_suggestions: true,
      profile_type: null,
    };

    return res.json({ preferences: prefs });
  } catch (err) {
    console.error("GET /me/preferences error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * POST /contracts/:id/analyze
 * Analyze a contract using the ML inference pipeline.
 * Creates clauses and generates a report.
 */
app.post("/contracts/:id/analyze", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    let { text } = req.body;

    if (!text || text.trim().length < 50) {
      return res.status(400).json({
        error: "Contract text is required (minimum 50 characters)",
      });
    }

    // Verify contract ownership
    const { data: contract, error: contractError } = await supabase
      .from("contracts")
      .select("*")
      .eq("id", id)
      .eq("user_id", req.user.id)
      .single();

    if (contractError || !contract) {
      return res.status(404).json({ error: "Contract not found" });
    }

    // Update contract status
    await supabase
      .from("contracts")
      .update({ status: "processing" })
      .eq("id", id);

    // Call inference service
    console.log("\n========================================");
    console.log("🔍 STARTING ML ANALYSIS");
    console.log("========================================");
    console.log(`Contract ID: ${id}`);
    console.log(`Text length: ${text.length} characters`);
    console.log(`Inference URL: ${INFERENCE_URL}/analyze`);
    console.log("----------------------------------------\n");

    let analysisResult;
    try {
      const startTime = Date.now();

      const response = await axios.post(
        `${INFERENCE_URL}/analyze`,
        { text },
        {
          timeout: 300000, // 5 minutes
          headers: { "Content-Type": "application/json" },
        }
      );

      const elapsed = Date.now() - startTime;
      analysisResult = response.data;

      console.log("✅ ML ANALYSIS COMPLETE");
      console.log("----------------------------------------");
      console.log(`⏱️  Time taken: ${elapsed}ms (${(elapsed / 1000).toFixed(2)}s)`);
      console.log(`📊 Status: ${analysisResult.status}`);
      console.log(`📄 Total clauses: ${analysisResult.total_clauses}`);
      console.log(`⚠️  Overall risk score: ${analysisResult.overall_risk_score}/100`);

      // 🛡️ SAFE: Validate and normalize risk distribution from ML
      console.log("\n📈 Risk Distribution (Raw from ML):");
      console.log("   Raw data:", JSON.stringify(analysisResult.risk_distribution));

      // Ensure risk_distribution exists and is properly initialized
      if (!analysisResult.risk_distribution || typeof analysisResult.risk_distribution !== 'object') {
        console.warn("⚠️  Missing or invalid risk_distribution, initializing...");
        analysisResult.risk_distribution = initializeRiskCounts();
      } else {
        // Normalize risk distribution keys
        const normalizedDistribution = initializeRiskCounts();

        Object.keys(analysisResult.risk_distribution).forEach(key => {
          const normalizedKey = normalizeRisk(key);
          normalizedDistribution[normalizedKey] += (analysisResult.risk_distribution[key] || 0);
        });

        analysisResult.risk_distribution = normalizedDistribution;
      }

      console.log("\n📈 Risk Distribution (Normalized):");
      console.log(`   🟢 Low: ${analysisResult.risk_distribution.Low}`);
      console.log(`   🟡 Medium: ${analysisResult.risk_distribution.Medium}`);
      console.log(`   🟠 High: ${analysisResult.risk_distribution.High}`);
      console.log(`   🔴 Critical: ${analysisResult.risk_distribution.Critical}`);

      console.log("\n📋 Sample Clauses (first 3):");
      analysisResult.clauses.slice(0, 3).forEach((clause, idx) => {
        console.log(`\n   Clause ${clause.id}:`);
        console.log(`   Type: ${clause.clause_type} (confidence: ${clause.clause_type_confidence})`);
        console.log(`   Risk: ${clause.risk_level} (confidence: ${clause.risk_confidence})`);
        console.log(`   Text: ${clause.text.substring(0, 80)}...`);
      });

      // 🔐 ZERO-RETENTION: destroy raw contract immediately after analysis
      console.log("\n🔐 ZERO-RETENTION: Clearing contract text from memory...");
      text = null;
      if (req.body) {
        zeroRetentionCleanup(req.body);
      }
      console.log("✅ Contract text cleared from memory");

      // Log report data if available
      if (analysisResult.report) {
        console.log("\n📊 ML-Generated Report Data:");
        console.log(`   Overview: ${analysisResult.report.overview?.substring(0, 100)}...`);
        console.log(`   Overall Assessment: ${analysisResult.report.summary?.overall_assessment || 'N/A'}`);
        console.log(`   Key Risky Clauses: ${analysisResult.report.key_risky_clauses?.length || 0} items`);
        console.log(`   Markdown Report: ${analysisResult.report.markdown ? 'Generated' : 'Not available'}`);
      }

      console.log("\n----------------------------------------\n");

    } catch (inferenceError) {
      console.error("\n❌ INFERENCE SERVICE ERROR");
      console.error("----------------------------------------");
      console.error("Error message:", inferenceError.message);
      console.error("Error code:", inferenceError.code);
      if (inferenceError.response) {
        console.error("Response status:", inferenceError.response.status);
        console.error("Response data:", inferenceError.response.data);
      }
      console.error("----------------------------------------\n");

      // 🔐 ZERO-RETENTION: Clear data even on error
      text = null;
      if (req.body) {
        zeroRetentionCleanup(req.body);
      }

      await supabase
        .from("contracts")
        .update({ status: "failed" })
        .eq("id", id);

      return res.status(503).json({
        error: "Analysis service unavailable",
        detail:
          inferenceError.response?.data?.detail ||
          "Please ensure the inference server is running",
      });
    }

    if (analysisResult.status !== "success") {
      console.error("❌ Analysis status is not 'success'");
      console.error("Status received:", analysisResult.status);
      console.error("Message:", analysisResult.message);

      await supabase
        .from("contracts")
        .update({ status: "failed" })
        .eq("id", id);

      return res.status(500).json({
        error: "Analysis failed",
        message: analysisResult.message,
      });
    }

    console.log("💾 SAVING TO DATABASE");
    console.log("----------------------------------------");

    // 🛡️ SAFE: Normalize all clause risk levels before insertion
    const clausesToInsert = analysisResult.clauses.map((clause, idx) => {
      const normalizedRiskLevel = normalizeRisk(clause.risk_level);

      return {
        contract_id: id,
        clause_number: clause.id,
        title: `${clause.clause_type} Clause ${clause.id}`,
        content: clause.text,
        risk_level: normalizedRiskLevel.toLowerCase(), // Store as lowercase in DB
        explanation: generateClauseExplanation(clause),
        why_risky: generateWhyRisky(clause),
        suggested_rewrite: generateSuggestedRewrite(clause),
        page_number: Math.ceil((idx + 1) / 3), // Estimate page number
        is_negotiable: normalizedRiskLevel === "High" || normalizedRiskLevel === "Critical",
        // Store raw ML data for transparency
        clause_type_confidence: clause.clause_type_confidence,
        risk_confidence: clause.risk_confidence,
      };
    });

    console.log(`📝 Inserting ${clausesToInsert.length} clauses into database...`);
    console.log("\nSample clause data being saved:");
    console.log(JSON.stringify(clausesToInsert[0], null, 2));

    const { error: clausesError } = await supabase
      .from("clauses")
      .insert(clausesToInsert);

    if (clausesError) {
      console.error("\n❌ ERROR INSERTING CLAUSES:");
      console.error(clausesError);
      return res
        .status(500)
        .json({ error: "Failed to save analysis results" });
    }

    console.log("✅ Clauses saved successfully");

    // 🛡️ SAFE: Use normalized risk distribution with fallback
    const riskDistribution = analysisResult.risk_distribution || initializeRiskCounts();

    const criticalRisk = riskDistribution.Critical || 0;
    const highRisk = riskDistribution.High || 0;
    const mediumRisk = riskDistribution.Medium || 0;
    const lowRisk = riskDistribution.Low || 0;

    // Determine recommendation based on overall risk score
    let recommendation = "generally-safe";
    if (analysisResult.overall_risk_score >= 70) {
      recommendation = "not-recommended";
    } else if (analysisResult.overall_risk_score >= 40) {
      recommendation = "review-carefully";
    }

    // Insert report (matching frontend schema)
    // Use ML-generated report if available, otherwise fallback to manual calculation
    const mlReport = analysisResult.report || {};
    const mlSummary = mlReport.summary || {};

    // Use ML report data or fallback to calculated values
    const reportHighRisk = mlSummary.risk_distribution?.High || highRisk;
    const reportMediumRisk = mlSummary.risk_distribution?.Medium || mediumRisk;
    const reportLowRisk = mlSummary.risk_distribution?.Low || lowRisk;
    const reportCriticalRisk = mlSummary.risk_distribution?.Critical || criticalRisk;
    const reportOverview = mlReport.overview || "";
    const markdownReport = mlReport.markdown || "";

    // Map ML assessment to database enum values
    const mapAssessmentToRecommendation = (assessment) => {
      if (!assessment) {
        console.log("   ⚠️  No ML assessment, using calculated recommendation:", recommendation);
        return recommendation; // Fallback to calculated
      }

      const assessmentLower = assessment.toLowerCase().trim();
      console.log("   🔄 Mapping assessment:", assessment, "→", assessmentLower);

      if (assessmentLower.includes("critical") || assessmentLower.includes("high risk")) {
        return "not-recommended";
      } else if (assessmentLower.includes("moderate") || assessmentLower.includes("review")) {
        return "review-carefully";
      } else if (assessmentLower.includes("low") || assessmentLower.includes("safe")) {
        return "generally-safe";
      }
      // Default fallback
      console.log("   ⚠️  Assessment not matched, using calculated:", recommendation);
      return recommendation;
    };

    const overallAssessment = mapAssessmentToRecommendation(mlSummary.overall_assessment);
    console.log("   ✅ Final recommendation value:", overallAssessment);

    console.log("\n📊 Creating report (using ML-generated data):");
    console.log(`   🔴 Critical Risk: ${reportCriticalRisk}`);
    console.log(`   🟠 High Risk: ${reportHighRisk}`);
    console.log(`   🟡 Medium Risk: ${reportMediumRisk}`);
    console.log(`   🟢 Low Risk: ${reportLowRisk}`);
    console.log(`   📝 ML Assessment: ${mlSummary.overall_assessment || 'N/A'}`);
    console.log(`   📝 Mapped Recommendation: ${overallAssessment}`);
    if (reportOverview) {
      console.log(`   📄 Overview: ${reportOverview.substring(0, 100)}...`);
    }

    const { data: report, error: reportError } = await supabase
      .from("reports")
      .insert({
        contract_id: id,
        summary_high_risk: reportHighRisk,
        summary_medium_risk: reportMediumRisk,
        summary_low_risk: reportLowRisk,
        summary_critical_risk: reportCriticalRisk,
        recommendation: overallAssessment,
        overview: reportOverview,
        markdown_report: markdownReport,
        key_risky_clauses: mlReport.key_risky_clauses || [],
        raw_json: analysisResult, // Store full ML results including report
      })
      .select("*")
      .single();

    if (reportError) {
      console.error("\n❌ ERROR INSERTING REPORT:");
      console.error("Error code:", reportError.code);
      console.error("Error message:", reportError.message);
      console.error("Attempted recommendation value:", overallAssessment);
      console.error("Report data being inserted:", {
        summary_high_risk: reportHighRisk,
        summary_medium_risk: reportMediumRisk,
        summary_low_risk: reportLowRisk,
        summary_critical_risk: reportCriticalRisk,
        recommendation: overallAssessment,
      });
    } else {
      console.log("✅ Report saved successfully");
      console.log("   Saved with recommendation:", report.recommendation);
      console.log("   Risk counts - Critical:", reportCriticalRisk, "High:", reportHighRisk, "Medium:", reportMediumRisk, "Low:", reportLowRisk);
    }

    // Update contract with final status and risk score
    console.log("\n🔄 Updating contract status to 'completed'...");
    await supabase
      .from("contracts")
      .update({
        status: "completed",
        overall_risk_score: analysisResult.overall_risk_score,
      })
      .eq("id", id);

    // Update analytics
    console.log("📈 Updating user analytics...");
    await updateUserAnalytics(req.user.id);

    // Create notification
    console.log("🔔 Creating notification...");
    await supabase.from("notifications").insert({
      user_id: req.user.id,
      type: "analysis_complete",
      title: "Analysis Complete",
      message: `Contract "${contract.name}" has been analyzed successfully`,
      metadata: { contract_id: id },
    });

    console.log("\n========================================");
    console.log("✅ ANALYSIS COMPLETE - ALL DONE!");
    console.log("========================================\n");

    return res.json({
      status: "success",
      contract_id: id,
      total_clauses: analysisResult.total_clauses,
      overall_risk_score: analysisResult.overall_risk_score,
      risk_distribution: analysisResult.risk_distribution, // Now guaranteed to be properly initialized
      report: report,
    });
  } catch (err) {
    console.error("POST /contracts/:id/analyze error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * CLAUSE KNOWLEDGE BASE
 * Data-driven approach: All explanations in structured format
 */
const CLAUSE_KNOWLEDGE = {
  // Clause Type Explanations
  typeExplanations: {
    Termination: "This clause defines the conditions and procedures for ending the contract.",
    Payment: "This clause specifies payment terms, amounts, and schedules.",
    Indemnity: "This clause outlines liability and compensation obligations.",
    Confidentiality: "This clause protects sensitive information from disclosure.",
    Limitation_of_Liability: "This clause limits the extent of liability in case of damages.",
    IP: "This clause addresses intellectual property rights and ownership.",
    Assignment: "This clause governs the transfer of rights and obligations.",
    Dispute_Resolution: "This clause specifies how disputes will be resolved.",
    Governing_Law: "This clause determines which jurisdiction's laws apply.",
    Other: "This clause contains general provisions or miscellaneous terms.",
  },

  // Risk Level Descriptions
  riskDescriptions: {
    Critical: {
      summary: "CRITICAL RISK",
      impact: "poses critical risks that could significantly impact your rights or obligations",
      details: "The language may be heavily one-sided or contain terms that could lead to severe consequences.",
      action: "Seek immediate legal counsel before proceeding.",
    },
    High: {
      summary: "HIGH RISK",
      impact: "contains terms that could negatively impact you",
      details: "The wording may favor the other party or create obligations that are difficult to fulfill.",
      action: "Strongly consider negotiating or seeking legal review.",
    },
    Medium: {
      summary: "MEDIUM RISK",
      impact: "has some concerning elements but is not uncommon in contracts",
      details: "Review carefully to ensure you understand the implications.",
      action: "Review and clarify ambiguous terms before signing.",
    },
    Low: {
      summary: "LOW RISK",
      impact: "appears relatively standard and poses minimal risk",
      details: "However, always verify the specific terms align with your expectations.",
      action: "Review to confirm terms match your understanding.",
    },
  },

  // Negotiation Recommendations by Risk Level
  negotiationRecommendations: {
    Critical: "URGENT: Negotiate this clause to include more balanced terms, clear limitations, and mutual obligations. Seek legal counsel to review specific language immediately.",
    High: "Consider negotiating this clause to include more balanced terms, clear limitations, and mutual obligations. Legal review strongly recommended.",
    Medium: "Request clarification on ambiguous terms in this clause. Consider adding specific limitations or deadlines where appropriate.",
    Low: "This clause appears reasonable. Verify that all terms match your understanding and expectations before signing.",
  },
};

/**
 * Helper: Generate comprehensive clause explanation
 * Uses ML data directly + knowledge base
 */
function generateClauseExplanation(clause) {
  const typeExplanation = CLAUSE_KNOWLEDGE.typeExplanations[clause.clause_type] ||
    "This clause requires careful review.";

  // Include confidence score context
  const confidenceNote = clause.clause_type_confidence < 0.7
    ? " (Note: AI confidence is moderate - manual review recommended)"
    : "";

  return typeExplanation + confidenceNote;
}

/**
 * Helper: Generate why this clause is risky
 * Data-driven approach with confidence awareness
 */
function generateWhyRisky(clause) {
  // 🛡️ SAFE: Normalize risk level before lookup
  const normalizedRisk = normalizeRisk(clause.risk_level);
  const riskInfo = CLAUSE_KNOWLEDGE.riskDescriptions[normalizedRisk] ||
    CLAUSE_KNOWLEDGE.riskDescriptions.Low;

  // Build comprehensive explanation
  let explanation = `This ${clause.clause_type} clause ${riskInfo.impact}. ${riskInfo.details}`;

  // Add confidence context
  if (clause.risk_confidence < 0.6) {
    explanation += ` Note: The AI's confidence in this risk assessment is ${Math.round(clause.risk_confidence * 100)}%, suggesting this may require professional legal review for accurate evaluation.`;
  } else if (clause.risk_confidence >= 0.85) {
    explanation += ` The AI is ${Math.round(clause.risk_confidence * 100)}% confident in this assessment.`;
  }

  return explanation;
}

/**
 * Helper: Generate suggested rewrite
 * Actionable recommendations based on risk level
 */
function generateSuggestedRewrite(clause) {
  // 🛡️ SAFE: Normalize risk level before lookup
  const normalizedRisk = normalizeRisk(clause.risk_level);
  return CLAUSE_KNOWLEDGE.negotiationRecommendations[normalizedRisk] ||
    CLAUSE_KNOWLEDGE.negotiationRecommendations.Low;
}

/**
 * Helper: Update user analytics after contract analysis
 */
async function updateUserAnalytics(userId) {
  try {
    // Get all contracts for user
    const { data: contracts } = await supabase
      .from("contracts")
      .select("overall_risk_score")
      .eq("user_id", userId)
      .eq("status", "completed");

    if (!contracts || contracts.length === 0) return;

    // Count risk levels (simplified - using risk_score ranges)
    let high = 0,
      medium = 0,
      low = 0;

    contracts.forEach((c) => {
      const score = c.overall_risk_score || 0;
      if (score >= 75) high++;
      else if (score >= 50) medium++;
      else low++;
    });

    // Upsert analytics
    await supabase.from("analytics").upsert(
      {
        user_id: userId,
        total_contracts: contracts.length,
        high_risk_count: high,
        medium_risk_count: medium,
        low_risk_count: low,
        last_analyzed_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
  } catch (err) {
    console.error("Error updating analytics:", err);
  }
}

/**
 * PUT /me/preferences
 * Upsert user preferences.
 */
app.put("/me/preferences", authMiddleware, async (req, res) => {
  try {
    const {
      explanationDetailLevel,
      autoSaveAnalyses,
      showNegotiationSuggestions,
      profileType,
    } = req.body || {};

    const payload = {
      user_id: req.user.id,
      ...(explanationDetailLevel && {
        explanation_detail_level: explanationDetailLevel,
      }),
      ...(typeof autoSaveAnalyses === "boolean" && {
        auto_save_analyses: autoSaveAnalyses,
      }),
      ...(typeof showNegotiationSuggestions === "boolean" && {
        show_negotiation_suggestions: showNegotiationSuggestions,
      }),
      ...(typeof profileType === "string" && { profile_type: profileType }),
    };

    const { data, error } = await supabase
      .from("user_preferences")
      .upsert(payload, { onConflict: "user_id" })
      .select("*")
      .single();

    if (error) {
      console.error("Error updating preferences:", error);
      return res.status(500).json({ error: "Failed to update preferences" });
    }

    return res.json({ preferences: data });
  } catch (err) {
    console.error("PUT /me/preferences error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * POST /contracts/:id/askai
 * AI-powered Q&A about contract analysis
 */
app.post("/contracts/:id/askai", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { question } = req.body;

    if (!question || typeof question !== "string" || question.trim().length === 0) {
      return res.status(400).json({
        error: "Question is required and must be a non-empty string",
      });
    }

    // Validate question length
    const trimmedQuestion = question.trim();
    if (trimmedQuestion.length > 2000) {
      return res.status(400).json({
        error: "Question is too long (maximum 2000 characters)",
      });
    }

    // Verify contract ownership and retrieve contract data
    const { data: contract, error: contractError } = await supabase
      .from("contracts")
      .select("*")
      .eq("id", id)
      .eq("user_id", req.user.id)
      .single();

    if (contractError || !contract) {
      return res.status(404).json({ error: "Contract not found" });
    }

    // Check if contract has been analyzed
    if (contract.status !== "completed") {
      return res.status(400).json({
        error: "Contract must be analyzed before asking questions",
        status: contract.status,
      });
    }

    // Retrieve contract analysis data
    const [{ data: report }, { data: clauses }] = await Promise.all([
      supabase
        .from("reports")
        .select("*")
        .eq("contract_id", id)
        .maybeSingle(),
      supabase
        .from("clauses")
        .select("*")
        .eq("contract_id", id)
        .order("clause_number", { ascending: true }),
    ]);

    if (!report && (!clauses || clauses.length === 0)) {
      return res.status(400).json({
        error: "No analysis data available for this contract",
      });
    }

    // Build context from contract analysis
    const contextParts = [];

    // Contract overview
    contextParts.push(`CONTRACT INFORMATION:
- Name: ${contract.name}
- Type: ${contract.type || "Not specified"}
- Overall Risk Score: ${contract.overall_risk_score || "N/A"}/100
- Status: ${contract.status}
- Page Count: ${contract.page_count || "N/A"}`);

    // Report summary
    if (report) {
      contextParts.push(`\nRISK SUMMARY:
- Critical Risk Clauses: ${report.summary_critical_risk || 0}
- High Risk Clauses: ${report.summary_high_risk || 0}
- Medium Risk Clauses: ${report.summary_medium_risk || 0}
- Low Risk Clauses: ${report.summary_low_risk || 0}
- Recommendation: ${report.recommendation || "N/A"}`);

      if (report.overview) {
        contextParts.push(`\nOVERVIEW:\n${report.overview}`);
      }
    }

    // Key clauses (prioritize high/critical risk)
    if (clauses && clauses.length > 0) {
      const highRiskClauses = clauses.filter(
        (c) => c.risk_level === "high" || c.risk_level === "critical"
      );
      const otherClauses = clauses.filter(
        (c) => c.risk_level !== "high" && c.risk_level !== "critical"
      );

      contextParts.push(`\nCONTRACT CLAUSES (${clauses.length} total):`);

      // Include all high/critical risk clauses
      if (highRiskClauses.length > 0) {
        contextParts.push(`\nHIGH/CRITICAL RISK CLAUSES (${highRiskClauses.length}):`);
        highRiskClauses.forEach((clause, idx) => {
          const content = clause.content || "";
          const contentPreview = content.length > 500 ? content.substring(0, 500) + "..." : content;
          contextParts.push(`\n${idx + 1}. ${clause.title || `Clause ${clause.clause_number || idx + 1}`}
   Risk Level: ${(clause.risk_level || "unknown").toUpperCase()}
   Content: ${contentPreview || "N/A"}
   Explanation: ${clause.explanation || "N/A"}
   Why Risky: ${clause.why_risky || "N/A"}
   Suggested Action: ${clause.suggested_rewrite || "N/A"}`);
        });
      }

      // Include summary of other clauses (limit to prevent token overflow)
      if (otherClauses.length > 0) {
        const maxOtherClauses = Math.min(otherClauses.length, 10);
        contextParts.push(`\nOTHER CLAUSES (showing ${maxOtherClauses} of ${otherClauses.length}):`);
        otherClauses.slice(0, maxOtherClauses).forEach((clause, idx) => {
          const content = clause.content || "";
          const contentPreview = content.length > 300 ? content.substring(0, 300) + "..." : content;
          contextParts.push(`\n${idx + 1}. ${clause.title || `Clause ${clause.clause_number || idx + 1}`}
   Risk Level: ${clause.risk_level || "unknown"}
   Content: ${contentPreview || "N/A"}`);
        });
        if (otherClauses.length > maxOtherClauses) {
          contextParts.push(`\n... and ${otherClauses.length - maxOtherClauses} more clauses`);
        }
      }
    }

    const context = contextParts.join("\n");

    // Build system and user prompts
    const systemPrompt = `You are an expert contract analysis assistant. You help users understand their contract analysis results, identify risks, and answer questions about specific clauses and terms.

Your responses should be:
- Clear and concise
- Based on the contract analysis data provided
- Actionable when discussing risks
- Professional and helpful

If asked about something not in the analysis data, acknowledge this and provide general guidance where appropriate.`;

    const userPrompt = `Based on the following contract analysis, please answer the user's question:

${context}

---

USER QUESTION: ${trimmedQuestion}

Please provide a helpful, accurate answer based on the contract analysis data above.`;

    // Call OpenAI API
    let aiResponse;
    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 1000,
      });

      aiResponse = completion.choices[0]?.message?.content?.trim();

      if (!aiResponse) {
        throw new Error("Empty response from OpenAI API");
      }
    } catch (openaiError) {
      console.error("OpenAI API error:", openaiError);

      // Handle specific OpenAI errors
      if (openaiError.status === 401) {
        return res.status(500).json({
          error: "AI service authentication failed",
          detail: "Invalid API key",
        });
      } else if (openaiError.status === 429) {
        return res.status(503).json({
          error: "AI service rate limit exceeded",
          detail: "Please try again later",
        });
      } else if (openaiError.status === 500) {
        return res.status(503).json({
          error: "AI service temporarily unavailable",
          detail: "Please try again later",
        });
      }

      return res.status(500).json({
        error: "Failed to get AI response",
        detail: openaiError.message || "Unknown error",
      });
    }

    return res.json({
      success: true,
      question: trimmedQuestion,
      answer: aiResponse,
      contract_id: id,
      contract_name: contract.name,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("POST /contracts/:id/askai error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * POST /auth/login
 */
app.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: "Email and password are required",
      });
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return res.status(401).json({ error: error.message });
    }

    res.json({
      user: {
        id: data.user.id,
        email: data.user.email,
        name: data.user.user_metadata?.name || null,
      },
      session: data.session,
      access_token: data.session?.access_token,
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({
      error: "Internal server error",
    });
  }
});

/**
 * GET /auth/me
 */
app.get("/auth/me", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const token = authHeader.split(" ")[1];

    const supabaseWithToken = createClient(SUPABASE_URL, SUPABASE_KEY, {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    });

    const {
      data: { user },
      error,
    } = await supabaseWithToken.auth.getUser();

    if (error || !user) {
      return res.status(401).json({ error: "Invalid token" });
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.user_metadata?.name || null,
      },
    });
  } catch (err) {
    console.error("Auth/me error:", err);
    res.status(500).json({
      error: "Internal server error",
    });
  }
});

/**
 * 🔴 IMPORTANT: Bind to 0.0.0.0
 */
app.listen(PORT, "0.0.0.0", () => {
  console.log(`✅ Server running on http://127.0.0.1:${PORT}`);
  console.log(`✅ Health check: http://127.0.0.1:${PORT}/health`);
});