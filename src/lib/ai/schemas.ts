const LAYOUT_ENUM = [
  "title",
  "minimal_title",
  "section_divider",
  "introduction",
  "text_image",
  "image_led",
  "two_column",
  "two_column_comparison",
  "three_column_cards",
  "timeline",
  "process_diagram",
  "architecture_diagram",
  "technical_diagram",
  "statistical_dashboard",
  "data_visualization",
  "bar_chart",
  "line_chart",
  "pie_chart",
  "infographic",
  "quote",
  "case_study",
  "conclusion",
  "references",
];

const CHART_TYPE_ENUM = [
  "bar",
  "horizontal_bar",
  "line",
  "pie",
  "doughnut",
  "area",
  "scatter",
  "radar",
];

const DIAGRAM_CATEGORY_ENUM = [
  "flowchart",
  "process",
  "architecture",
  "mind_map",
  "concept_map",
  "timeline",
  "comparison",
  "hierarchy",
  "network",
  "decision_tree",
  "cycle",
  "infographic",
  "technical_illustration",
];

export const TOPIC_ANALYSIS_SCHEMA = {
  type: "object",
  properties: {
    mainTopic: { type: "string" },
    subtopics: { type: "array", items: { type: "string" } },
    complexity: {
      type: "string",
      enum: ["introductory", "intermediate", "advanced", "expert"],
    },
    intendedAudience: { type: "string" },
    learningObjectives: { type: "array", items: { type: "string" } },
    presentationPurpose: { type: "string" },
    requiredTechnicalDepth: { type: "string" },
    recommendedVisualDomains: { type: "array", items: { type: "string" } },
  },
  required: [
    "mainTopic",
    "subtopics",
    "complexity",
    "intendedAudience",
    "learningObjectives",
    "presentationPurpose",
    "requiredTechnicalDepth",
    "recommendedVisualDomains",
  ],
};

export const RESEARCH_QUERIES_SCHEMA = {
  type: "object",
  properties: {
    topicContext: { type: "string" },
    queries: {
      type: "array",
      items: { type: "string" },
    },
    priorityAngles: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: ["topicContext", "queries", "priorityAngles"],
};

export const RESEARCH_SYNTHESIS_SCHEMA = {
  type: "object",
  properties: {
    synthesizedSources: {
      type: "array",
      items: {
        type: "object",
        properties: {
          sourceKey: { type: "string" },
          publicationDate: { type: "string", nullable: true },
          relevantInformation: { type: "string" },
          verifiedClaims: {
            type: "array",
            items: {
              type: "object",
              properties: {
                claim: { type: "string" },
                statistic: { type: "string" },
                unit: { type: "string" },
                year: { type: "string" },
                isEstimate: { type: "boolean" },
                sourceKey: { type: "string" },
                confidence: { type: "string", enum: ["high", "medium"] },
              },
              required: ["claim", "isEstimate", "sourceKey", "confidence"],
            },
          },
        },
        required: ["sourceKey", "relevantInformation", "verifiedClaims"],
      },
    },
    keyStatistics: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          value: { type: "string" },
          delta: { type: "string" },
          context: { type: "string" },
          sourceKey: { type: "string" },
          isEstimate: { type: "boolean" },
        },
        required: ["label", "value", "sourceKey", "isEstimate"],
      },
    },
    conflictingFindings: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: ["synthesizedSources", "keyStatistics"],
};

export const STORYLINE_ARCHITECTURE_SCHEMA = {
  type: "object",
  properties: {
    narrativeArc: { type: "string" },
    audienceTakeaway: { type: "string" },
    prerequisites: { type: "array", items: { type: "string" } },
    sequence: {
      type: "array",
      items: {
        type: "object",
        properties: {
          order: { type: "integer" },
          sectionTitle: { type: "string" },
          pedagogicalGoal: { type: "string" },
          dependsOn: { type: "array", items: { type: "string" } },
          recommendedVisualType: {
            type: "string",
            enum: ["diagram", "chart", "image", "comparison", "timeline", "cards", "narrative"],
          },
          keyConcepts: { type: "array", items: { type: "string" } },
        },
        required: [
          "order",
          "sectionTitle",
          "pedagogicalGoal",
          "dependsOn",
          "recommendedVisualType",
          "keyConcepts",
        ],
      },
    },
    conclusionStrategy: { type: "string" },
  },
  required: [
    "narrativeArc",
    "audienceTakeaway",
    "prerequisites",
    "sequence",
    "conclusionStrategy",
  ],
};

export const PRESENTATION_OUTLINE_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    subtitle: { type: "string" },
    executiveSummary: { type: "string" },
    slides: {
      type: "array",
      items: {
        type: "object",
        properties: {
          slideNumber: { type: "integer" },
          title: { type: "string" },
          layoutType: { type: "string", enum: LAYOUT_ENUM },
          centralMessage: { type: "string" },
          keyPoints: {
            type: "array",
            items: { type: "string" },
          },
          sourceKeys: {
            type: "array",
            items: { type: "string" },
          },
          suggestedDataPoint: { type: "string" },
          suggestedVisualType: { type: "string" },
          recommendedDiagramEngine: {
            type: "string",
            enum: ["mermaid", "excalidraw", "d2", "svg"],
          },
        },
        required: ["slideNumber", "title", "layoutType", "keyPoints", "sourceKeys"],
      },
    },
    keyStatistics: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          value: { type: "string" },
          delta: { type: "string" },
          context: { type: "string" },
          sourceKey: { type: "string" },
          isEstimate: { type: "boolean" },
        },
        required: ["label", "value"],
      },
    },
  },
  required: ["title", "subtitle", "executiveSummary", "slides", "keyStatistics"],
};

export const RESEARCH_SYNTHESIS_AND_OUTLINE_SCHEMA = {
  type: "object",
  properties: {
    synthesizedSources: RESEARCH_SYNTHESIS_SCHEMA.properties.synthesizedSources,
    conflictingFindings: RESEARCH_SYNTHESIS_SCHEMA.properties.conflictingFindings,
    storyline: STORYLINE_ARCHITECTURE_SCHEMA,
    outline: PRESENTATION_OUTLINE_SCHEMA,
  },
  required: ["synthesizedSources", "storyline", "outline"],
};

export const DIAGRAM_PLAN_SCHEMA = {
  type: "object",
  properties: {
    diagramType: { type: "string", enum: DIAGRAM_CATEGORY_ENUM },
    title: { type: "string" },
    caption: { type: "string" },
    direction: { type: "string", enum: ["LR", "TB"] },
    nodes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          label: { type: "string" },
          sublabel: { type: "string" },
          shape: {
            type: "string",
            enum: ["rect", "rounded", "pill", "diamond", "circle", "database"],
          },
        },
        required: ["id", "label"],
      },
    },
    edges: {
      type: "array",
      items: {
        type: "object",
        properties: {
          from: { type: "string" },
          to: { type: "string" },
          label: { type: "string" },
          style: { type: "string", enum: ["solid", "dashed", "bidirectional"] },
        },
        required: ["from", "to"],
      },
    },
  },
  required: ["diagramType", "title", "direction", "nodes", "edges"],
};

export const SLIDE_ITEM_SCHEMA = {
  type: "object",
  properties: {
    slideNumber: { type: "integer" },
    title: { type: "string" },
    subtitle: { type: "string" },
    sectionLabel: { type: "string" },
    centralMessage: { type: "string" },
    mainContent: { type: "string" },
    bulletPoints: {
      type: "array",
      items: { type: "string" },
    },
    statistics: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          value: { type: "string" },
          delta: { type: "string" },
          context: { type: "string" },
          sourceKey: { type: "string" },
          isEstimate: { type: "boolean" },
        },
        required: ["label", "value"],
      },
    },
    imageSuggestion: {
      type: "object",
      properties: {
        query: { type: "string" },
        caption: { type: "string" },
        altText: { type: "string" },
      },
      required: ["query", "caption"],
    },
    chartSpec: {
      type: "object",
      properties: {
        type: { type: "string", enum: CHART_TYPE_ENUM },
        title: { type: "string" },
        unit: { type: "string" },
        xAxisLabel: { type: "string" },
        yAxisLabel: { type: "string" },
        labels: { type: "array", items: { type: "string" } },
        datasets: {
          type: "array",
          items: {
            type: "object",
            properties: {
              label: { type: "string" },
              data: { type: "array", items: { type: "number" } },
            },
            required: ["label", "data"],
          },
        },
        sourceKey: { type: "string" },
      },
      required: ["type", "title", "labels", "datasets"],
    },
    timelineItems: {
      type: "array",
      items: {
        type: "object",
        properties: {
          date: { type: "string" },
          title: { type: "string" },
          description: { type: "string" },
        },
        required: ["date", "title", "description"],
      },
    },
    processSteps: {
      type: "array",
      items: {
        type: "object",
        properties: {
          stepNumber: { type: "integer" },
          title: { type: "string" },
          description: { type: "string" },
        },
        required: ["stepNumber", "title", "description"],
      },
    },
    comparisonColumns: {
      type: "array",
      items: {
        type: "object",
        properties: {
          heading: { type: "string" },
          points: { type: "array", items: { type: "string" } },
        },
        required: ["heading", "points"],
      },
    },
    cards: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          subtitle: { type: "string" },
          body: { type: "string" },
          metric: { type: "string" },
          icon: { type: "string" },
        },
        required: ["title", "body"],
      },
    },
    quoteText: { type: "string" },
    quoteAuthor: { type: "string" },
    caseStudy: {
      type: "object",
      properties: {
        organization: { type: "string" },
        challenge: { type: "string" },
        solution: { type: "string" },
        outcome: { type: "string" },
      },
      required: ["organization", "challenge", "solution", "outcome"],
    },
    layoutType: { type: "string", enum: LAYOUT_ENUM },
    sourceKeys: { type: "array", items: { type: "string" } },
    speakerNotes: { type: "string" },
  },
  required: [
    "slideNumber",
    "title",
    "mainContent",
    "bulletPoints",
    "statistics",
    "layoutType",
    "sourceKeys",
    "speakerNotes",
  ],
};

export const FULL_DECK_SCHEMA = {
  type: "object",
  properties: {
    slides: {
      type: "array",
      items: SLIDE_ITEM_SCHEMA,
    },
  },
  required: ["slides"],
};

export const QUALITY_REVIEW_SCHEMA = {
  type: "object",
  properties: {
    contentScore: { type: "integer" },
    presentationFlowScore: { type: "integer" },
    issues: {
      type: "array",
      items: {
        type: "object",
        properties: {
          slideNumber: { type: "integer" },
          category: { type: "string", enum: ["content", "visual", "presentation", "technical"] },
          severity: { type: "string", enum: ["info", "warning", "critical"] },
          message: { type: "string" },
        },
        required: ["slideNumber", "category", "severity", "message"],
      },
    },
  },
  required: ["contentScore", "presentationFlowScore", "issues"],
};
