# QRSafe - QR Identity Platform

QRSafe ek smart QR identity platform hai - lost & found QR tags, family identity
plans, emergency cards aur ek complete admin panel ke saath. Ye README aapko is
project ko apne PC par **localhost** par chalane ka pura tarika batata hai.

---

## 1. Requirements (kya chahiye)

| Software   | Version        | Download                                        |
| ---------- | -------------- | ----------------------------------------------- |
| Node.js    | 20.9 or higher | https://nodejs.org (LTS version install karein) |
| npm        | comes with Node.js | (no separate install needed)                |
| Bun (optional) | latest     | https://bun.sh - agar aap bun use karte ho, fast hai |

Check karne ke liye terminal mein:
```
node -v    (20.9+ hona chahiye)
npm -v
```

> Note: Project Windows, macOS aur Linux - teeno par chalta hai.

---

## 2. Quick Start (3 commands, bas)

Code download karne ke baad project folder mein terminal kholo, phir:

```bash
# Step 1: Dependencies install (pehli baar mein 2-4 minute lagenge)
npm install

# Step 2: Development server start
npm run dev

# Step 3: Browser mein kholo
# http://localhost:3000
```

Bas! Database file (`db/custom.db`) code ke saath hi aati hai aur pehle se
seeded hoti hai - products, demo user, admin sab kuch already loaded hai.
Koi aur setup ki zaroorat NAHI hai.

Agar aap bun use karte ho to same commands bun ke saath:
```bash
bun install
bun run dev
```

---

## 3. Login Credentials

| Role             | Email                        | Password      | Kahan use hota hai              |
| ---------------- | ---------------------------- | ------------- | ------------------------------- |
| Platform Owner (Admin Panel) | mdkamrealam858788@gmail.com | Danish@8587   | Admin panel login |
| Demo Customer    | demo@qrsafe.in               | Demo@12345    | Customer dashboard demo         |

**Secret admin entry:** Homepage par FAQ section mein `support@qrsafe.in` text
par 5 baar click karo - admin panel khul jayega.

Admin panel mein staff desk accounts (orders@qrsafe.in, support@qrsafe.in) ke
passwords `ADMIN_CREDENTIALS.txt` file mein likhe hue milenge.

> Admin password reset karna ho to: `npm run admin:setup` - ye password
> wapas `Danish@8587` set kar deta hai.

---

## 4. Saare npm Scripts (kya kya commands hain)

| Command              | Kya karta hai                                                          |
| -------------------- | ---------------------------------------------------------------------- |
| `npm run dev`        | Development server start karta hai (localhost:3000) - daily use ke liye |
| `npm run dev:win`    | Same as dev, agar aap plain Windows CMD mein ho aur `tee` error aaye    |
| `npm run build`      | Production build banata hai (.next/standalone folder)                   |
| `npm run start`      | Production server start karta hai (build ke baad)                       |
| `npm run db:setup`   | NAYA database banata hai: schema push + poora seed data (first time)    |
| `npm run db:seed`    | Sirf demo/seed data dobara bharta hai (existing database par)           |
| `npm run db:push`    | Prisma schema se database table update karta hai                        |
| `npm run db:generate`| Prisma client regenerate karta hai                                      |
| `npm run admin:setup`| Admin credentials reset karta hai (Danish@8587)                         |
| `npm run db:reset`   | Database wipe + migrate (advanced - data loss hoga)                     |
| `npm run lint`       | Code quality check                                                      |

---

## 5. Fresh Database (agar db folder na ho ya corrupt ho)

Code ke saath `db/custom.db` file aati hai (pehle se bhari hui). Agar kabhi
wo delete ho jaye ya naya khali database chahiye:

```bash
# .env file check karo (project root mein honi chahiye, ye content hona chahiye):
#   DATABASE_URL=file:../db/custom.db
# Agar nahi hai to:
copy .env.example .env     (Windows)
cp .env.example .env       (macOS/Linux)

# Ab database banao + seed data bharo:
npm run db:setup
```

Ye command database file, saare products, demo user, demo QRs, orders aur admin
accounts - sab kuch bana degi. Uske baad `npm run dev` chalao.

---

## 6. Production Build (hosting par deploy karne ke liye)

```bash
npm run build     # production build banata hai
npm run start     # production server start (port 3000)
```

**Important (production):** Agar `npm run start` ke baad database na mile to
`.env` mein `DATABASE_URL` ko absolute path par set karein, e.g.:
- Windows: `DATABASE_URL=file:C:\projects\qrsafe\db\custom.db`
- macOS/Linux: `DATABASE_URL=file:/home/you/qrsafe/db/custom.db`

Uske baad dobara `npm run build` aur `npm run start`.

---

## 7. Troubleshooting (common problems)

**"Port 3000 is already in use"**
- Koi aur app 3000 par chal raha hai. Band karo ya:
  `npx next dev -p 3001` (phir browser mein localhost:3001)

**Windows CMD mein `tee is not recognized` ya pipe error**
- `npm run dev:win` use karo, ya PowerShell / Git Bash mein `npm run dev`.

**Prisma error: "Database does not exist" / P1001 / P2021**
- `.env` file check karo - `DATABASE_URL=file:../db/custom.db` hona chahiye.
- `db` folder project root mein hai? Nahi to `npm run db:setup` chalao.

**`npm install` fail ho jaye**
- Node version 20.9+ confirm karo (`node -v`).
- Cache clear: `npm cache clean --force` phir dobara `npm install`.

**Admin login kaam nahi kar raha**
- `npm run admin:setup` chalao - credentials reset ho jayenge (upar section 3).

**Homepage demo QR kaam nahi kar raha (fresh db ke baad)**
- `npm run db:seed` chalao - demo identity wapas ban jayegi.

---

## 8. Tech Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS 4 + shadcn/ui + Framer Motion
- **3D:** three.js (@react-three/fiber + drei)
- **Database:** SQLite (file based, zero setup) via Prisma ORM
- **Auth:** Custom session auth + bcrypt password hashing
- **QR:** qrcode library (server side generation)

## 9. Project Structure (important folders)

```
src/app/           Pages aur API routes (App Router)
src/components/    UI components (shadcn/ui + custom)
src/lib/           Utilities (db client, auth helpers)
prisma/            Database schema + seed data
db/                SQLite database file (custom.db)
scripts/           Setup/maintenance scripts
public/            Static assets
```
