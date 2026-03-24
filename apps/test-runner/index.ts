import { chromium } from "playwright";
import { createInitialState, QAState } from "../../packages/core-engine/state-manager";
import { runAgents } from "../../packages/core-engine/orchestrator";
import { analyzePage } from "../../packages/core-engine/page-analyzer";
import { calculateCoverage, calculateCompositeCoverage } from "../../packages/core-engine/coverage-tracker";
import { reasonAboutPage } from "../../packages/ai-layer/page-reasoner";
import { generateExecutiveReport } from "../../packages/ai-layer/report-writer";
import { saveState, loadState } from "../../packages/core-engine/persistence";
import { generateDashboard } from "../../packages/core-engine/dashboard-generator";

async function run() {
  console.log("\n🤖 --- STARTING AUTONOMOUS QA COPILOT SESSION --- 🤖\n");
  
  // Stage 13: Global Session Timeout (5 minutes)
  const sessionTimeout = setTimeout(() => {
    console.warn("\n🚨 [Chaos] Session Timeout reached (5m). Force closing...");
    process.exit(1);
  }, 300000);

  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  const baseUrl = "https://yogelectroprocess.com/";
  const startTime = Date.now();

  // Persistent Memory Loading & Deep Migration
  const persisted = loadState();
  const initialState = createInitialState();
  const state: QAState = { 
    ...initialState, 
    ...persisted,
    metrics: { ...initialState.metrics, ...(persisted?.metrics || {}) }
  };

  console.log(`🌍 Navigating to ${baseUrl}...`);
  await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(async (err) => {
    console.warn(`⚠️ Initial load failed (${err.message}). Retrying once...`);
    await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 60000 });
  });

  const analysis = await analyzePage(page);
  console.log("🧠 Copilot Analysis:", analysis);

  // AI Structured Reasoning (Now includes UX Audit)
  const aiReasoning = await reasonAboutPage(analysis);
  console.log("\n🤖 AI Contextual reasoning:", aiReasoning);

  const context: any = {
    browser,
    page,
    state,
    visitedUrls: state.visitedUrls,
    urlVisitCount: state.urlVisitCount,
    baseUrl,
    aiReasoning, 
  };

  // Run orchestration rounds
  for (let i = 0; i < 5; i++) { 
    const compositeData = calculateCompositeCoverage(state, 200);
    state.coverageScore = compositeData.composite;
    state.confidenceScore = (state.coverageScore * 0.7) + (state.metrics.totalInteractions * 2);

    console.log(`\n--- 🔄 Round ${i + 1} | Completeness: ${state.coverageScore.toFixed(2)}% | Confidence: ${state.confidenceScore.toFixed(2)} ---`);
    console.log(`📊 Breakdown: Pages: ${compositeData.breakdown.pages.toFixed(0)}% | Forms: ${compositeData.breakdown.forms.toFixed(0)}% | Depth: ${compositeData.breakdown.flow.toFixed(0)}%`);
    
    await runAgents(context, state);

    // Save State after each round
    saveState(state);

    if (state.confidenceScore > 90 && state.metrics.maxFlowDepth >= 2) {
      console.log("🧠 Intelligent Stop: High depth & confidence threshold achieved.");
      break;
    }
  }

  console.log("\n--- 📄 Writing Final Executive Report ---");
  const report = await generateExecutiveReport(state);
  console.log(report);

  console.log("\n--- 🚀 Generating Visual Health Dashboard ---");
  generateDashboard(state);

  // Stage 16: Export Deterministic Trace & Check Regression (Before Reports to get Hash)
  console.log("\n--- 🔍 Checking Behavioral Consistency ---");
  const previousHash = state.flowHash;
  const { exportBugTrace } = require("../../packages/ai-layer/report-writer");
  const sessionRunId = Date.now().toString();
  const currentHash = exportBugTrace(state, sessionRunId);

  if (previousHash && currentHash && previousHash !== currentHash) {
    console.warn("\n🚨 [REGRESSION MODE] BEHAVIORAL DRIFT DETECTED!");
    console.warn(`   Previous Hash: ${previousHash}`);
    console.warn(`   Current Hash:  ${currentHash}`);
    console.warn(`   The site behavior or agent interaction path has changed since the last run.`);
  } else if (currentHash === previousHash) {
    console.log("\n✅ [REGRESSION MODE] Behavioral Consistency Confirmed. Flow matches previous run.");
  }

  // Stage 17: Build Enterprise Reports
  const executeTimeStr = `${((Date.now() - startTime) / 1000).toFixed(0)}s`;
  const { generateEnterpriseReports } = require("../../packages/ai-layer/report-generator");
  await generateEnterpriseReports(state, sessionRunId, executeTimeStr);

  // Save State with new hash
  saveState(state);

  await browser.close();
  clearTimeout(sessionTimeout);
  console.log("\n✅ SESSION COMPLETE.");
}

run();
