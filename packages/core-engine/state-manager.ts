import { Strategy } from "./exploration-strategy";

export interface QAIssue {
  type: "console" | "network" | "media" | "validation" | "performance" | "broken-link";
  severity: "Critical" | "High" | "Medium" | "Low" | "Info";
  module?: string;
  url: string;
  message: string;
  details?: any;
  timestamp: string;
  screenshot?: string;
  domSnapshot?: string;
  stepId?: number;
  expected?: string;
  actual?: string;
}

export interface InteractionStep {
  timestamp: number;
  url: string;
  actionType: "click" | "fill" | "scroll" | "submit" | "navigation";
  selector: string;
  value?: string;
  navigationOccurred: boolean;
  screenshotPath?: string;
  domSnapshotPath?: string;
}

export interface QAState {
  visitedUrls: Set<string>;
  urlVisitCount: Map<string, number>;
  issues: QAIssue[];
  actionsTaken: string[];
  interactionHistory: string[];
  interactionTimeline: InteractionStep[];
  flowHash: string;
  coverageScore: number;
  confidenceScore: number;
  strategy: Strategy;
  metrics: {
    avgLoadTime: number;
    totalConsoleErrors: number;
    totalNetworkFailures: number;
    totalInteractions: number;
    totalFormsFound: number;
    formsTested: number;
    maxFlowDepth: number;
    uxQualityScore: number;
    stabilityIndex: number;
    agentFailures: number;
    navigationRetries: number;
  };
}

export function createInitialState(): QAState {
  return {
    visitedUrls: new Set(),
    urlVisitCount: new Map(),
    issues: [],
    actionsTaken: [],
    interactionHistory: [],
    interactionTimeline: [],
    flowHash: "",
    coverageScore: 0,
    confidenceScore: 0,
    strategy: "balanced",
    metrics: {
      avgLoadTime: 0,
      totalConsoleErrors: 0,
      totalNetworkFailures: 0,
      totalInteractions: 0,
      totalFormsFound: 0,
      formsTested: 0,
      maxFlowDepth: 0,
      uxQualityScore: 100,
      stabilityIndex: 100,
      agentFailures: 0,
      navigationRetries: 0,
    },
  };
}

// Concurrency Protection
const stateLocks = new Set<string>();

export async function withStateLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  while (stateLocks.has(key)) {
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  stateLocks.add(key);
  try {
    return await fn();
  } finally {
    stateLocks.delete(key);
  }
}

export async function addVisitedUrl(state: QAState, url: string) {
  await withStateLock("visitedUrls", async () => {
    state.visitedUrls.add(url);
  });
}

export async function addAction(state: QAState, action: string) {
  await withStateLock("actionsTaken", async () => {
    state.actionsTaken.push(action);
  });
}

export async function logIssue(state: QAState, issue: QAIssue) {
  await withStateLock("issues", async () => {
    state.issues.push(issue);
  });
}

export async function addInteractionStep(state: QAState, step: InteractionStep) {
  await withStateLock("interactionTimeline", async () => {
    state.interactionTimeline.push(step);
  });
}
