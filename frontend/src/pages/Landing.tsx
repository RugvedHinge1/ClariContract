import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { FileText, Scan, CheckCircle, Shield, Upload as UploadIcon, Eye, Briefcase, Users, Lock, Scroll, Home, Handshake } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { HoverEffect } from "../components/ui/card-hover-effect";
import { ThemeToggle } from "../components/ui/theme-toggle";

const features = [
  {
    icon: Shield,
    title: "Risk Analysis",
    description: "Instant visual risk assessment of every clause in your contract.",
  },
  {
    icon: Eye,
    title: "Plain English",
    description: "Complex legal jargon translated into language you understand.",
  },
  {
    icon: CheckCircle,
    title: "Smart Recommendations",
    description: "AI-powered advice on whether to sign, negotiate, or walk away.",
  },
];

const steps = [
  { icon: UploadIcon, title: "Upload", description: "Drop your contract PDF" },
  { icon: Scan, title: "Analyze", description: "AI scans every clause" },
  { icon: CheckCircle, title: "Decide", description: "Make informed decisions" },
];

const contractTypesWithDetails = [
  {
    title: "Employment Contracts",
    description: "Comprehensive analysis of salary terms, benefits, non-compete clauses, and termination conditions.",
    icon: <Briefcase className="w-8 h-8" />,
  },
  {
    title: "Freelance Agreements",
    description: "Review payment terms, project scope, intellectual property rights, and deliverable expectations.",
    icon: <Users className="w-8 h-8" />,
  },
  {
    title: "NDAs",
    description: "Evaluate confidentiality scope, time periods, permitted disclosures, and breach consequences.",
    icon: <Lock className="w-8 h-8" />,
  },
  {
    title: "Service Contracts",
    description: "Analyze service terms, pricing structures, liability clauses, and performance obligations.",
    icon: <Scroll className="w-8 h-8" />,
  },
  {
    title: "Lease Agreements",
    description: "Examine rental terms, maintenance responsibilities, renewal options, and termination rights.",
    icon: <Home className="w-8 h-8" />,
  },
  {
    title: "Partnership Agreements",
    description: "Review profit sharing, decision-making rights, exit strategies, and dispute resolution.",
    icon: <Handshake className="w-8 h-8" />,
  },
];

export function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <FileText className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground">ClariContract</span>
          </div>
          <ThemeToggle />
        </div>
      </nav>

      {/* Hero Section */}
      <section className="container mx-auto px-6 py-20">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="text-center max-w-4xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
            <Scan className="w-4 h-4 text-primary" />
            <span className="text-sm text-primary font-medium">Powered by AI</span>
          </div>

          <h1 className="text-6xl font-bold mb-6 leading-tight text-foreground">
          Turn Legal Complexity <br />
            <span className="text-primary">
            Into Clear Decisions
            </span>
          </h1>

          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Don't sign contracts you don't understand. ClariContract explains every clause in plain English, highlights risks, and helps you make informed decisions.
          </p>

          <div className="flex items-center justify-center gap-4">
            <Button size="lg" onClick={() => navigate("/auth?mode=signup")}>
              Sign Up
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate("/auth?mode=login")}>
              Sign In
            </Button>
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-center mb-12">
          Why ClariContract is Different
        </h2>
        <div className="grid md:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card>
                <CardContent className="p-6">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                    <feature.icon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2 text-card-foreground">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="container mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-center mb-12 text-foreground">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {steps.map((step, index) => (
            <motion.div
              key={index}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: index * 0.15 }}
              className="relative"
            >
              <div className="text-center">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center mb-4 mx-auto shadow-lg">
                  <step.icon className="w-10 h-10 text-primary-foreground" />
                </div>
                <h3 className="text-xl font-semibold mb-2 text-foreground">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </div>
              {/* Connector arrow for desktop */}
              {index < steps.length - 1 && (
                <div className="hidden md:block absolute top-10 -right-4 w-8 h-0.5 bg-border">
                  <div className="absolute -right-1 -top-1 w-2 h-2 rotate-45 border-r border-t border-border" />
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </section>

      {/* Supported Contracts */}
      <section className="container mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-center mb-4 text-foreground">
          Supported Contract Types
        </h2>
        <p className="text-center text-muted-foreground mb-8 max-w-2xl mx-auto">
          Our AI understands the nuances of different contract types and provides specialized analysis for each.
        </p>
        <HoverEffect items={contractTypesWithDetails} />
      </section>

      {/* CTA */}
      <section className="container mx-auto px-6 py-20">
        <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <CardContent className="p-12 text-center">
            <h2 className="text-3xl font-bold mb-4 text-foreground">
              Ready to understand your contracts?
            </h2>
            <p className="text-muted-foreground mb-8 max-w-2xl mx-auto">
              Join thousands of people who no longer sign contracts blindly.
            </p>
            <Button size="lg" onClick={() => navigate("/auth?mode=signup")}>
              Start Analyzing Now
            </Button>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

