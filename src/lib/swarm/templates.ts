export type TemplateId = "tdd" | "product-strategy" | "portfolio-review" | "market-entry" | "open";

export interface SwarmTemplate {
  id: TemplateId;
  displayName: string;
  /** Candidate specialist domains — the planner NOMINATES from these, then prunes to what the data room supports. */
  candidateRoster: string[];
}

export const SWARM_TEMPLATES: Record<TemplateId, SwarmTemplate> = {
  tdd: {
    id: "tdd",
    displayName: "Technical Due Diligence",
    candidateRoster: [
      "Inventory & Stack",
      "Logical Architecture",
      "Data & Storage",
      "Security & Compliance",
      "Scalability & Performance",
      "Operations & Reliability",
      "Cost & Commercials",
      "Team & Process",
    ],
  },
  "product-strategy": {
    id: "product-strategy",
    displayName: "Product / Strategy Review",
    candidateRoster: [
      "Market Positioning",
      "Product Gaps & Roadmap",
      "Competitive Differentiation",
      "Customer Segment Fit",
      "GTM & Pricing",
      "Build-vs-Buy",
    ],
  },
  "portfolio-review": {
    id: "portfolio-review",
    displayName: "Portfolio / Investment Review",
    candidateRoster: [
      "Financial Health & Unit Economics",
      "Growth Trajectory",
      "Customer Concentration Risk",
      "Team & Org Depth",
      "Competitive Moat",
      "Exit / Comparable Signals",
    ],
  },
  "market-entry": {
    id: "market-entry",
    displayName: "Market Entry / Expansion",
    candidateRoster: [
      "Regulatory & Compliance Landscape",
      "Competitor Mapping",
      "Customer Demand Signals",
      "Distribution & Channels",
      "Partnership Surface",
      "Localization Requirements",
    ],
  },
  open: { id: "open", displayName: "Open / Auto", candidateRoster: [] },
};

/** Heuristic auto-pick from the goal text; falls back to "open". Keep it cheap (no LLM). */
export function inferTemplate(goal: string): TemplateId {
  const g = goal.toLowerCase();
  if (/(due diligence|architecture|infra|tech stack|security|scalab)/.test(g)) return "tdd";
  if (/(portfolio|investment|valuation|cap table|arr|unit econ)/.test(g)) return "portfolio-review";
  if (/(market entry|expansion|go.?to.?market|new market|regulat)/.test(g)) return "market-entry";
  if (/(product|roadmap|feature|positioning|competit|pricing)/.test(g)) return "product-strategy";
  return "open";
}
