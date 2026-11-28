# Nexusgrid NFiber — Customer & Admin Operations Portal

Production Next.js (App Router) portal for **Nexusgrid NFiber** fiber-optic and wireless ISP operations in Abuja, Nigeria.

## Tech Stack
- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript (`strict: true`)
- **Styling:** Tailwind CSS (flat, dark-mode-first `#09090b` / `#18181b` infrastructure UI)
- **Typography:** Geist Sans & Geist Mono (`geist`)
- **Icons:** Lucide React (`lucide-react`)

## Environment Setup

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

| Variable | Default | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | `https://billing.nexusgrid.com.ng` | Base URL for the Nexusgrid FastAPI backend |

## Development & Verification

```bash
npm install
npm run dev
```

Type-check and build for Vercel production:

```bash
npx tsc --noEmit
npm run build
```

## Routes
- `/` — 3-step public estate availability check, NFiber speed plan selection, account signup, and Paystack checkout redirect.
- `/dashboard` — Customer self-service portal (`ng_customer_token`), account/installation status banners, Auto-Pay toggle, and PPPoE credentials.
- `/admin` — Admin NOC operations portal (`ng_admin_token`) with RBAC (`super_admin`, `support`, `field_tech`), KPI overview, subscriber install/CoA actions, Abuja estate coverage controls, and MikroTik RouterOS v7 script generator.
