export interface Clause {
  id: string;
  title: string;
  content: string;
  riskLevel: "critical" | "high" | "medium" | "low";
  explanation: string;
  whyRisky: string;
  suggestedRewrite: string;
  pageNumber: number;
  isNegotiable: boolean;
}

export interface Contract {
  id: string;
  name: string;
  type: string;
  uploadDate: string;
  pageCount: number;
  overallRiskScore: number;
  clauses: Clause[];
  summary: {
    criticalRisk: number;
    highRisk: number;
    mediumRisk: number;
    lowRisk: number;
  };
  recommendation: "not-recommended" | "review-carefully" | "generally-safe";
}

export const mockClauses: Clause[] = [
  {
    id: "clause-1",
    title: "Non-Compete Clause",
    content: "Employee agrees not to engage in any business competing with the Company for a period of 5 years following termination, within a 500-mile radius of any Company location.",
    riskLevel: "high",
    explanation: "This prevents you from working in your field for 5 years after leaving, even if you quit or are fired.",
    whyRisky: "Extremely broad time period (5 years is excessive) and geographic scope (500 miles). Could prevent you from earning a living in your profession. Many courts find such broad restrictions unenforceable.",
    suggestedRewrite: "Employee agrees not to directly solicit Company clients for 12 months after termination within the immediate metropolitan area.",
    pageNumber: 3,
    isNegotiable: true,
  },
  {
    id: "clause-2",
    title: "Intellectual Property Assignment",
    content: "All inventions, discoveries, and creative works made by Employee during employment, whether or not during work hours, automatically become Company property.",
    riskLevel: "high",
    explanation: "Anything you create while employed becomes the company's property, even personal projects done at home.",
    whyRisky: "Covers work done outside of work hours and outside your job duties. Could include personal projects, side businesses, or creative work completely unrelated to your job.",
    suggestedRewrite: "Inventions created using Company resources or relating to Company business during work hours become Company property. Personal projects unrelated to Company business remain Employee property.",
    pageNumber: 5,
    isNegotiable: true,
  },
  {
    id: "clause-3",
    title: "Mandatory Arbitration",
    content: "Any disputes arising from this agreement must be resolved through binding arbitration. Employee waives the right to file lawsuits or participate in class actions.",
    riskLevel: "medium",
    explanation: "You cannot sue the company in court. All disputes must go through private arbitration, and you cannot join with other employees.",
    whyRisky: "Arbitration can favor employers and limits your legal options. You cannot join class action suits even if there's widespread wrongdoing. Arbitration costs may be significant.",
    suggestedRewrite: "Disputes may be resolved through arbitration, with arbitration costs paid by the Company. Employee retains the right to file claims with government agencies (EEOC, Department of Labor).",
    pageNumber: 8,
    isNegotiable: true,
  },
  {
    id: "clause-4",
    title: "At-Will Employment",
    content: "Employment is at-will and may be terminated by either party at any time, with or without cause or notice.",
    riskLevel: "low",
    explanation: "Either you or the company can end the employment relationship at any time for any reason (except illegal ones).",
    whyRisky: "Standard in most U.S. employment contracts. Provides no job security but is mutual - you can also leave anytime. This is generally accepted practice.",
    suggestedRewrite: "This is standard language. Consider negotiating for a severance package or notice period if termination occurs without cause.",
    pageNumber: 1,
    isNegotiable: false,
  },
  {
    id: "clause-5",
    title: "Confidentiality Agreement",
    content: "Employee must keep all Company information confidential during and after employment, including business strategies, client lists, and internal processes.",
    riskLevel: "low",
    explanation: "You must keep company secrets private even after you leave the job.",
    whyRisky: "This is standard and reasonable. Most employers need to protect legitimate business secrets. However, ensure it doesn't prevent you from discussing wages with coworkers (which is legally protected).",
    suggestedRewrite: "Language appears reasonable. Confirm it explicitly allows discussing wages and working conditions with coworkers and doesn't restrict speaking about illegal conduct.",
    pageNumber: 4,
    isNegotiable: false,
  },
  {
    id: "clause-6",
    title: "Compensation Modification",
    content: "Company reserves the right to modify compensation, benefits, and bonus structures at any time at its sole discretion without prior notice.",
    riskLevel: "high",
    explanation: "The company can change your pay and benefits whenever they want without telling you in advance.",
    whyRisky: "No protection for your agreed salary or benefits. Company could reduce pay, eliminate bonuses, or cut benefits without warning. Makes your compensation unpredictable.",
    suggestedRewrite: "Any reduction in base salary requires 30 days written notice. Employee may terminate with severance if base salary is reduced by more than 10%.",
    pageNumber: 2,
    isNegotiable: true,
  },
  {
    id: "clause-7",
    title: "Unlimited Overtime",
    content: "Employee agrees to work additional hours as needed to complete assigned duties without additional compensation beyond base salary.",
    riskLevel: "medium",
    explanation: "You may be required to work extra hours without overtime pay.",
    whyRisky: "Only legal for exempt employees. Could lead to unpaid overtime and work-life balance issues. No limit on required hours. If you're non-exempt, this clause violates labor law.",
    suggestedRewrite: "Employee classified as exempt under FLSA. Reasonable additional hours may be required during peak periods. Company respects work-life balance.",
    pageNumber: 6,
    isNegotiable: true,
  },
  {
    id: "clause-8",
    title: "Notice Period",
    content: "Employee must provide 4 weeks written notice before resignation. Company may terminate without notice.",
    riskLevel: "medium",
    explanation: "You must give 4 weeks notice to quit, but the company can fire you immediately.",
    whyRisky: "Asymmetrical - you're bound but company isn't. May delay career opportunities if you need to start a new job quickly. However, 4 weeks is somewhat reasonable for professional roles.",
    suggestedRewrite: "Both parties agree to provide 2 weeks notice when possible. If Company terminates without cause, Employee receives 2 weeks severance.",
    pageNumber: 7,
    isNegotiable: true,
  },
];

export const mockContract: Contract = {
  id: "contract-001",
  name: "Senior Software Engineer Employment Agreement",
  type: "Employment Contract",
  uploadDate: "2025-12-15",
  pageCount: 12,
  overallRiskScore: 68,
  clauses: mockClauses,
  summary: {
    highRisk: 3,
    mediumRisk: 3,
    lowRisk: 2,
  },
  recommendation: "review-carefully",
};

export const mockRecentContracts: Contract[] = [
  mockContract,
  {
    id: "contract-002",
    name: "Freelance Service Agreement",
    type: "Service Contract",
    uploadDate: "2025-12-10",
    pageCount: 8,
    overallRiskScore: 42,
    clauses: [],
    summary: {
      highRisk: 1,
      mediumRisk: 2,
      lowRisk: 5,
    },
    recommendation: "generally-safe",
  },
  {
    id: "contract-003",
    name: "NDA - TechCorp Partnership",
    type: "Non-Disclosure Agreement",
    uploadDate: "2025-12-01",
    pageCount: 5,
    overallRiskScore: 85,
    clauses: [],
    summary: {
      highRisk: 4,
      mediumRisk: 1,
      lowRisk: 0,
    },
    recommendation: "not-recommended",
  },
];

export const mockAIResponses: Record<string, any> = {
  "clause-1-q1": {
    question: "What happens if I break this?",
    shortAnswer: "You could be sued for damages if you work for a competitor within 5 years.",
    impact: "The company could seek an injunction to stop you from working and sue for financial damages. However, courts often find 5-year restrictions unreasonable and may not enforce them.",
    recommendation: "Negotiate down to 12-18 months maximum. Get legal advice if you're asked to sign this as-is.",
  },
  "clause-1-q2": {
    question: "Can this affect my salary?",
    shortAnswer: "Indirectly yes - it could prevent you from taking higher-paying jobs in your field.",
    impact: "If enforced, you couldn't work for any competing company for 5 years, severely limiting your job options and potential salary growth in your industry.",
    recommendation: "This is a career-limiting clause. Strongly negotiate the time period and geographic scope.",
  },
  "clause-2-q1": {
    question: "What happens if I break this?",
    shortAnswer: "The company could claim ownership of your personal projects and sue you.",
    impact: "Any side projects, apps, or creative work could become company property. They could demand you turn over the work or sue for ownership and profits.",
    recommendation: "Get this narrowed to work-related inventions only. Keep documentation of personal projects started before employment.",
  },
  "clause-6-q1": {
    question: "Can this affect my salary?",
    shortAnswer: "Yes, absolutely. Your salary could be reduced at any time without warning.",
    impact: "You could accept a job at $100k and have it reduced to $80k next month. No protection for your agreed compensation makes financial planning impossible.",
    recommendation: "This is highly problematic. Negotiate to lock in base salary for at least 12 months, with changes only upon mutual written agreement.",
  },
};

