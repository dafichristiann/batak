# Tanah Batak Landing Page (Option A) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace `/` direct-to-map entry with a full Tanah Batak landing page adapted from the REA of `ohhmydesign.com` (Option A), while moving the interactive 3D map to `/peta`.

**Architecture:** Move `<BatakMapExplorer />` from `apps/web/src/app/page.tsx` to `apps/web/src/app/peta/page.tsx` and update all map links (`/?puak=`, `/?place=`, `SiteHeader`, `BatakMapExplorer` history sync) to `/peta`. Build a dedicated server-hydrated landing page in `apps/web/src/components/TanahBatakLanding.tsx` (with modular subcomponents for the particle canvas hero and interactive sections) powered by `getServerSeedBundle('id' | 'en')` and styled using Tanah Batak's 2-tier design tokens (`Plus Jakarta Sans` + `Noto Sans Batak`, Ulos/Toba palette, light & dark modes).

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, CSS Custom Properties (`globals.css`), Lucide React, Canvas 2D, Vitest.

## Global Constraints
- **No top ruler bar** (`.ruler` from reference is strictly omitted).
- **Typography:** Only Tanah Batak fonts (`Plus Jakarta Sans` + `Noto Sans Batak` with BCP-47 `lang="*-Batk"`). Do NOT load or reference `ohhmydesign.com` fonts.
- **Colors:** Use semantic tokens from `apps/web/src/app/globals.css` (`--color-bg-canvas`, `--color-surface-card`, `--color-accent-primary`, `--color-accent-secondary`, `--color-accent-link`, `--color-text-primary`, `--color-text-secondary`, etc.), supporting both Light and `[data-theme='dark']`.
- **Centerpiece Text:** Interactive particle canvas displays **"TANAH BATAK"**.
- **Accessibility & Motion:** WCAG 2.2 AA contrast, keyboard-operable controls (`<button>` / `<a href>`), `:focus-visible`, and `prefers-reduced-motion: reduce` fallbacks.
- **Real Content:** All gallery cards, metrics, 6 Puak highlights, scripts, and FAQs use real Tanah Batak domain data from `getServerSeedBundle()`.

---

### Task 1: Relocate Interactive 3D Map to `/peta` and Update All Links

**Files:**
- Create: `apps/web/src/app/peta/page.tsx`
- Modify: `apps/web/src/components/BatakMapExplorer.tsx`
- Modify: `apps/web/src/components/SiteHeader.tsx`
- Modify: `apps/web/src/app/sitemap.ts`
- Modify: `apps/web/src/app/clans/[slug]/page.tsx`
- Modify: `apps/web/src/app/customs/[slug]/page.tsx`
- Modify: `apps/web/src/app/dishes/[slug]/page.tsx`
- Modify: `apps/web/src/app/figures/[slug]/page.tsx`
- Modify: `apps/web/src/app/history/[slug]/page.tsx`
- Modify: `apps/web/src/app/houses/[slug]/page.tsx`
- Modify: `apps/web/src/app/places/[slug]/page.tsx`
- Modify: `apps/web/src/app/puak/[slug]/page.tsx`
- Modify: `apps/web/src/app/songs/[slug]/page.tsx`
- Modify: `apps/web/src/app/tourism/[slug]/page.tsx`
- Modify: `apps/web/src/app/ulos/[slug]/page.tsx`

- [ ] **Step 1:** Create `apps/web/src/app/peta/page.tsx` rendering `<BatakMapExplorer />` with map metadata.
- [ ] **Step 2:** Update `BatakMapExplorer.tsx` `replaceState` target from `/` to `/peta` and make the `Tanah Batak` brand a `<Link href="/">` back to the landing page.
- [ ] **Step 3:** Update `SiteHeader.tsx` (`Peta 3D` link -> `/peta${qs}`, add `Beranda` link -> `/${qs}`), `sitemap.ts` (add `/peta`), and all 11 detail pages (`/?puak=` / `/?place=` -> `/peta?puak=` / `/peta?place=`).

---

### Task 2: Build Hero Particle Canvas & Landing Page Components

**Files:**
- Create: `apps/web/src/components/HeroParticleWordmark.tsx`
- Create: `apps/web/src/components/TanahBatakLanding.tsx`
- Modify: `apps/web/src/app/page.tsx`

- [ ] **Step 1:** Create `HeroParticleWordmark.tsx`: renders `"TANAH"` / `"BATAK"` onto an offscreen canvas using `Plus Jakarta Sans`, samples opaque pixels into particle points colored in Ulos Red, Charcoal/Ivory, Toba Teal, and Ulos Gold, animates spring-return + pointer repulsion, and falls back gracefully on narrow screens or `prefers-reduced-motion: reduce`.
- [ ] **Step 2:** Create `TanahBatakLanding.tsx` implementing Option A sections adapted 100% to Tanah Batak:
  1. Floating Pill Topbar (status + `Peta 3D` link, centered anchor nav + `Buka Peta 3D` CTA, right utility pill with `ID/EN` & Light/Dark toggles). No top ruler!
  2. Hero Canvas (`#top`): selection badge (`ᯖᯉᯂ᯲ ᯅᯖᯂ᯲`), `<HeroParticleWordmark />`, draggable archival selection subtitle (`dx, dy` spring-back), CTAs (`/peta` & `#galeri`), corner coordinates.
  3. Galeri & Showcase Carousel (`#galeri`): 6 Puak & cultural media cards with active archival selection frame, `<` / `>` buttons, pagination dashes, and links to `/puak/[slug]` & `/peta?puak=[slug]`.
  4. Bento Grid (`#arsip`): Statement card, animated metrics (`6` Puak, `23` Situs, `41+` Marga, `9` Kategori), 9-category pills, live 5-variant Surat Batak card, Gondang/Hasapi music card, and Dalihan Na Tolu wisdom card.
  5. 4-Step Exploration Thread (`#proses`): Interactive archive thread walking through `01 Pilih Puak` -> `02 Peta 3D` -> `03 Surat & Marga` -> `04 Kuis & Galeri`.
  6. Horizontal Pillars (`#jelajah`): 3 expandable cards (Peta 3D Kaldera, Surat Batak & Kekerabatan, Ensiklopedia & Galeri) with browser/archive mockups.
  7. Surat Batak & Kuis Spotlight (`#sorotan`): Split hero with angled preview cards.
  8. Mode Comparison Board (`#perbandingan`): Archival window comparing Mode Direktori SSR vs Mode Peta 3D Interaktif.
  9. Cultural Spotlights & Notes (`#suara`): 3 featured places (Pusuk Buhit/Toba, Desa Lingga Karo, Bagas Godang) + 3 verified editorial highlights.
  10. Interactive Path Lever (`#jalur`): Sliding lever switching between `Jelajah Peta 3D` and `Direktori & Belajar Lengkap`.
  11. Folder-Tab FAQ (`#faq`): 5 expandable `.frame` questions with archival outline & size tag.
  12. Interactive Gorga/Ulos Particle Burst (`#interaksi`) + Dark Rounded Footer (`#footer`) with dot-grid canvas, back-to-top button, navigation columns, and giant `Tanah Batak` wordmark.
- [ ] **Step 3:** Update `apps/web/src/app/page.tsx` to redirect legacy `/?puak=...` or `/?place=...` queries to `/peta?...` and otherwise render `<TanahBatakLanding />`.

---

### Task 3: Add Landing Page Styles & Verify Tests, Lint, Build, and Live Browser Visuals

**Files:**
- Modify: `apps/web/src/app/globals.css`
- Modify: `apps/web/src/__tests__/data.spec.ts`

- [ ] **Step 1:** Add `.tb-landing` scoped styles in `apps/web/src/app/globals.css` using Tanah Batak semantic tokens (Light & Dark), responsive breakpoints, accessible `:focus-visible`, and `prefers-reduced-motion: reduce`.
- [ ] **Step 2:** Add unit/render test in `apps/web/src/__tests__/data.spec.ts` verifying landing page & `/peta` data/navigation contracts.
- [ ] **Step 3:** Run `npm test`, `npm run lint`, and `npm run build` in `apps/web` (or root) and fix any issues.
- [ ] **Step 4:** Start dev/prod server locally and use the `browser` subagent to inspect `/` (desktop + mobile) and `/peta` visually, verifying the `"TANAH BATAK"` hero, no top ruler, Tanah Batak theme/fonts, gallery, interactive lever/FAQ/carousel, and navigation to `/peta`.
