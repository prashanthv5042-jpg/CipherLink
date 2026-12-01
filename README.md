# CipherLink — Custom Secret Code Exchange

**CipherLink** is a beginner-friendly, full-stack Next.js web application where a sender designs a custom 52-letter substitution cipher alphabet (`a–z` and `A–Z`), encodes secret messages directly in the browser, and generates a shareable decoder link so a receiver can restore the original message—without ever storing messages in the database.

---

## Security Disclaimer

> **Substitution ciphers are NOT strong encryption.**  
> CipherLink is designed for fun, education, puzzles, and lightweight obfuscation. Never use a substitution cipher to protect passwords, financial information, or sensitive secrets. Additionally, treat every sharing link as a bearer credential: anyone with the URL can retrieve that alphabet until it expires or is revoked.

---

## Technology Stack

- **Framework:** Next.js (App Router) + React + TypeScript
- **Styling:** Tailwind CSS (dark futuristic navy/charcoal theme with glassmorphic cards)
- **Icons:** Lucide React
- **ORM & Database:** Prisma ORM + SQLite (local development) / PostgreSQL (production)
- **Backend API:** Next.js Route Handlers (`app/api/ciphers/...`)
- **Testing:** Vitest

---

## Project Structure

```text
cipherlink/
├── app/
│   ├── api/ciphers/
│   │   ├── route.ts                 # POST /api/ciphers (create & save mapping)
│   │   └── [publicId]/route.ts      # GET & DELETE /api/ciphers/[publicId]
│   ├── create/page.tsx              # Custom 52-letter alphabet generator page
│   ├── encode/page.tsx              # Message encoder page
│   ├── decode/
│   │   ├── page.tsx                 # Paste sharing link / ID landing page
│   │   └── [publicId]/page.tsx      # Receiver shared decoder page
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                     # Home page
├── components/
│   ├── AlphabetEditor.tsx
│   ├── Footer.tsx
│   ├── MessageDecoder.tsx
│   ├── MessageEncoder.tsx
│   ├── Navbar.tsx
│   ├── ShareLink.tsx
│   ├── SharedCipherLoader.tsx
│   └── Toast.tsx
├── lib/
│   ├── cipher-service.ts            # Database CRUD & link expiry/revocation rules
│   ├── cipher.ts                    # Shared Unicode-safe encode/decode algorithms
│   ├── prisma.ts                    # Prisma client singleton
│   ├── rate-limit.ts                # Sliding-window in-memory rate limiter
│   ├── utils.ts                     # File download, date & link helpers
│   └── validation.ts                # Server & client 52-letter validation
├── prisma/
│   └── schema.prisma                # Cipher database model
├── tests/
│   ├── api-ciphers.test.ts          # API + SQLite integration tests
│   └── cipher.test.ts               # Unit tests for cipher & validation logic
├── types/
│   └── cipher.ts
├── .env.example
├── .gitignore
├── next.config.ts
├── package.json
├── tailwind.config.ts
└── vitest.config.ts
```

---

## Required Software

- **Node.js** 20+ (tested on Node.js v26.13.1)
- **npm** 10+
- **Git** (for pushing to GitHub)

---

## Getting Started (Windows PowerShell)

### 1. Navigate to the Project Directory

```powershell
cd "C:\Users\prash\.gemini\antigravity\scratch\cipherlink"
```

### 2. Install Dependencies

```powershell
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env`:

```powershell
Copy-Item .env.example .env
```

Default `.env` contents:

```env
DATABASE_URL="file:./dev.db"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 4. Initialize Prisma & Create the Local SQLite Database

```powershell
npx prisma generate
npx prisma db push
```

This generates the Prisma Client and creates `prisma/dev.db` with the `Cipher` table.

### 5. Start the Development Server

```powershell
npm run dev
```

Open your browser and visit:

- Home: `http://localhost:3000`
- Create Cipher: `http://localhost:3000/create`
- Encode Message: `http://localhost:3000/encode`
- Decode Message: `http://localhost:3000/decode`

---

## How Frontend & Backend Communicate

1. **Alphabet Creation (`/create`)**:
   - React validates all 52 symbols live in the browser using `validateCipherMapping()` from `lib/validation.ts`.
   - Your active alphabet is stored in `localStorage` so moving to `/encode` immediately uses your custom mapping.
2. **Encoding (`/encode`)**:
   - Encoding happens **100% in your browser** using `encodeMessage()` from `lib/cipher.ts`.
   - It iterates over Unicode code points (`Array.from(text)`), substituting `a–z` and `A–Z` while leaving spaces, numbers, punctuation, and emojis untouched.
   - Plaintext and encoded messages are **never** sent to or stored in the database.
3. **Sharing Link (`POST /api/ciphers`)**:
   - When you click **Generate Sharing Link**, the browser sends `{ name, mapping, expiresInDays }` to `POST /api/ciphers`.
   - The server re-validates all 52 symbols (never trusting client validation alone), generates a 128-bit cryptographically random `publicId` with Node.js `crypto.randomBytes(16).toString("base64url")`, saves the mapping to SQLite via Prisma, and returns `http://localhost:3000/decode/<publicId>`.
4. **Decoding (`/decode/[publicId]`)**:
   - The receiver opens the link. `SharedCipherLoader` calls `GET /api/ciphers/[publicId]`.
   - The backend verifies the link exists, is not expired, and has not been revoked, then returns `{ publicId, name, mapping, createdAt, expiresAt }`.
   - The receiver pastes the ciphertext and clicks **Decode Message**, running `decodeMessage()` in the browser. Unrecognized symbols or unencoded English letters produce an explicit error instead of silently corrupting the output.
5. **Revocation (`DELETE /api/ciphers/[publicId]`)**:
   - Clicking **Revoke Link** (with confirmation) sets `revokedAt` in the database so future `GET` requests return `410 Gone`.

---

## Rate Limiting Note

`lib/rate-limit.ts` implements an in-memory sliding-window rate limiter. This works well on a single Node.js process (local development or a single container). In serverless environments (such as Vercel), each function instance maintains separate memory, so for production serverless deployments you should back rate limits with a shared store like Redis (for example, Upstash Ratelimit).

---

## Running Tests & Quality Checks

Run the automated test suite (unit + API/database integration tests):

```powershell
npm test
```

Run TypeScript type checking and a production build:

```powershell
npm run typecheck
npm run build
```

---

## Pushing to GitHub (Windows PowerShell)

```powershell
git init
git add .
git commit -m "Initial commit: CipherLink custom substitution cipher web app"
git branch -M main
git remote add origin https://github.com/prashanthv5042-jpg/CipherLink.git
git push -u origin main
```

---

## Preparing for Production Deployment (PostgreSQL)

SQLite (`file:./dev.db`) is great for local development, but serverless platforms (like Vercel) have ephemeral filesystems. For production, use a persistent **PostgreSQL** database (e.g., Neon, Supabase, Railway, or RDS):

1. Update `prisma/schema.prisma`:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
2. Set production environment variables on your hosting provider:
   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/cipherlink?sslmode=require"
   NEXT_PUBLIC_APP_URL="https://your-domain.com"
   ```
3. Run migrations during deployment:
   ```powershell
   npx prisma migrate deploy
   npm run build
   ```
