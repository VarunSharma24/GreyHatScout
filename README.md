# 🛡️ Grey Hat Scout

### Your AI Security Engineer

**AI-powered security analysis for understanding code risks, investigating findings, and generating actionable security reports.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Grey%20Hat%20Scout-8B5CF6?style=for-the-badge)](https://grey-hat-scout.vercel.app/)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6%2B-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Vercel](https://img.shields.io/badge/Deployment-Vercel-black?style=flat-square&logo=vercel)](https://vercel.com/)

---

## Overview

**Grey Hat Scout** is an AI-powered application designed to assist developers and security learners in analyzing source code, understanding potential vulnerabilities, organizing security findings, and producing structured reports.

Built for the **HackIndia AI-First Startup Hackathon**, Scout brings code analysis and security workflows together in a single interface.

Rather than presenting findings as isolated alerts, Scout helps users explore their projects, review identified risks, ask questions about security, and communicate results through downloadable reports.

> **Project:** Grey Hat Scout  
> **Team:** GreyHatz  
> **Led By:** Varun Sharma 
> **Version:** 1.0  
> **Live application:** [grey-hat-scout.vercel.app](https://grey-hat-scout.vercel.app/)

## Platform Features

### 🔍 AI-Powered Code Analysis

Submit source code for AI-assisted security analysis. Scout processes supported inputs and returns structured findings to help users investigate potential issues.

- Paste or upload source code for analysis.
- Review identified security concerns and their severity.
- Explore findings with supporting explanations and recommendations.
- Receive explicit error handling when an analysis cannot be completed.

### 📊 Security Dashboard

A centralized view of the security workflow.

- Review security activity and finding summaries.
- Navigate between the platform's main modules.
- Get a consolidated view of the application's security data.

### 🚨 Findings Management

Keep discovered issues organized and accessible.

- Review findings by severity and category.
- Investigate individual issues.
- Track finding status and review security concerns across projects.

### 🤖 Ask Scout

An AI-assisted security question-and-answer interface for exploring code and security concepts.

- Ask questions related to security analysis.
- Get contextual assistance for understanding potential issues.
- Use AI guidance to support investigation and remediation planning.

### 📄 Security Reports

Turn analysis results into structured, shareable documentation.

- Generate PDF reports from available findings.
- Present severity summaries and recommendations.
- Include organized report sections, headers, and page numbers.
- Avoid presenting database failures as successful, clean assessments.

### 🗂️ Project Management

Organize security work around individual projects.

- Keep project-related security information organized.
- Associate analysis and findings with their relevant projects.
- Apply project ownership checks to protected analysis workflows.

### ⚙️ Settings

Access the application's configurable preferences through the Settings module.

---

## Security & Reliability

Security is part of Scout's application design, not just its subject matter.

| Control | Implementation |
|---|---|
| Authentication | Protected application workflows use session authentication |
| Project authorization | Project ownership is checked before protected project analysis |
| Rate limiting | Redis-backed limits for AI requests and analysis |
| Request validation | Source input and request sizes are validated |
| Structured AI output | Analysis responses use schema-based output validation |
| Failure handling | Provider and database failures are handled separately from successful results |
| Report integrity | Failed assessments are not represented as clean reports |
| Data persistence | PostgreSQL with Prisma ORM |
| Deployment configuration | Environment-based configuration for external services |

### Request limits

The configured application limits include:

- **AI analysis:** 3 requests per 300 seconds per authenticated user.
- **Ask Scout:** 10 requests per 60 seconds per authenticated user.
- **Analysis source input:** Up to 20,000 characters.
- **Analysis request body:** Up to 120 KB.
- **Ask Scout request body:** Up to 256 KB.

Rate limiting is backed by Upstash Redis. 

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend and application framework | Next.js 16 |
| Programming language | JavaScript |
| AI inference | Groq API with `openai/gpt-oss-20b` |
| Database | PostgreSQL |
| ORM | Prisma |
| Rate limiting | Upstash Redis and Upstash Ratelimit |
| Deployment | Vercel |
| Report generation | Application PDF reporting utilities |

### Architecture at a glance

```mermaid
flowchart TD
    A[User] --> B[Grey Hat Scout UI]
    B --> C[Next.js API Routes]
    C --> D[Authentication and Authorization]
    D --> E[Input Validation and Rate Limits]
    E --> F[AI Provider - Groq]
    E --> G[PostgreSQL via Prisma]
    E --> H[Upstash Redis]
    F --> I[Structured Analysis Results]
    G --> I
    I --> J[Dashboard and Findings]
    I --> K[PDF Reports]
    B --> L[Ask Scout]
```

The diagram represents the main application components and intended workflow; individual requests use only the services relevant to that operation.

---

## Getting Started

### Prerequisites

Before running Scout locally, install:

- [Node.js](https://nodejs.org/) compatible with the project's Next.js requirements.
- npm.
- A PostgreSQL database.
- A Groq API key.
- An Upstash Redis database and its REST credentials.

### 1. Clone the repository

```bash
git clone https://github.com/HackIndiaXYZ/ai-first-startup-hackathon-build-a-startup-using-ai-only-greyhatz.git
cd ai-first-startup-hackathon-build-a-startup-using-ai-only-greyhatz
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a local `.env` file based on the environment variables required by the application.

The following names illustrate the expected configuration categories. Confirm the exact variable names in the project's Prisma configuration, provider code, and deployment settings before running the application.

```dotenv
DATABASE_URL=
GROQ_API_KEY=
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
```

### 4. Prepare the database

Ensure your PostgreSQL database is available and the required migrations have been applied.

```bash
npx prisma generate
npx prisma migrate deploy
```

Use the project's documented database setup procedure if your environment requires additional Prisma configuration.

### 5. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Useful commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Generate the Prisma client and build the application |
| `npm start` | Start the production server after building |
| `npm run lint` | Run ESLint |

---

## Project Documentation & Demo

The `docs/` directory contains the project's supporting submission materials.

| Document | Description | Live Link |
|---|---|---|
| AI Usage & Development Report | Documents the development process and AI-assisted workflow | [`VISIT`](/docs/Grey_Hat_Scout_AI_Usage_Development_Report.pdf)    
| Pitch Deck | Presents the product, features, and project concept | [`VISIT`](/docs/Grey_Hat_Scout_Pitch_Deck.pdf)
| Demo Video | Walkthrough of the Grey Hat Scout application | [`VISIT`](/docs/grey_hat_scout_demo_vid.mp4)  
| QR Code | Quick access to the live application | [`VISIT`](/docs/grey_hat_scout_qrcode.png)

See the files in [`docs/`](docs/) for the available materials.<br/>
Demo video is also available on [Youtube](https://youtu.be/waMJ4emwFX8).

### Try the live application

**[Launch Grey Hat Scout →](https://grey-hat-scout.vercel.app/)**

---

## Responsible Use

Grey Hat Scout is intended to support defensive security analysis, secure development, and learning.

AI-generated findings may be incomplete or inaccurate. Review results carefully, validate potential vulnerabilities, and test recommended fixes in an appropriate environment. Scout should complement—not replace—professional security review and established testing practices.

Only analyze code and systems you own or have explicit permission to assess. Do not treat the absence of findings as proof that a system is secure.

---

## Team

**GREYHATZ**

Led by: **Varun Sharma**

---

<p align="center">
  <strong>Grey Hat Scout</strong><br/>
  <em>Your AI Security Engineer</em><br/><br/>
  <a href="https://grey-hat-scout.vercel.app/">Explore the live application</a>
</p>
