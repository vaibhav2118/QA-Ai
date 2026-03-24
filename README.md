# 🤖 QA AI System: Autonomous QA Copilot

An advanced, autonomous AI-driven QA testing system built with **Playwright**, **TypeScript**, and **OpenAI**. This tool performs deep, intelligent exploration of web applications, identifies bugs, audits UX, and generates comprehensive reports—all without manual script writing.

## 🚀 Key Features

- **Autonomous Exploration**: Intelligent navigation engine that analyzes page structures, identifies interactive elements, and decides where to explore next.
- **Parallel Multi-Agent Architecture**: Uses specialized agents (Isolated Browser Contexts) to perform targeted audits:
  - 🔗 **Broken Link Agent**: Finds dead links and 404s.
  - 🖼️ **Broken Media Agent**: Identifies missing images or broken videos.
  - ⚠️ **Console Error Agent**: Monitors and reports browser console errors.
  - 📝 **Form Validation Agent**: Automatically tests forms with various inputs.
  - 🧪 **Performance Agent**: Measures and scores page performance metrics.
  - 🛡️ **Network Health Agent**: Monitors API responses and network failures.
- **AI-Powered Reasoning**: Leverages LLMs to understand page context, audit UX/accessibility, and reason about complex user flows.
- **Intelligent Coverage Tracking**: Calculates composite coverage scores based on page visits, form interactions, and flow depth.
- **Regression Detection**: Tracks behavioral consistency using flow hashes to detect regressions between test runs.
- **Professional Reporting**: 
  - 📄 **Executive Reports**: High-level summaries for stakeholders.
  - 📊 **Visual Health Dashboard**: Interactive HTML reports with live metrics.
  - 📂 **Enterprise CSV/JSON Reports**: Detailed data for developers and CI/CD integration.

## 🛠️ Tech Stack

- **Core Engine**: TypeScript, Playwright (Chromium)
- **AI Layer**: OpenAI GPT Models
- **Data & Metrics**: ExcelJS, Custom State Management
- **Reporting**: Vanilla CSS/HTML Dashboard Generator

## 🏁 Getting Started

### 1. Prerequisites
- Node.js (v18 or higher)
- npm or yarn

### 2. Installation
```bash
# Clone the repository
git clone https://github.com/vaibhav2118/QA-Ai.git
cd QA-Ai

# Install dependencies
npm install

# Install Playwright browsers
npx playwright install chromium
```

### 3. Configuration
Create a `.env` file in the root directory and add your OpenAI API key:
```env
OPENAI_API_KEY=your_openai_api_key_here
```

### 4. Running the Copilot
To start an autonomous QA session:
```bash
npm run dev
```

## 🏗️ Architecture

- **`apps/test-runner`**: The main entry point and session orchestrator.
- **`packages/core-engine`**: Contains the state manager, orchestrator, page analyzers, and dashboard generators.
- **`packages/agents`**: Specialized auditing agents that run in parallel.
- **`packages/ai-layer`**: LLM clients, reasoning logic, and report writing tools.

## 📊 Sample Dashboard
The system generates a `dashboard.html` file after each run, providing a visual representation of the site's health, coverage, and identified issues.

---
Built with ❤️ by [Vaibhav Salegave](https://github.com/vaibhav2118)
