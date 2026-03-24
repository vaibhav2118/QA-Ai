import fs from "fs";
import path from "path";
import { QAState } from "./state-manager";

export function generateDashboard(state: QAState) {
  const issuesJson = JSON.stringify(state.issues);
  const metricsJson = JSON.stringify(state.metrics);
  const coverage = state.coverageScore.toFixed(2);
  const confidence = state.confidenceScore.toFixed(2);
  const actions = JSON.stringify(state.actionsTaken);

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Autonomous QA Copilot | Health Report</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700&display=swap" rel="stylesheet">
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <style>
        :root {
            --bg: #0a0a0f;
            --card-bg: rgba(255, 255, 255, 0.03);
            --accent: #6366f1;
            --accent-glow: rgba(99, 102, 241, 0.3);
            --border: rgba(255, 255, 255, 0.1);
            --text: #f8fafc;
            --text-dim: #94a3b8;
        }
        * { box-sizing: border-box; }
        body { 
            background: var(--bg); 
            color: var(--text); 
            font-family: 'Inter', sans-serif; 
            margin: 0; padding: 40px; 
            background-image: radial-gradient(circle at 50% 0%, #1e1b4b 0%, var(--bg) 70%);
        }
        .container { max-width: 1200px; margin: 0 auto; }
        header { margin-bottom: 60px; text-align: center; }
        header h1 { font-size: 3rem; margin: 0; background: linear-gradient(to right, #818cf8, #c678dd); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        header p { color: var(--text-dim); font-size: 1.1rem; }
        
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 24px; margin-bottom: 40px; }
        .card { background: var(--card-bg); border: 1px solid var(--border); border-radius: 24px; padding: 32px; backdrop-filter: blur(12px); box-shadow: 0 8px 32px 0 rgba(0,0,0,0.8); transition: transform 0.3s ease; }
        .card:hover { transform: translateY(-5px); border-color: var(--accent); }
        .card h2 { margin-top: 0; font-size: 1.2rem; display: flex; align-items: center; gap: 10px; color: var(--text-dim); }
        
        .stat { font-size: 3.5rem; font-weight: 700; margin: 10px 0; color: var(--text); }
        .stat span { font-size: 1.2rem; color: var(--text-dim); }

        .timeline { margin-top: 40px; }
        .timeline-item { border-left: 2px solid var(--accent); padding-left: 20px; margin-bottom: 20px; position: relative; }
        .timeline-item::before { content: ''; position: absolute; left: -7px; top: 0; width: 12px; height: 12px; background: var(--accent); border-radius: 50%; box-shadow: 0 0 10px var(--accent); }

        .issue-tag { padding: 4px 12px; border-radius: 20px; font-size: 0.8rem; font-weight: 600; }
        .issue-tag.high { background: rgba(239, 68, 68, 0.2); color: #f87171; }
        .issue-tag.medium { background: rgba(245, 158, 11, 0.2); color: #fbbf24; }
        .issue-tag.low { background: rgba(16, 185, 129, 0.2); color: #34d399; }

        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th { text-align: left; color: var(--text-dim); padding: 12px; border-bottom: 1px solid var(--border); }
        td { padding: 12px; border-bottom: 1px solid var(--border); vertical-align: top; }
        
        #radarChart { max-height: 400px; margin: 0 auto; }
    </style>
</head>
<body>
    <div class="container">
        <header>
            <h1>Autonomous QA Copilot</h1>
            <p>Vertical Intelligence & Health Audit Report</p>
        </header>

        <div class="grid">
            <div class="card">
                <h2>📈 System Confidence</h2>
                <div class="stat">${confidence}<span>/100</span></div>
                <p>Derived from coverage and agent verification depth.</p>
            </div>
            <div class="card">
                <h2>🔍 Site Coverage</h2>
                <div class="stat">${coverage}<span>%</span></div>
                <progress style="width:100%; height:10px;" value="${coverage}" max="100"></progress>
            </div>
            <div class="card">
                <h2>🚀 Actions Taken</h2>
                <div class="stat">${state.actionsTaken.length}<span> runs</span></div>
                <div style="font-size: 0.9rem; color: var(--text-dim); margin-top: 10px;">${state.actionsTaken.join(" → ")}</div>
            </div>
        </div>

        <div class="grid">
            <div class="card" style="grid-column: span 2;">
                <h2>⚠️ Health Audit Breakdown</h2>
                <table>
                    <thead>
                        <tr>
                            <th>Type</th>
                            <th>Severity</th>
                            <th>Message</th>
                            <th>Timestamp</th>
                        </tr>
                    </thead>
                    <tbody id="issueTable"></tbody>
                </table>
            </div>
            <div class="card">
                <h2>📊 Diagnostic Mix</h2>
                <canvas id="radarChart"></canvas>
            </div>
        </div>
    </div>

    <script>
        const issues = ${issuesJson};
        const metrics = ${metricsJson};

        // Populate Table
        const table = document.getElementById('issueTable');
        issues.forEach(issue => {
            const row = table.insertRow();
            row.innerHTML = \`
                <td><b>\${issue.type.toUpperCase()}</b></td>
                <td><span class="issue-tag \${issue.severity}">\${issue.severity.toUpperCase()}</span></td>
                <td>\${issue.message}<br><small style="color:var(--text-dim)">\${issue.url}</small></td>
                <td>\${new Date(issue.timestamp).toLocaleTimeString()}</td>
            \`;
        });

        // Diagnostic Radar Chart
        const types = ['console', 'network', 'media', 'validation', 'performance', 'broken-link'];
        const data = types.map(t => issues.filter(i => i.type === t).length);

        const ctx = document.getElementById('radarChart').getContext('2d');
        new Chart(ctx, {
            type: 'polarArea',
            data: {
                labels: types.map(t => t.toUpperCase()),
                datasets: [{
                    data: data,
                    backgroundColor: [
                        'rgba(99, 102, 241, 0.5)',
                        'rgba(244, 63, 94, 0.5)',
                        'rgba(234, 179, 8, 0.5)',
                        'rgba(16, 185, 129, 0.5)',
                        'rgba(168, 85, 247, 0.5)',
                        'rgba(148, 163, 184, 0.5)'
                    ],
                    borderColor: 'rgba(255,255,255,0.2)',
                    borderWidth: 1
                }]
            },
            options: {
                plugins: { legend: { display: false } },
                scales: { r: { ticks: { display: false }, grid: { color: 'rgba(255,255,255,0.1)' } } }
            }
        });
    </script>
</body>
</html>
  `;

  const dashboardPath = path.join(process.cwd(), "dashboard.html");
  fs.writeFileSync(dashboardPath, html);
  console.log(`✅ Visual Dashboard generated at: ${dashboardPath}`);
}
