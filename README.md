# 🛡️ Grey Hat Scout

### Your AI-Powered Security Analysis Platform

**Understand security risks. Investigate findings. Make better security decisions.**

Grey Hat Scout is an AI-powered security analysis platform that helps developers and security learners examine source code, investigate potential vulnerabilities, organize security findings, and generate structured security reports.

[![Live Application](https://img.shields.io/badge/Explore%20Platform-Live%20Application-8B5CF6?style=for-the-badge)](https://grey-hat-scout.vercel.app/)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6%2B-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Deployment](https://img.shields.io/badge/Deployment-Vercel-black?style=flat-square&logo=vercel)](https://vercel.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## The Product

Security findings are only useful when people can understand, investigate, prioritize, and act on them.

Grey Hat Scout brings these activities into one application.

Instead of treating security analysis as a collection of disconnected alerts, Scout provides a centralized workspace for examining code, understanding potential risks, managing findings, and producing reports.

### The workflow

**Discover → Analyze → Prioritize → Fix → Verify**

| Stage | Purpose |
|---|---|
| Discover | Submit supported source code for security analysis |
| Analyze | Examine potential risks and understand their context |
| Prioritize | Review findings by severity and category |
| Fix | Use explanations and recommendations to guide remediation |
| Verify | Reassess changes and review the resulting findings |

---

## Platform Capabilities

### 🔍 AI-Powered Code Analysis

Examine source code with AI-assisted security analysis.

- Submit source code through the application.
- Identify potential security concerns.
- Review severity, explanations, and recommendations.
- Receive structured analysis results.
- Handle provider and analysis failures explicitly.

### 📊 Security Dashboard

A centralized overview of security activity.

- Review security activity and finding summaries.
- Navigate between platform modules.
- Access consolidated security information.

### 🚨 Findings Management

Turn analysis results into organized security work.

- Review findings by severity and category.
- Investigate individual findings.
- Track finding status.
- Organize security concerns across projects.

### 🤖 Ask Scout

An AI-assisted security assistant for exploring technical questions.

- Ask security-related questions.
- Understand potential vulnerabilities and security concepts.
- Explore contextual explanations.
- Support investigation and remediation planning.

### 📁 Project Management

Organize security work around individual projects.

- Create and manage projects.
- Associate findings and analysis with relevant projects.
- Access project-related security information.
- Apply project ownership checks to protected workflows.

### 📄 Security Reporting

Generate structured PDF reports from available security findings.

- Present security findings in organized sections.
- Include severity summaries and recommendations.
- Generate downloadable PDF documentation.
- Preserve the distinction between failed assessments and successful results.

### ⚙️ Account & Preferences

Manage application settings through a dedicated settings interface.

---

## Why Grey Hat Scout?

| Challenge | Scout's approach |
|---|---|
| Security results can be difficult to interpret | AI-assisted explanations and recommendations |
| Findings can become disconnected from projects | Centralized project and finding management |
| Security information can be difficult to communicate | Structured PDF reports |
| Investigating security questions takes time | Ask Scout provides AI-assisted guidance |
| Analysis failures can create misleading results | Explicit error handling and report integrity controls |

Scout aims to make security analysis more understandable and actionable, rather than simply producing another list of alerts.

---

## Security & Reliability

Security is a core consideration in the application's architecture.

| Area | Implementation |
|---|---|
| Authentication | Session-based authentication |
| Authorization | Project ownership checks for protected workflows |
| Rate limiting | Redis-backed request limits |
| Input validation | Request and source-input validation |
| AI output | Schema-based structured output validation |
| Error handling | Separate handling for provider and database failures |
| Report integrity | Failed assessments are not represented as clean results |
| Data persistence | PostgreSQL with Prisma ORM |
| Configuration | Environment-based service credentials |

### Configured request limits

| Operation | Configured limit |
|---|---|
| AI analysis | 3 requests per 300 seconds per authenticated user |
| Ask Scout | 10 requests per 60 seconds per authenticated user |
| Analysis source input | 20,000 characters |
| Analysis request body | 120 KB |
| Ask Scout request body | 256 KB |

Rate limiting is backed by Upstash Redis.

---

## Technology Architecture

Grey Hat Scout uses a modern JavaScript application stack.

| Layer | Technology |
|---|---|
| Application framework | Next.js 16 |
| Language | JavaScript |
| AI inference | Groq API |
| AI model | `openai/gpt-oss-20b` |
| Database | PostgreSQL |
| ORM | Prisma |
| Rate limiting | Upstash Redis and Upstash Ratelimit |
| Deployment | Vercel |
| Reporting | Application PDF generation utilities |

### High-level architecture

```mermaid
flowchart TD
    A[User] --> B[Grey Hat Scout Interface]
    B --> C[Next.js Application]
    C --> D[Authentication and Authorization]
    D --> E[Validation and Rate Limiting]
    E --> F[AI Provider - Groq]
    E --> G[PostgreSQL - Prisma]
    E --> H[Upstash Redis]
    F --> I[Structured Results]
    G --> I
    I --> J[Dashboard and Findings]
    I --> K[PDF Reports]
    B --> L[Ask Scout]
    L --> E
```

The diagram represents the main application components. Individual requests interact only with the services required for their operation.

---

## Getting Started

Run Grey Hat Scout locally for development and exploration.

### Prerequisites

- Node.js compatible with the project's Next.js requirements
- npm
- PostgreSQL database
- Groq API key
- Upstash Redis account and REST credentials

### 1. Clone the repository

```bash
git clone https://github.com/VarunSharma24/GreyHatScout.git
cd GreyHatScout
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a local `.env` file using the exact variable names required by the application.

Example configuration categories:

```dotenv
DATABASE_URL=
GROQ_API_KEY=
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
```

Check the application's configuration and deployment settings for the complete list of required variables.

**Never commit real API keys, database credentials, or other secrets to Git.**

### 4. Prepare the database

Configure PostgreSQL and apply the project's migrations.

```bash
npx prisma generate
npx prisma migrate deploy
```

Use the project's Prisma configuration and database setup requirements when preparing a new environment.

### 5. Start the development server

```bash
npm run dev
```

Open:

`http://localhost:3000`

### Available commands

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Generate the Prisma client and build the application |
| `npm start` | Start the production server |
| `npm run lint` | Run ESLint |

---

## Product Preview & Resources

### Live Application

Explore the deployed application:

**[Launch Grey Hat Scout →](https://grey-hat-scout.vercel.app/)**

### Project Resources

| Resource | Description |
|---|---|
| [AI Usage & Development Report](docs/Grey_Hat_Scout_AI_Usage_Development_Report.pdf) | Development process and AI-assisted workflow |
| [Pitch Deck](docs/Grey_Hat_Scout_Pitch_Deck.pdf) | Product concept, problem, and solution |
| [Demo Video](https://youtu.be/waMJ4emwFX8) | Application walkthrough |
| [Application QR Code](docs/grey_hat_scout_qrcode.png) | Quick access to the live application |

---

## Responsible Use

Grey Hat Scout is designed to support defensive security analysis, secure software development, and cybersecurity education.

AI-generated results may be incomplete or inaccurate. Findings should be independently reviewed and validated before taking action.

- Analyze only code and systems you own or have explicit permission to assess.
- Review recommendations before applying changes.
- Validate potential vulnerabilities using appropriate methods.
- Do not interpret the absence of findings as proof that software is secure.

Grey Hat Scout is an assistance tool, not a replacement for professional security assessment.

---

## Project Information

| Detail | Information |
|---|---|
| Product | Grey Hat Scout |
| Team | GreyHatZ |
| Project Lead | Varun Sharma |
| Version | 1.0 |
| Origin | HackIndia AI-First Startup Hackathon |
| Deployment | Vercel |
| License | MIT |

### Developed by GreyHatZ

Built with a focus on AI-assisted security analysis, practical developer workflows, and making security information easier to understand.

---

<div align="center">

### 🛡️ Grey Hat Scout

**Understand. Investigate. Secure.**

[Explore the Platform](https://grey-hat-scout.vercel.app/) · [View Source Code](https://github.com/VarunSharma24/GreyHatScout)

</div>
