import { openai } from "./llm-client";

export async function generateExecutiveReport(state: any) {
  if (!process.env.OPENAI_API_KEY) {
    return "LLM Executive Report skipped (no API key provided).";
  }

  const prompt = `
You are a professional QA lead.

Generate an executive summary for this automated test session:

Total Pages Explored: ${state.visitedUrls.size}
Coverage Score: ${state.coverageScore.toFixed(2)}%
Confidence Score: ${state.confidenceScore.toFixed(2)}
Actions Taken: ${state.actionsTaken.join(", ")}

Provide:
- Overall assessment of site stability
- Major risks identified
- Recommendations for future test cycles
- Final quality score (0-100)
`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
    });

    return response.choices[0].message.content;
  } catch (error: any) {
    return `AI report generation failed: ${error.message}`;
  }
}

import * as crypto from "crypto";
import * as fs from "fs";

export function exportBugTrace(state: any, runId: string) {
  if (state.interactionTimeline.length === 0) return null;

  // 1. Generate Deterministic Flow Hash
  const hashObj = state.interactionTimeline.map((s: any) => ({
    url: s.url,
    action: s.actionType,
    selector: s.selector,
    value: s.value
  }));
  state.flowHash = crypto.createHash("sha256").update(JSON.stringify(hashObj)).digest("hex");

  // 2. Export Reproducible Trace
  const trace = {
    session_id: runId,
    timestamp: new Date().toISOString(),
    flow_hash: state.flowHash,
    flow_depth: state.metrics.maxFlowDepth,
    issues_detected: state.issues.length,
    timeline: state.interactionTimeline
  };

  const tracePath = `bug-traces/session-${runId}-trace.json`;
  if (!fs.existsSync("bug-traces")) fs.mkdirSync("bug-traces");
  fs.writeFileSync(tracePath, JSON.stringify(trace, null, 2));

  console.log(`\n📦 [Regression Tool] Bug Trace exported: ${tracePath}`);
  console.log(`🔑 [Regression Tool] Flow Hash generated: ${state.flowHash}`);
  
  return state.flowHash;
}
