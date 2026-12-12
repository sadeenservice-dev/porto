# Eslam Eldeep — Portfolio

Personal portfolio of Eslam Eldeep, a full-stack developer building SaaS products and web apps.

Built with Next.js 15 (App Router), React 19, TypeScript and Tailwind CSS v4. The public content lives in
`lib/portfolio-data.ts` and is assembled into the published document by `lib/portfolio-defaults.ts`, so the
site renders from the repository without needing a database.

## Projects featured

| Project | What it is | Live |
| --- | --- | --- |
| Luma | Personal planning workspace (Next.js, Supabase, Clerk) | https://luma-luma-be42.vercel.app |
| Alba Coffee | Four-surface café operations system (React, TypeScript, Vite) | https://caffe-gamma.vercel.app |
| ORBIA | Headphone storefront with a multi-tenant commerce API (Express, Prisma, PostgreSQL) | https://store-two-rose.vercel.app |
| Luma Web | Luma's marketing landing page (HTML, CSS, Vite) | https://luma-web-steel.vercel.app |

## Development

```bash
npm install --legacy-peer-deps
npm run dev
```

`npm run build` produces the production build. Deployed on Vercel.
