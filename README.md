# Castform Voice Platform

![License](https://img.shields.io/badge/license-Private-blue.svg)
![Status](https://img.shields.io/badge/status-Live-success.svg)
![Stack](https://img.shields.io/badge/tech-Next.js_15_|_Cloudflare_Edge-black.svg)

**Castform Voice** is an enterprise-grade Voice AI orchestration platform designed to democratize access to intelligent conversational agents. By combining ultra-low latency edge compute with state-of-the-art LLMs and Voice Synthesis, Castform enables businesses to deploy human-like voice agents that can handle complex workflows, schedule appointments, and manage customer relationships at scale.

We are bridging the gap between static IVR systems and true AI intelligence, providing a unified workspace for teams to build, test, and perform.

---

## 🎯 Real-World Applications

Castform is built to solve diverse business challenges through voice automation:

### 📞 Intelligent Inbound Support
Replace rigid phone trees with fluid conversational AI.
- **Instant Triage:** Agents understand intent and route calls immediately.
- **24/7 Availability:** Zero wait times for customers, regardless of volume.
- **FAQ Handling:** Automatically resolve common queries without human intervention.

### 💼 Outbound Sales & Lead Gen
Scale outreach without scaling headcount.
- **Batch Campaigns:** Upload CSV contacts and trigger thousands of calls simultaneously.
- **Lead Qualification:** Agents ask qualifying questions and tag high-value prospects in real-time.
- **Warm Handoffs:** Seamlessly transfer hot leads to human closers.

### 🗓️ Autonomous Scheduling
Turn conversations into calendar events.
- **Direct Integration:** Agents check Google Calendar availability in real-time.
- **Booking Management:** Negotiate times, book slots, and send calendar invites automatically during the call.
- **Reminders:** Proactive outbound calls to reduce appointment no-shows.

---

## 🚀 Comprehensive Feature Suite

### 🎙️ Agent Orchestration
Design agents that represent your brand perfectly.
- **Multi-Model Intelligence:** Select from top-tier LLMs to power conversation logic.
- **Voice Synthesis Library:** Access 20+ ultra-realistic voice models with customizable stability and similarity boost.
- **Prompt Engineering Studio:** Define complex personas, rule sets, and operational boundaries using our advanced system prompt editor.
- **Dynamic Variable Injection:** Personalize every call by injecting contact names, account details, and custom data into the agent's context.

### ⚡ Operational Control Center
- **Live Call Dashboard:** Monitor active calls in real-time with status indicators.
- **Detailed Analytics:** Track minutes usage, cost-per-call, and success rates.
- **Transcript Repository:** Searchable history of every conversation with full text transcripts and audio downloads.
- **Telephony Management:** Instantly provision and configure local phone numbers via Twilio integration.

### 🏢 Collaborative Workspace
Built for teams, not just individuals.
- **Multi-Tenant Organization:** Create distinct workspaces for different clients or departments.
- **Team Invitations:** Seamlessly onboard team members with secure email invitations.
- **Role-Based Access:** Control who can view billing, edit agents, or launch campaigns.

### � Financial Infrastructure
- **Flexible Billing Engine:** Integrated billing system supporting both subscription tiers and usage-based top-ups.
- **Auto-Recharge:** "Set and forget" wallet management ensures operations never stop due to insufficient funds.
- **Usage Transparency:** Granular breakdown of costs per agent and per campaign.

---

## 🛠️ Technical Architecture

Designed for performance, scalability, and maintainability.

- **Edge-First Design:** Deployed on **Cloudflare Pages** with **Edge Runtime** to minimize latency—crucial for voice applications.
- **Database:** **Cloudflare D1** (Distributed SQLite) provides a high-read-throughput relational database at the edge.
- **Type-Safety:** End-to-end **TypeScript** implementation reduces runtime errors and accelerates development.
- **Security:** **NextAuth.js** powered authentication with middleware protection for all API and dashboard routes.

---

## 📂 Project Structure

A clean, modular architecture separating concerns for maximum scalability.

```bash
├── app/                  # Next.js App Router
│   ├── (dashboard)/      # Authenticated Workspace
│   │   ├── agents/       # Agent Builder & Config
│   │   ├── calls/        # Analytics & History
│   │   ├── contacts/     # CRM & CSV Import
│   │   └── teams/        # Member Management
│   └── api/              # Edge API Routes (Webhooks/Payments)
├── lib/                  # Shared Utilities
│   ├── clients/          # Twilio, VAPI, Stripe Wrappers
│   └── db/               # D1 Schema & Queries
├── components/           # Design System (Radix UI)
└── migrations/           # SQL Database Versioning
```

---

## 💻 Getting Started

### Prerequisites
- Node.js 20+
- Cloudflare Wrangler CLI
- Stripe CLI

### Quick Setup

1. **Clone & Install**
   ```bash
   git clone <repo-url>
   npm install
   ```

2. **Environment Config**
   Set up your `.env.local` with keys for VAPI, Twilio, OpenAI, and Stripe.

3. **Launch Development Envs**
   ```bash
   # Run the Next.js dev server
   npm run dev
   ```

4. **Database Migration**
   ```bash
   # Initialize local D1 database
   npm run migrations-local
   ```

---

## 🔒 Enterprise Security
- **Data Isolation:** Strict tenant separation ensures data privacy.
- **Secure Webhooks:** Signature verification for all external callback events (Stripe/VAPI).
- **Compliance Ready:** Structured logging and retention policies.

