import type { ResearchSource, SlideContent } from "@/types/presentation";
import { buildDiagramSpec } from "@/lib/visuals/diagram-engine";

export interface SamplePresentation {
  id: string;
  title: string;
  category: string;
  templateId: string;
  description: string;
  sources: ResearchSource[];
  slides: SlideContent[];
}

const ARCH_DIAGRAM_AI = buildDiagramSpec({
  diagramType: "architecture",
  engine: "d2",
  title: "Clinical Multimodal AI Inference Pipeline",
  nodes: [
    { id: "dicom", label: "DICOM / EHR", sublabel: "Hospital PACS", shape: "database" },
    { id: "prep", label: "Normalization", sublabel: "De-ID & Windowing", shape: "rounded" },
    { id: "vision", label: "Vision Encoder", sublabel: "3D ResNet / ViT", shape: "rounded" },
    { id: "triage", label: "Risk Scoring", sublabel: "Calibrated Head", shape: "diamond" },
    { id: "worklist", label: "Clinician UI", sublabel: "Prioritized Queue", shape: "pill" },
  ],
  edges: [
    { from: "dicom", to: "prep", label: "TLS stream" },
    { from: "prep", to: "vision", label: "Tensor" },
    { from: "vision", to: "triage", label: "Features" },
    { from: "triage", to: "worklist", label: "Alert" },
  ],
  themeColors: { primary: "#496BFF", secondary: "#56A69B", surface: "#FFFFFF", text: "#17191D" },
});

const CYCLE_DIAGRAM_ML = buildDiagramSpec({
  diagramType: "cycle",
  engine: "svg",
  title: "Continuous MLOps Governance Loop",
  nodes: [
    { id: "c1", label: "Data Curation", sublabel: "Cohort Audit", shape: "rounded" },
    { id: "c2", label: "Model Training", sublabel: "Cross-Validation", shape: "rounded" },
    { id: "c3", label: "Clinical Shadow", sublabel: "Prospective Trial", shape: "rounded" },
    { id: "c4", label: "Drift Monitor", sublabel: "Post-Market QA", shape: "rounded" },
  ],
  edges: [
    { from: "c1", to: "c2" },
    { from: "c2", to: "c3" },
    { from: "c3", to: "c4" },
    { from: "c4", to: "c1" },
  ],
  themeColors: { primary: "#496BFF", secondary: "#56A69B", surface: "#FFFFFF", text: "#17191D" },
});

const GRID_MINDMAP = buildDiagramSpec({
  diagramType: "mind_map",
  engine: "svg",
  title: "Utility-Scale Storage Value Stack",
  nodes: [
    { id: "hub", label: "Grid BESS", sublabel: "4-Hour LFP", shape: "circle" },
    { id: "m1", label: "Peak Shaving", sublabel: "Capacity Deferral", shape: "rounded" },
    { id: "m2", label: "Freq Regulation", sublabel: "Sub-second FFR", shape: "rounded" },
    { id: "m3", label: "Curtailment", sublabel: "Solar Capture", shape: "rounded" },
    { id: "m4", label: "Black Start", sublabel: "Grid Resilience", shape: "rounded" },
  ],
  edges: [
    { from: "hub", to: "m1" },
    { from: "hub", to: "m2" },
    { from: "hub", to: "m3" },
    { from: "hub", to: "m4" },
  ],
  themeColors: { primary: "#496BFF", secondary: "#56A69B", surface: "#171B22", text: "#F4F6FA" },
});

export const SAMPLE_PRESENTATIONS: SamplePresentation[] = [
  {
    id: "sample-ai-healthcare",
    title: "Artificial Intelligence in Clinical Diagnostics",
    category: "Medical Research",
    templateId: "swiss-editorial",
    description:
      "Evidence-based briefing combining FDA device registries, prospective radiology trials, and system architecture diagrams.",
    sources: [
      {
        sourceKey: "S1",
        sourceUrl:
          "https://www.fda.gov/medical-devices/software-medical-device-samd/artificial-intelligence-and-machine-learning-aiml-enabled-medical-devices",
        sourceTitle: "AI/ML-Enabled Medical Devices Registry",
        publisher: "U.S. FDA",
        authorityTier: "government",
        credibilityScore: 0.96,
        publicationDate: "2024",
        accessDate: "2026-01-01",
        relevantInformation:
          "Public registry of FDA-authorized AI/ML medical devices across radiology and cardiology.",
        verifiedClaims: [],
      },
      {
        sourceKey: "S2",
        sourceUrl: "https://www.nature.com/articles/s41591-023-02448-8",
        sourceTitle: "Prospective Evaluation of Diagnostic AI",
        publisher: "Nature Medicine",
        authorityTier: "journal",
        credibilityScore: 0.94,
        publicationDate: "2023",
        accessDate: "2026-01-01",
        relevantInformation:
          "Prospective clinical trials evaluating triage turnaround and sensitivity in radiology.",
        verifiedClaims: [],
      },
    ],
    slides: [
      {
        slideNumber: 1,
        title: "Artificial Intelligence in Clinical Diagnostics",
        subtitle: "Architecture, Clinical Evidence, and Hospital Triage Deployment",
        mainContent: "",
        bulletPoints: [],
        statistics: [],
        layoutType: "title",
        sourceKeys: ["S1"],
        speakerNotes: "Welcome to our evidence-based briefing on clinical diagnostic AI.",
      },
      {
        slideNumber: 2,
        title: "Clinical AI Inference & Triage Architecture",
        subtitle: "Clinician-in-the-loop DICOM pipeline built for acute turnaround",
        mainContent:
          "Hospital deployments isolate inference behind de-identification gateways and surface calibrated risk flags directly inside existing PACS worklists.",
        bulletPoints: [
          "DICOM studies stream over encrypted TLS directly from modality scanners.",
          "Vision encoders extract volumetric embeddings without storing patient PII.",
          "Calibrated triage alerts reprioritize acute stroke and pulmonary embolism reads.",
        ],
        statistics: [],
        diagramSpec: ARCH_DIAGRAM_AI,
        layoutType: "architecture_diagram",
        sourceKeys: ["S2"],
        speakerNotes: "Walk through each stage of the clinical inference pipeline.",
      },
      {
        slideNumber: 3,
        title: "FDA-Authorized AI Devices by Medical Specialty",
        subtitle: "Radiology leads clinical deployment due to standardized DICOM imaging pipelines",
        mainContent: "",
        bulletPoints: [
          "Radiology accounts for the majority of cleared imaging triage and detection tools.",
          "Cardiology and neurology represent the fastest-growing secondary clinical verticals.",
          "Standardized PACS/DICOM infrastructure lowers deployment friction.",
        ],
        statistics: [],
        chartSpec: {
          type: "bar",
          title: "Relative Share of Cleared Clinical AI Subsystems",
          unit: "% Share",
          labels: ["Radiology", "Cardiology", "Neurology", "Ophthalmology", "Pathology"],
          datasets: [{ label: "Adoption Share", data: [76, 10, 5, 4, 5] }],
          sourceKey: "S1",
        },
        layoutType: "bar_chart",
        sourceKeys: ["S1"],
        speakerNotes: "Radiology dominates authorized clinical AI devices.",
      },
      {
        slideNumber: 4,
        title: "Continuous Clinical MLOps & Post-Market Governance",
        subtitle: "Closed-loop monitoring prevents dataset shift across scanner upgrades",
        mainContent:
          "Safe clinical models require continuous shadow validation and drift auditing whenever hospital imaging hardware or patient demographics change.",
        bulletPoints: [],
        statistics: [],
        diagramSpec: CYCLE_DIAGRAM_ML,
        layoutType: "infographic",
        sourceKeys: ["S2"],
        speakerNotes: "Explain how post-market drift monitoring closes the governance loop.",
      },
    ],
  },
  {
    id: "sample-clean-energy",
    title: "Global Grid Storage & Renewable Integration",
    category: "Energy & Climate",
    templateId: "midnight-technology",
    description:
      "Executive analysis of utility-scale battery storage economics, multi-service value stacking, and deployment timelines.",
    sources: [
      {
        sourceKey: "S1",
        sourceUrl:
          "https://www.iea.org/reports/batteries-and-secure-energy-transitions",
        sourceTitle: "Batteries and Secure Energy Transitions",
        publisher: "IEA",
        authorityTier: "official_report",
        credibilityScore: 0.9,
        publicationDate: "2024",
        accessDate: "2026-01-01",
        relevantInformation: "Battery storage capacity additions and pack cost trajectories.",
        verifiedClaims: [],
      },
    ],
    slides: [
      {
        slideNumber: 1,
        title: "Global Grid Storage & Renewable Integration",
        subtitle: "Cost Curves, Value Stacking, and Decarbonization Milestones",
        mainContent: "",
        bulletPoints: [],
        statistics: [],
        layoutType: "title",
        sourceKeys: ["S1"],
        speakerNotes: "Utility-scale storage is the fastest-growing power sector technology.",
      },
      {
        slideNumber: 2,
        title: "Multi-Service Battery Value Stack",
        subtitle: "Grid-forming inverters unlock four concurrent revenue and reliability streams",
        mainContent:
          "Modern LFP battery installations simultaneously deliver fast frequency response, peak capacity deferral, and solar curtailment recovery.",
        bulletPoints: [],
        statistics: [],
        diagramSpec: GRID_MINDMAP,
        layoutType: "infographic",
        sourceKeys: ["S1"],
        speakerNotes: "Highlight the four primary grid services delivered by utility BESS.",
      },
      {
        slideNumber: 3,
        title: "Decade of Utility Storage Evolution",
        subtitle: "Transition from pilot frequency assets to multi-gigawatt grid anchors",
        mainContent: "",
        bulletPoints: [],
        statistics: [],
        timelineItems: [
          {
            date: "2017",
            title: "First 100 MW Pilot",
            description: "Hornsdale demonstrates sub-second frequency stabilization.",
          },
          {
            date: "2021",
            title: "LFP Chemistry Shift",
            description: "Lithium iron phosphate lowers thermal risk and cycle cost.",
          },
          {
            date: "2024",
            title: "Grid-Forming Scale",
            description: "4-hour BESS competes directly with gas peaker plants.",
          },
          {
            date: "2030",
            title: "Multi-Day Storage",
            description: "Sodium-ion & iron-air expand seasonal renewable firming.",
          },
        ],
        layoutType: "timeline",
        sourceKeys: ["S1"],
        speakerNotes: "Walk through key grid storage inflection points.",
      },
    ],
  },
];
