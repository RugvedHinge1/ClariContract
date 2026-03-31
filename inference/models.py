import os
import json
import torch
import re
import numpy as np
from typing import List, Dict
from transformers import (
    AutoTokenizer,
    AutoModelForTokenClassification,
    AutoModelForSequenceClassification,
)
from torch.nn.functional import softmax


class ContractAnalyzer:
    def __init__(self, models_dir: str):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.models_dir = models_dir

        # ---------------- LOAD MODELS ----------------
        self._load_clause_segmenter()
        self._load_clause_type_model()
        self._load_risk_model()

    # ======================================================
    # MODEL LOADERS
    # ======================================================
    def _load_clause_segmenter(self):
        path = os.path.join(self.models_dir, "clause-seg-longformer-FROZEN-v1")
        self.seg_tokenizer = AutoTokenizer.from_pretrained(path)
        self.seg_model = AutoModelForTokenClassification.from_pretrained(path).to(self.device)
        self.seg_model.eval()

        with open(os.path.join(path, "label_map.json"), "r") as f:
            self.seg_id2label = {v: k for k, v in json.load(f).items()}

    def _load_clause_type_model(self):
        path = os.path.join(self.models_dir, "debertclassifier")
        self.type_tokenizer = AutoTokenizer.from_pretrained(path, use_fast=False)
        self.type_model = AutoModelForSequenceClassification.from_pretrained(path).to(self.device)
        self.type_model.eval()

        with open(os.path.join(path, "label_map.json"), "r") as f:
            self.type_id2label = {int(v): k for k, v in json.load(f).items()}

    def _load_risk_model(self):
        path = os.path.join(self.models_dir, "deberta_risk")
        self.risk_tokenizer = AutoTokenizer.from_pretrained(path, use_fast=False)
        self.risk_model = AutoModelForSequenceClassification.from_pretrained(path).to(self.device)
        self.risk_model.eval()

        with open(os.path.join(path, "label_map.json"), "r") as f:
            self.risk_id2label = {int(v): k for k, v in json.load(f).items()}

    # ======================================================
    # PUBLIC PIPELINE (✅ FIXED)
    # ======================================================
    def analyze_contract(self, text: str) -> Dict:
        """
        Complete contract analysis with proper response format.
        Returns all required fields for Node.js backend.
        """
        clauses = self.segment_contract(text)

        # Initialize risk distribution counter
        risk_distribution = {
            "Low": 0,
            "Medium": 0,
            "High": 0,
            "Critical": 0
        }

        results = []
        total_risk_score = 0.0

        for idx, clause in enumerate(clauses, start=1):
            clause_type, type_conf = self.classify_clause_type(clause)
            risk, risk_conf = self.classify_risk(
                clause,
                clause_type=clause_type,
                use_hybrid=True
            )

            # ✅ FIX: Use "risk_level" not "risk"
            # ✅ FIX: Ensure risk is always one of: Low, Medium, High, Critical
            risk = self._normalize_risk_level(risk)
            
            # Count risk distribution
            risk_distribution[risk] += 1

            # Calculate contribution to overall risk score
            risk_scores = {
                "Low": 25,
                "Medium": 50,
                "High": 75,
                "Critical": 95
            }
            total_risk_score += risk_scores.get(risk, 50)

            results.append({
                "id": idx,
                "text": clause,
                "clause_type": clause_type,
                "clause_type_confidence": round(type_conf, 4),
                "risk_level": risk,  # ✅ Changed from "risk" to "risk_level"
                "risk_confidence": round(risk_conf, 4),
            })

        # Calculate overall risk score (0-100)
        overall_risk_score = int(total_risk_score / len(clauses)) if clauses else 50

        # ✅ RETURN COMPLETE RESPONSE WITH ALL REQUIRED FIELDS
        return {
            "status": "success",  # ✅ Added
            "total_clauses": len(results),
            "overall_risk_score": overall_risk_score,  # ✅ Added
            "risk_distribution": risk_distribution,  # ✅ Added
            "clauses": results,
            "report": self._generate_report(results, overall_risk_score, risk_distribution)  # ✅ Added
        }

    # ======================================================
    # 🛡️ RISK NORMALIZATION (NEW)
    # ======================================================
    def _normalize_risk_level(self, risk: str) -> str:
        """
        Ensure risk level is always one of: Low, Medium, High, Critical
        """
        if not risk or not isinstance(risk, str):
            return "Medium"
        
        risk_clean = risk.strip().capitalize()
        
        valid_risks = {"Low", "Medium", "High", "Critical"}
        if risk_clean in valid_risks:
            return risk_clean
        
        # Fallback for unexpected values
        print(f"⚠️  Warning: Unknown risk level '{risk}', defaulting to Medium")
        return "Medium"

    # ======================================================
    # 📊 REPORT GENERATION (NEW)
    # ======================================================
    def _generate_report(
        self, 
        clauses: List[Dict], 
        overall_risk_score: int,
        risk_distribution: Dict[str, int]
    ) -> Dict:
        """
        Generate comprehensive report with overview and key insights.
        """
        # Determine overall assessment
        if overall_risk_score >= 75:
            assessment = "High Risk - Critical Review Required"
        elif overall_risk_score >= 50:
            assessment = "Moderate Risk - Careful Review Recommended"
        else:
            assessment = "Low Risk - Generally Safe"

        # Find risky clauses
        key_risky_clauses = [
            {
                "clause_id": c["id"],
                "clause_type": c["clause_type"],
                "risk_level": c["risk_level"],
                "text_preview": c["text"][:150] + "..." if len(c["text"]) > 150 else c["text"]
            }
            for c in clauses
            if c["risk_level"] in ["High", "Critical"]
        ][:5]  # Top 5 risky clauses

        # Generate overview text
        overview = (
            f"This contract contains {len(clauses)} clauses with an overall risk score of {overall_risk_score}/100. "
            f"The analysis identified {risk_distribution['Critical']} critical risk clause(s), "
            f"{risk_distribution['High']} high risk clause(s), "
            f"{risk_distribution['Medium']} medium risk clause(s), and "
            f"{risk_distribution['Low']} low risk clause(s). "
        )

        if risk_distribution["Critical"] > 0:
            overview += "⚠️ URGENT: This contract contains critical risk clauses that require immediate legal review. "
        elif risk_distribution["High"] > 2:
            overview += "This contract has multiple high-risk clauses that should be carefully reviewed and potentially negotiated. "
        else:
            overview += "This contract appears to have standard terms with manageable risks. "

        return {
            "overview": overview,
            "summary": {
                "overall_assessment": assessment,
                "risk_distribution": risk_distribution
            },
            "key_risky_clauses": key_risky_clauses,
            "markdown": self._generate_markdown_report(
                clauses, 
                overall_risk_score, 
                risk_distribution,
                assessment
            )
        }

    # ======================================================
    # 📝 MARKDOWN REPORT (NEW)
    # ======================================================
    def _generate_markdown_report(
        self,
        clauses: List[Dict],
        overall_risk_score: int,
        risk_distribution: Dict[str, int],
        assessment: str
    ) -> str:
        """Generate formatted markdown report"""
        
        report_lines = [
            "# Contract Analysis Report",
            "",
            "## Executive Summary",
            f"- **Overall Risk Score**: {overall_risk_score}/100",
            f"- **Assessment**: {assessment}",
            f"- **Total Clauses**: {len(clauses)}",
            "",
            "## Risk Distribution",
            f"- 🔴 **Critical**: {risk_distribution['Critical']} clause(s)",
            f"- 🟠 **High**: {risk_distribution['High']} clause(s)",
            f"- 🟡 **Medium**: {risk_distribution['Medium']} clause(s)",
            f"- 🟢 **Low**: {risk_distribution['Low']} clause(s)",
            "",
        ]

        # Add high/critical clauses details
        risky_clauses = [c for c in clauses if c["risk_level"] in ["High", "Critical"]]
        if risky_clauses:
            report_lines.extend([
                "## ⚠️ High Priority Clauses",
                ""
            ])
            
            for clause in risky_clauses[:10]:  # Top 10
                risk_emoji = "🔴" if clause["risk_level"] == "Critical" else "🟠"
                report_lines.extend([
                    f"### {risk_emoji} Clause {clause['id']}: {clause['clause_type']}",
                    f"**Risk Level**: {clause['risk_level']}",
                    f"**Confidence**: {clause['risk_confidence']:.2%}",
                    "",
                    f"*{clause['text'][:200]}...*" if len(clause['text']) > 200 else f"*{clause['text']}*",
                    "",
                    "---",
                    ""
                ])

        return "\n".join(report_lines)

    # ======================================================
    # SEGMENTATION
    # ======================================================
    def segment_contract(self, text: str) -> List[str]:
        enc = self.seg_tokenizer(
            text,
            return_tensors="pt",
            truncation=True,
            padding="max_length",
            max_length=4096,
        )

        enc = {k: v.to(self.device) for k, v in enc.items()}

        with torch.no_grad():
            logits = self.seg_model(**enc).logits

        preds = logits.argmax(-1)[0].cpu().numpy()
        tokens = self.seg_tokenizer.convert_ids_to_tokens(enc["input_ids"][0])

        clauses, buffer = [], ""
        for token, pred in zip(tokens, preds):
            if token in self.seg_tokenizer.all_special_tokens:
                continue

            label = self.seg_id2label[pred]
            word = self.seg_tokenizer.convert_tokens_to_string([token])

            if label == "B":
                if buffer.strip():
                    clauses.append(buffer.strip())
                buffer = word
            else:
                buffer += word

        if buffer.strip():
            clauses.append(buffer.strip())

        return clauses

    # ======================================================
    # CLAUSE TYPE
    # ======================================================
    def classify_clause_type(self, text: str):
        enc = self.type_tokenizer(
            text,
            return_tensors="pt",
            truncation=True,
            max_length=512,
        )
        enc = {k: v.to(self.device) for k, v in enc.items()}

        with torch.no_grad():
            logits = self.type_model(**enc).logits

        probs = softmax(logits, dim=-1)[0].cpu().numpy()
        idx = int(np.argmax(probs))

        return self.type_id2label[idx], float(probs[idx])

    # ======================================================
    # RISK CLASSIFICATION (WITH POST-PROCESSING)
    # ======================================================
    def classify_risk(self, text: str, clause_type: str, use_hybrid=True):
        enc = self.risk_tokenizer(
            text,
            return_tensors="pt",
            truncation=True,
            max_length=512,
        )
        enc = {k: v.to(self.device) for k, v in enc.items()}

        with torch.no_grad():
            logits = self.risk_model(**enc).logits

        probs = softmax(logits, dim=-1)[0].cpu().numpy()
        prob_dict = {self.risk_id2label[i]: float(probs[i]) for i in range(len(probs))}

        if use_hybrid:
            prob_dict = self._apply_risk_post_processing(
                prob_dict, text, clause_type
            )

        final_risk = max(prob_dict, key=prob_dict.get)
        return final_risk, prob_dict[final_risk]

    # ======================================================
    # 🔒 RISK POST-PROCESSING (KEY FIX)
    # ======================================================
    def _apply_risk_post_processing(
        self,
        prob_dict: Dict[str, float],
        text: str,
        clause_type: str,
    ) -> Dict[str, float]:

        text_l = text.lower()

        CRITICAL_KW = [
            "unlimited liability", "criminal", "wilful misconduct",
            "data breach", "penalty", "regulatory fine"
        ]

        HIGH_KW = [
            "indemnify", "terminate immediately", "liquidated damages",
            "intellectual property", "exclusive", "governing law"
        ]

        LOW_KW = [
            "may", "reasonable efforts", "mutual agreement",
            "subject to availability", "best efforts"
        ]

        # ---------- Keyword boosts ----------
        if any(k in text_l for k in CRITICAL_KW):
            prob_dict["Critical"] += 0.45
            prob_dict["Medium"] *= 0.5

        if any(k in text_l for k in HIGH_KW):
            prob_dict["High"] += 0.30
            prob_dict["Medium"] *= 0.6

        if any(k in text_l for k in LOW_KW):
            prob_dict["Low"] += 0.25
            prob_dict["Medium"] *= 0.6

        # ---------- Clause type priors ----------
        if clause_type in {"Indemnity", "Termination", "IP"}:
            prob_dict["High"] += 0.20

        if clause_type in {"Governing_Law", "Confidentiality"}:
            prob_dict["Medium"] *= 0.7
            prob_dict["Low"] += 0.15

        # ---------- Medium suppression ----------
        if prob_dict["Medium"] > 0.45:
            prob_dict["Medium"] *= 0.65

        # ---------- Normalize ----------
        total = sum(prob_dict.values())
        for k in prob_dict:
            prob_dict[k] = prob_dict[k] / total

        return prob_dict