import type { ContractDocument } from "@/types/contract";

export const SAMPLE_RAW_TEXTS: Record<
  string,
  { label: string; category: ContractDocument["category"]; text: string }
> = {
  apartmentLease: {
    label: "Residential Lease — Oakridge Commons",
    category: "lease",
    text: `RESIDENTIAL LEASE AGREEMENT
Landlord: Oakridge Residential Properties LLC
Tenant: Jordan Patel
Premises: Unit 408, 742 Oakridge Ave
Term: 12 months beginning September 1, 2026 at $2,150/month.

1. AUTO-RENEWAL & NOTICE: Unless Tenant delivers written notice by certified mail at least 90 days prior to expiration, this Lease automatically renews for an additional 12-month term at a 12% rent increase.
2. SECURITY DEPOSIT: Tenant shall pay a $4,300 security deposit. Landlord may deduct general cleaning, carpet replacement regardless of wear, and administrative processing fees ($250) upon move-out without itemized receipts.
3. LANDLORD ENTRY: Landlord and its contractors may enter the Premises at any time without prior notice for inspections, showings, or maintenance.
4. LIABILITY WAIVER: Tenant waives all claims against Landlord for property damage, water leaks, or injury even if caused by Landlord's negligence, and agrees to indemnify Landlord for all legal fees.`,
  },
  freelanceDesign: {
    label: "Freelance Product Design MSA — NovaSpark",
    category: "freelance",
    text: `INDEPENDENT CONTRACTOR SERVICES AGREEMENT
Client: NovaSpark Labs Inc.
Contractor: Maya Lin Studio
Fee: $6,500 fixed project milestone.

1. INTELLECTUAL PROPERTY: All work product, pre-existing tools, templates, and design systems created or used by Contractor during the engagement become the sole perpetual property of Client upon creation, even prior to full payment.
2. PAYMENT TERMS: Client shall pay undisputed invoices within Net 90 days after final public launch. Client may withhold payment indefinitely if subjective satisfaction is not met.
3. NON-COMPETE: For 24 months following termination, Contractor shall not provide UI/UX or product design services to any software, SaaS, or technology company worldwide.
4. UNLIMITED LIABILITY: Contractor assumes unlimited liability for any indirect, consequential, or lost-profit damages arising from the deliverables.`,
  },
  saasVendor: {
    label: "Annual SaaS Subscription — MetricPulse",
    category: "saas",
    text: `MASTER SUBSCRIPTION ORDER FORM
Vendor: MetricPulse Cloud Corp.
Customer: Brightleaf Tutoring
Subscription: $480/month billed annually ($5,760/year).

1. AUTOMATIC RENEWAL: Subscription auto-renews for successive 12-month periods unless Customer cancels in writing 60 days before renewal. Renewal pricing may increase up to 25% without separate signature.
2. DATA RIGHTS: Vendor retains a perpetual, irrevocable license to aggregate, train models on, and commercialize Customer's uploaded student and operational data.
3. TERMINATION & REFUNDS: Vendor may suspend or terminate access immediately for convenience without refund. Customer may not terminate early for any reason including material SLA failure.`,
  },
};

export const INITIAL_DOCUMENTS: ContractDocument[] = [
  {
    id: "doc-oakridge-lease",
    title: "Oakridge Commons Apt 408 Lease",
    category: "lease",
    counterparty: "Oakridge Residential Properties LLC",
    effectiveDate: "2026-09-01",
    monthlyOrTotalValue: "$2,150 / month",
    status: "needs_review",
    rawText: SAMPLE_RAW_TEXTS.apartmentLease.text,
    safetyScore: 34,
    riskLevel: "High Risk",
    summary:
      "This lease contains 4 major tenant-unfriendly provisions, including a 90-day certified-mail auto-renewal lock-in with a 12% automatic rent hike, non-itemized deposit deductions, unannounced landlord entry, and a broad negligence waiver.",
    analysisSource: "heuristic",
    clauses: [
      {
        id: "cl-1",
        title: "90-Day Auto-Renewal with 12% Hike",
        category: "Auto-Renewal",
        severity: "high",
        quote:
          "Unless Tenant delivers written notice by certified mail at least 90 days prior to expiration, this Lease automatically renews for an additional 12-month term at a 12% rent increase.",
        impact:
          "Missing a narrow 90-day certified-mail window locks you into another full year at a steep 12% increase instead of converting to month-to-month.",
        suggestedRedline:
          "Upon expiration, this Lease shall convert to a month-to-month tenancy unless either party gives 30 days' written notice via email or portal. Any rent adjustment requires 60 days' prior written notice.",
        resolved: false,
      },
      {
        id: "cl-2",
        title: "Unitemized Security Deposit Deductions",
        category: "Deposit & Fees",
        severity: "high",
        quote:
          "Landlord may deduct general cleaning, carpet replacement regardless of wear, and administrative processing fees ($250) upon move-out without itemized receipts.",
        impact:
          "Allows charging normal wear-and-tear and arbitrary admin fees without receipts, which violates standard tenant deposit protections in most jurisdictions.",
        suggestedRedline:
          "Landlord may only deduct actual, documented repair costs beyond normal wear and tear, accompanied by an itemized statement and paid receipts within 21 days of move-out.",
        resolved: false,
      },
      {
        id: "cl-3",
        title: "Entry Without Prior Notice",
        category: "Privacy & Entry",
        severity: "medium",
        quote:
          "Landlord and its contractors may enter the Premises at any time without prior notice for inspections, showings, or maintenance.",
        impact:
          "Removes your right to quiet enjoyment and advance warning before strangers enter your home.",
        suggestedRedline:
          "Except in documented emergencies, Landlord shall provide at least 24 hours' advance written notice and schedule entry during reasonable business hours (9:00 AM–6:00 PM).",
        resolved: false,
      },
      {
        id: "cl-4",
        title: "Broad Landlord Negligence Waiver",
        category: "Liability & Indemnity",
        severity: "high",
        quote:
          "Tenant waives all claims against Landlord for property damage, water leaks, or injury even if caused by Landlord's negligence, and agrees to indemnify Landlord for all legal fees.",
        impact:
          "Forces you to absorb losses caused by the landlord's own maintenance failures and pay their attorney fees.",
        suggestedRedline:
          "Nothing in this Lease waives Landlord's liability for gross negligence, willful misconduct, or failure to maintain habitable premises under applicable law. Attorney fees shall be awarded only to the prevailing party.",
        resolved: false,
      },
    ],
    missingProtections: [
      {
        id: "mp-1",
        title: "Repair SLA & Habitability Remedy",
        recommendation:
          "Add a 48-hour response commitment for urgent plumbing/heating failures and clear rent-abatement rights if uninhabitable.",
      },
      {
        id: "mp-2",
        title: "Early Termination / Sublease Cap",
        recommendation:
          "Specify a capped lease-break fee (e.g., 1 month's rent) or right to assign to a qualified replacement tenant.",
      },
    ],
    createdAt: "2026-12-10T10:15:00.000Z",
    updatedAt: "2026-12-14T14:30:00.000Z",
  },
  {
    id: "doc-novaspark-msa",
    title: "NovaSpark Product Design Contract",
    category: "freelance",
    counterparty: "NovaSpark Labs Inc.",
    effectiveDate: "2026-12-01",
    monthlyOrTotalValue: "$6,500 fixed",
    status: "negotiating",
    rawText: SAMPLE_RAW_TEXTS.freelanceDesign.text,
    safetyScore: 41,
    riskLevel: "High Risk",
    summary:
      "Critical risks for a freelancer: IP transfers before payment is received, Net-90 payment tied to subjective satisfaction, a sweeping 2-year industry-wide non-compete, and uncapped consequential liability.",
    analysisSource: "heuristic",
    clauses: [
      {
        id: "cl-ns-1",
        title: "Pre-Payment IP & Tooling Transfer",
        category: "IP Ownership",
        severity: "high",
        quote:
          "All work product, pre-existing tools, templates, and design systems created or used by Contractor during the engagement become the sole perpetual property of Client upon creation, even prior to full payment.",
        impact:
          "Transfers your own reusable boilerplate/design kits and strips your leverage if the client delays or refuses payment.",
        suggestedRedline:
          "Custom final deliverables assign to Client solely upon receipt of full payment. Contractor retains full ownership of all pre-existing tools, templates, and generalized know-how, granting Client a non-exclusive license to any embedded background IP.",
        resolved: true,
        userNote: "Client agreed via Slack to carve out background IP and tie assignment to final payment.",
      },
      {
        id: "cl-ns-2",
        title: "Net 90 + Subjective Withholding",
        category: "Payment Terms",
        severity: "high",
        quote:
          "Client shall pay undisputed invoices within Net 90 days after final public launch. Client may withhold payment indefinitely if subjective satisfaction is not met.",
        impact:
          "Delays payment by 3+ months and lets the client delay launch or reject work subjectively without paying.",
        suggestedRedline:
          "Invoices are due Net 15 from milestone delivery (50% deposit upfront, 50% upon delivery). Acceptance is deemed granted after 5 business days unless Client provides specific written revisions within scope.",
        resolved: false,
      },
      {
        id: "cl-ns-3",
        title: "24-Month Worldwide Tech Non-Compete",
        category: "Non-Compete",
        severity: "high",
        quote:
          "For 24 months following termination, Contractor shall not provide UI/UX or product design services to any software, SaaS, or technology company worldwide.",
        impact:
          "Effectively bars you from practicing your profession for two years across the entire tech sector.",
        suggestedRedline:
          "Remove the non-compete entirely and rely on standard mutual confidentiality (NDA) obligations regarding Client's non-public roadmap and proprietary assets.",
        resolved: false,
      },
      {
        id: "cl-ns-4",
        title: "Uncapped Consequential Liability",
        category: "Liability & Indemnity",
        severity: "medium",
        quote:
          "Contractor assumes unlimited liability for any indirect, consequential, or lost-profit damages arising from the deliverables.",
        impact:
          "Exposes your personal assets far beyond the $6,500 contract fee.",
        suggestedRedline:
          "Neither party shall be liable for indirect or consequential damages, and Contractor's aggregate liability under this Agreement shall not exceed the total fees actually paid by Client in the preceding 12 months.",
        resolved: false,
      },
    ],
    missingProtections: [
      {
        id: "mp-ns-1",
        title: "Revision Cap & Kill Fee",
        recommendation:
          "Limit included revisions to 2 rounds per milestone and add a 25% kill fee if the client cancels mid-project.",
      },
    ],
    createdAt: "2026-12-11T09:00:00.000Z",
    updatedAt: "2026-12-16T11:20:00.000Z",
  },
  {
    id: "doc-metricpulse-saas",
    title: "MetricPulse Annual SaaS Order",
    category: "saas",
    counterparty: "MetricPulse Cloud Corp.",
    effectiveDate: "2027-01-01",
    monthlyOrTotalValue: "$5,760 / year",
    status: "ready_to_sign",
    rawText: SAMPLE_RAW_TEXTS.saasVendor.text,
    safetyScore: 76,
    riskLevel: "Moderate Risk",
    summary:
      "Most operational terms are standard, though you should clarify AI model-training opt-out on uploaded student data and cap renewal price escalations before executing.",
    analysisSource: "heuristic",
    clauses: [
      {
        id: "cl-mp-1",
        title: "60-Day Auto-Renewal with 25% Uplift",
        category: "Auto-Renewal",
        severity: "medium",
        quote:
          "Subscription auto-renews for successive 12-month periods unless Customer cancels in writing 60 days before renewal. Renewal pricing may increase up to 25% without separate signature.",
        impact:
          "Allows a sharp 25% price hike unless you remember to cancel two months early.",
        suggestedRedline:
          "Renewal requires 30 days' advance written notice from Vendor, with annual price increases capped at 5% and cancellation permitted up to 15 days prior to renewal.",
        resolved: true,
        userNote: "Vendor sales rep confirmed 5% uplift cap in Order Form Addendum B.",
      },
      {
        id: "cl-mp-2",
        title: "AI Training License on Customer Data",
        category: "Data Privacy",
        severity: "medium",
        quote:
          "Vendor retains a perpetual, irrevocable license to aggregate, train models on, and commercialize Customer's uploaded student and operational data.",
        impact:
          "Permits commercial AI training on potentially sensitive operational or student records.",
        suggestedRedline:
          "Vendor shall process Customer Data solely to provide the Service and shall not use Customer Data to train generalized AI models or commercialize datasets.",
        resolved: true,
        userNote: "DPA signed with AI-training opt-out clause.",
      },
    ],
    missingProtections: [
      {
        id: "mp-mp-1",
        title: "Data Export Window on Exit",
        recommendation:
          "Ensure a 30-day post-termination window to export all records in CSV/JSON format before deletion.",
      },
    ],
    createdAt: "2026-12-12T16:40:00.000Z",
    updatedAt: "2026-12-15T18:10:00.000Z",
  },
];
