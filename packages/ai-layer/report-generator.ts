import * as fs from "fs";
import * as path from "path";
import { QAState, QAIssue } from "../core-engine/state-manager";
import * as ExcelJS from "exceljs";
import { chromium } from "playwright";

const REPORTS_DIR = path.resolve(process.cwd(), "reports");
if (!fs.existsSync(REPORTS_DIR)) fs.mkdirSync(REPORTS_DIR, { recursive: true });

export async function generateEnterpriseReports(state: QAState, runId: string, executeTimeStr: string) {
  console.log("\n--- 📄 Structuring Enterprise QA Reports ---");

  // 1. Calculate Advanced Metrics
  const riskScore = calculateRiskScore(state.issues);
  const stabilityIndex = Math.max(0, 100 - (state.metrics.agentFailures + state.metrics.navigationRetries));
  const uxQualityScore = Math.max(0, state.metrics.uxQualityScore - (state.issues.filter(i => i.module === "Media" || i.module === "Console").length * 2));

  // 2. Report Metadata
  const metadata = {
    projectId: "TestGenie Autonomous QA",
    target: "yogelectroprocess.com",
    sessionId: runId,
    executionTime: executeTimeStr,
    timestamp: new Date().toLocaleString(),
    flowHash: state.flowHash || "N/A",
    totalIssues: state.issues.length,
    riskLevel: riskScore < 10 ? "Low Risk" : riskScore < 30 ? "Moderate Risk" : "High Risk",
    stabilityIndex: `${stabilityIndex}%`,
    uxQualityScore: `${uxQualityScore}/100`,
    coverageComposite: `${state.coverageScore.toFixed(2)}%`,
    maxDepth: state.metrics.maxFlowDepth
  };

  const dateObj = new Date();
  const timestampStr = `${dateObj.getFullYear()}-${String(dateObj.getMonth()+1).padStart(2,'0')}-${String(dateObj.getDate()).padStart(2,'0')}-${String(dateObj.getHours()).padStart(2,'0')}-${String(dateObj.getMinutes()).padStart(2,'0')}-${String(dateObj.getSeconds()).padStart(2,'0')}`;
  const runDirName = `${metadata.target}-${timestampStr}`;
  const runDirPath = path.join(REPORTS_DIR, runDirName);
  if (!fs.existsSync(runDirPath)) fs.mkdirSync(runDirPath, { recursive: true });

  // Generate individual formats
  generateJsonReport(state, metadata, runId, runDirPath);
  generateCsvReport(state, runId, runDirPath);
  await generateExcelReport(state, metadata, runId, runDirPath);
  await generateHtmlAndPdfReport(state, metadata, runId, runDirPath);

  console.log(`✅ All reports successfully exported to /reports/${runDirName} directory.`);
}

function calculateRiskScore(issues: QAIssue[]): number {
  return issues.reduce((acc, issue) => {
    switch(issue.severity) {
      case "Critical": return acc + 5;
      case "High": return acc + 3;
      case "Medium": return acc + 2;
      case "Low": return acc + 1;
      default: return acc;
    }
  }, 0);
}

function generateJsonReport(state: QAState, metadata: any, runId: string, runDirPath: string) {
  const file = path.join(runDirPath, `session-${runId}.json`);
  const payload = { metadata, metrics: state.metrics, issues: state.issues, timeline: state.interactionTimeline };
  fs.writeFileSync(file, JSON.stringify(payload, null, 2));
}

function generateCsvReport(state: QAState, runId: string, runDirPath: string) {
  const file = path.join(runDirPath, `session-${runId}.csv`);
  if (state.issues.length === 0) {
    fs.writeFileSync(file, "ID,Type,Severity,Module,URL,Message\n");
    return;
  }
  
  let csv = "ID,Type,Severity,Module,URL,Message\n";
  state.issues.forEach((iss, idx) => {
    csv += `BUG-${String(idx+1).padStart(3, '0')},${iss.type},${iss.severity},${iss.module || 'System'},"${iss.url}","${iss.message.replace(/"/g, '""')}"\n`;
  });
  fs.writeFileSync(file, csv);
}

async function generateExcelReport(state: QAState, metadata: any, runId: string, runDirPath: string) {
  const file = path.join(runDirPath, `session-${runId}.xlsx`);
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "TestGenie Bot";
  
  // Sheet 1: Summary
  const summarySheet = workbook.addWorksheet('Executive Summary');
  summarySheet.columns = [{ header: 'Metric', key: 'k', width: 30 }, { header: 'Value', key: 'v', width: 40 }];
  Object.entries(metadata).forEach(([k, v]) => summarySheet.addRow({ k, v: String(v) }));
  summarySheet.getRow(1).font = { bold: true };
  
  // Sheet 2: Defect Log
  const defectSheet = workbook.addWorksheet('Defect Log');
  defectSheet.columns = [
    { header: 'ID', key: 'id', width: 10 },
    { header: 'Severity', key: 'severity', width: 12 },
    { header: 'Module', key: 'module', width: 15 },
    { header: 'Message', key: 'msg', width: 60 },
    { header: 'URL', key: 'url', width: 50 },
    { header: 'Screenshot', key: 'img', width: 30 },
  ];
  state.issues.forEach((iss, idx) => {
    defectSheet.addRow({
      id: `BUG-${String(idx+1).padStart(3, '0')}`,
      severity: iss.severity,
      module: iss.module || 'System',
      msg: iss.message,
      url: iss.url,
      img: iss.screenshot || 'N/A'
    });
  });
  defectSheet.getRow(1).font = { bold: true };

  // Sheet 3: Interaction Trace
  const traceSheet = workbook.addWorksheet('Interaction Trace');
  traceSheet.columns = [
    { header: 'Step', key: 'step', width: 10 },
    { header: 'Action', key: 'action', width: 15 },
    { header: 'Target', key: 'target', width: 40 },
    { header: 'URL', key: 'url', width: 50 },
  ];
  state.interactionTimeline.forEach((step, idx) => {
    traceSheet.addRow({ step: idx+1, action: step.actionType, target: step.selector, url: step.url });
  });
  traceSheet.getRow(1).font = { bold: true };

  await workbook.xlsx.writeFile(file);
}

async function generateHtmlAndPdfReport(state: QAState, metadata: any, runId: string, runDirPath: string) {
  const htmlFile = path.join(runDirPath, `session-${runId}.html`);
  const pdfFile = path.join(runDirPath, `session-${runId}.pdf`);

  const issuesHtml = state.issues.map((iss, i) => `
    <div class="card defect-card severity-${iss.severity.toLowerCase()}">
      <div class="defect-header">
        <span class="badge ${iss.severity.toLowerCase()}">${iss.severity}</span>
        <strong>BUG-${String(i+1).padStart(3, '0')}</strong> | ${iss.module || 'System'}
      </div>
      <p class="defect-msg">${iss.message}</p>
      <p><a href="${iss.url}" target="_blank">${iss.url}</a></p>
    </div>
  `).join("") || "<p>No defects identified. System is stable.</p>";

  const timelineHtml = state.interactionTimeline.map((step, i) => `
    <li><strong>Step ${i+1}:</strong> ${step.actionType.toUpperCase()} on <code>${step.selector}</code> <br> <small>${step.url}</small></li>
  `).join("");

  const html = `
  <!DOCTYPE html>
  <html>
  <head>
    <title>Enterprise QA Report - ${metadata.sessionId}</title>
    <style>
      body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #f4f6f9; color: #333; margin:0; padding:40px;}
      .container { max-width: 1000px; margin: auto; background:#fff; padding: 40px; border-radius: 8px; box-shadow: 0 4px 15px rgba(0,0,0,0.05);}
      h1, h2, h3 { color: #2c3e50; }
      .header { border-bottom: 2px solid #eaeaea; padding-bottom: 20px; margin-bottom: 30px; }
      .meta-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 40px; }
      .card { background: #fdfdfd; padding: 15px; border-radius: 6px; border: 1px solid #eee; }
      .card h4 { margin: 0 0 10px 0; font-size: 14px; color: #7f8c8d; text-transform: uppercase; }
      .card p { margin: 0; font-size: 24px; font-weight: bold; color: #34495e; }
      
      .defect-card { border-left: 4px solid #95a5a6; margin-bottom: 15px; }
      .defect-card.severity-critical { border-left-color: #e74c3c; }
      .defect-card.severity-high { border-left-color: #e67e22; }
      .defect-card.severity-medium { border-left-color: #f1c40f; }
      .defect-card.severity-low { border-left-color: #3498db; }
      
      .badge { padding: 4px 8px; border-radius: 3px; font-size: 12px; color: #fff; font-weight:bold; }
      .critical { background: #e74c3c; }
      .high { background: #e67e22; }
      .medium { background: #f1c40f; color:#333; }
      .low { background: #3498db; }
      .info { background: #95a5a6; }

      ul.timeline { list-style: none; padding:0; border-left: 2px solid #eee; margin-left: 10px;}
      ul.timeline li { padding-left: 20px; position:relative; margin-bottom:15px; }
      ul.timeline li::before { content:''; position:absolute; left:-6px; top:5px; width:10px; height:10px; border-radius:50%; background:#3498db; }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="header">
        <h1>Enterprise QA Execution Report</h1>
        <p><strong>Target:</strong> ${metadata.target} | <strong>Session:</strong> ${metadata.sessionId}</p>
      </div>

      <h2>Executive Intelligence Dashboard</h2>
      <div class="meta-grid">
        <div class="card"><h4>Risk Level</h4><p>${metadata.riskLevel}</p></div>
        <div class="card"><h4>Composite Score</h4><p>${metadata.coverageComposite}</p></div>
        <div class="card"><h4>Flow Depth</h4><p>${metadata.maxDepth}</p></div>
        <div class="card"><h4>Stability Index</h4><p>${metadata.stabilityIndex}</p></div>
        <div class="card"><h4>UX Quality Score</h4><p>${metadata.uxQualityScore}</p></div>
        <div class="card"><h4>Regression Hash</h4><p style="font-size:14px; word-break:break-all;">${metadata.flowHash}</p></div>
      </div>

      <h2>Defect Diagnostics (${state.issues.length} active)</h2>
      ${issuesHtml}

      <h2>Interaction Trace Log</h2>
      <ul class="timeline">
        ${timelineHtml}
      </ul>
    </div>
  </body>
  </html>
  `;
  
  fs.writeFileSync(htmlFile, html);

  // Generate PDF via Playwright
  try {
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    await page.pdf({ path: pdfFile, format: 'A4', printBackground: true });
    await browser.close();
  } catch (err: any) {
    console.error(`⚠️ PDF Generation failed: ${err.message}`);
  }
}
