# TradeDiary — Professional Trading Journal & Analytics Platform

[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5.17-2D3748?style=flat-square&logo=prisma)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)](#license)

**TradeDiary** is a full-featured, high-performance trading journal and performance analytics platform engineered for financial market traders across Forex, Crypto, Stocks, Options, and Futures. Built from scratch with clean modular architecture and wipe coding methodologies, TradeDiary transforms raw trade data into actionable performance insights, behavioral discipline tracking, and strategic playbooks.

---

## 🌟 Key Features

### 📊 Real-Time Dashboard & Financial Metrics
- **Live Statistics**: Auto-calculates Total P&L, Win Rate, Risk-to-Reward Ratio, and Open/Closed Trade status using DB-side SQL aggregations to prevent floating-point rounding errors.
- **Multi-Currency Support**: Native currency formatting engine supporting INR (`en-IN` lakh/crore grouping), USD, EUR, and custom symbols.

### 📈 Advanced Performance Analytics
- **Equity Curve Visualizer**: Interactive cumulative P&L chart built with Recharts.
- **Core Quant Metrics**: Profit Factor, Expectancy per trade, Max Drawdown peak-to-trough analysis, and Average R-Multiple.
- **Deep-Dive Breakdowns**: Categorized performance by Asset Class, Symbol, Strategy, Custom Tags, Day of Week, and Hour of Day.
- **Activity Heatmap**: Sunday-start calendar heatmaps visualizing daily net gains and losses.

### 🧠 Behavioral Psychology & Discipline Tracking
- **Daily Mindset Journal**: Track Mood Rating, Energy Level, Discipline Score, Sleep Hours, Pre-market notes, and EOD reflections.
- **Automated Behavior Alerts**: Real-time detection for **Revenge Trading** (trades opened shortly after a loss), **Overtrading Days** (trade volume spikes), and Win/Loss streaks.
- **Per-Trade Psychology**: Preset dropdowns for Pre-Trade Mindset (`FOMO`, `Anxious`, `Calm`), In-Trade Mindset (`Followed Plan`, `Panicked`), and Primary Execution Mistakes.

### 📖 Strategy Playbook
- **Rule Checklists**: Define strategic trading rules and checklist items per strategy.
- **Strategy Metrics**: Analyze win rate and P&L breakdown per trading strategy.
- **Safe Cascade Deletion**: Deleting a strategy safely detaches linked trades without deleting historical trade logs.

### 📤 Imports, Exports & Reports
- **CSV Trade Importer**: Import trade history via generic CSV format with duplicate trade detection and per-row validation reporting.
- **PDF Report Exporter**: Generate server-side performance reports as downloadable PDFs via `PDFKit`.
- **CSV Data Exporter**: Unpaginated CSV exports matching current list filters.

### 📸 Attachments & 💳 Subscriptions
- **Cloudinary Storage**: Direct image lightbox previews and PDF document attachments on trade entries.
- **Stripe Billing**: Tiered Free vs. Pro subscription gating for PDF exports with webhook syncing.

---

## 🛠️ Architecture & Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 14 (App Router, Server Components, Server Actions, Route Handlers) |
| **Language** | TypeScript (Strict Type Safety) |
| **Database** | PostgreSQL (Neon / Supabase) with Prisma ORM |
| **Authentication** | Auth.js v5 (NextAuth) — Google OAuth & Email/Password with JWT sessions |
| **State & Caching** | TanStack React Query (`useQuery`) & Optimistic UI Updates |
| **Form Validation** | Zod Schema Validation |
| **Styling & Motion**| Tailwind CSS (CSS Variable Tokens) + Framer Motion (Responsive Drawer) |
| **Charts & Exporters**| Recharts, Cloudinary SDK, PDFKit |

---

## 📁 Repository Structure

```
tradediary/
├── app/                        # Next.js App Router Structure
│   ├── (auth)/                 # Login & Signup pages
│   ├── (dashboard)/            # Authenticated core dashboard & feature routes
│   │   ├── analytics/          # Analytics & Breakdown charts
│   │   ├── dashboard/          # Summary dashboard
│   │   ├── psychology/         # Psychology Journal & Behavior Alerts
│   │   ├── reports/            # PDF Export & Summary reports
│   │   ├── settings/           # Profile settings, Tags manager & Billing
│   │   ├── strategies/         # Strategy Playbook
│   │   └── trades/             # Trade Journal (List, Detail, Import, Export)
│   ├── (onboarding)/           # User onboarding setup wizard
│   └── api/                    # Stripe Webhook & NextAuth route handlers
├── components/                 # UI Component Library (Analytics, Layout, Trades, etc.)
├── lib/                        # Server Actions, Database Queries, Exporters & Math Helpers
├── prisma/                     # Database Schema & Migrations (`schema.prisma`)
└── README.md                   # Project Documentation
```

---

## 🚀 Local Setup & Installation

### Prerequisites
- Node.js `v18.0.0` or higher
- PostgreSQL Database URL (Neon / Supabase / Local PostgreSQL)

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/Anwar-Ahmad31/tradediary.git
cd tradediary
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the root directory:
```env
DATABASE_URL="postgresql://user:password@host/dbname?sslmode=require"
AUTH_SECRET="your-generated-auth-secret-min-32-chars"
AUTH_TRUST_HOST=true
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# Optional Extensions
CLOUDINARY_CLOUD_NAME=""
CLOUDINARY_API_KEY=""
CLOUDINARY_API_SECRET=""
STRIPE_SECRET_KEY=""
STRIPE_WEBHOOK_SECRET=""
STRIPE_PRO_PRICE_ID=""
```

### 3. Database Generation & Migrations
```bash
# Generate Prisma Client
npm run db:generate

# Push schema to database
npm run db:migrate
```

### 4. Build & Launch Server
```bash
# Production Build
npm run build

# Start Production Server
npm start
```
Visit `http://localhost:3000` in your browser.

---

## 📄 License
This project is licensed under the MIT License — see the LICENSE file for details.
