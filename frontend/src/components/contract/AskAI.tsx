import { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Send } from "lucide-react";
import toast from "react-hot-toast";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Textarea } from "../ui/textarea";
import { Button } from "../ui/button";
import { Skeleton } from "../ui/skeleton";
import type { Clause } from "../../data/mockContractData";
import { askContractAI } from "../../utils/api";

interface AskAIProps {
  clause: Clause;
  contractId: string;
}

interface AIResponse {
  question: string;
  answer: string;
}

const suggestedQuestions = [
  "What are the main risks in this contract?",
  "What should I negotiate in this contract?",
  "Are there any concerning clauses I should review?",
  "What does the overall risk score mean?",
];

export function AskAI({ clause, contractId }: AskAIProps) {
  const [question, setQuestion] = useState("");
  const [response, setResponse] = useState<AIResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleAsk = async (q: string) => {
    if (!q.trim()) {
      toast.error("Please enter a question");
      return;
    }
    
    setQuestion(q);
    setIsLoading(true);
    setResponse(null);
    toast.loading("AI is analyzing...", { id: "ai-query" });

    try {
      const result = await askContractAI(contractId, q);
      setResponse({
        question: result.question,
        answer: result.answer,
      });
      setIsLoading(false);
      toast.success("AI response ready", { id: "ai-query" });
    } catch (error: any) {
      setIsLoading(false);
      toast.error(error.message || "Failed to get AI response", { id: "ai-query" });
      console.error("AskAI error:", error);
    }
  };

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-primary/5">
      <CardHeader className="border-b border-border">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Sparkles className="w-5 h-5 text-primary" />
          Ask AI about this contract
        </CardTitle>
      </CardHeader>
      
      <CardContent className="p-6 space-y-4">
        {/* Question Input */}
        <div>
          <Textarea
            placeholder="Ask a question about this contract or its analysis…"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={isLoading}
            className="mb-3"
            rows={3}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                handleAsk(question);
              }
            }}
          />
          <Button
            onClick={() => handleAsk(question)}
            disabled={!question.trim() || isLoading}
            className="w-full"
          >
            <Send className="w-4 h-4 mr-2" />
            Ask AI
          </Button>
        </div>

        {/* Suggested Questions */}
        {!response && !isLoading && (
          <div>
            <p className="text-sm text-muted-foreground mb-3">Suggested questions:</p>
            <div className="flex flex-wrap gap-2">
              {suggestedQuestions.map((q, index) => (
                <button
                  key={index}
                  onClick={() => handleAsk(q)}
                  className="px-3 py-1.5 text-sm rounded-lg bg-muted hover:bg-accent border border-border hover:border-primary/30 transition-all"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="space-y-3 pt-4 border-t border-border">
            <div className="flex items-center gap-2 text-sm text-primary">
              <Sparkles className="w-4 h-4 animate-pulse" />
              <span>AI is analyzing your question...</span>
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-4/6" />
          </div>
        )}

        {/* AI Response */}
        {response && !isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4 pt-4 border-t border-border"
          >
            <div>
              <h4 className="text-sm font-semibold text-primary mb-2">Question</h4>
              <p className="text-foreground text-sm mb-3 italic">{response.question}</p>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-primary mb-2">Answer</h4>
              <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                <p className="text-foreground leading-relaxed whitespace-pre-wrap">{response.answer}</p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setResponse(null);
                setQuestion("");
              }}
              className="w-full"
            >
              Ask Another Question
            </Button>
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}

