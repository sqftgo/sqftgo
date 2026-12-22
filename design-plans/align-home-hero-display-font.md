# Align Home Hero Display Font

Written against: dbc9c3c14c9e2dfb501756a408be28c5bc7f9a5c

## Evidence chain

- Surface: `src/features/home/components/HomeHero.tsx` (homepage hero H1)
- Problem: The primary hero headline uses `font-sans` (Mozilla Text / body) while every other home display heading — and the hero’s own trust-stat values — use `font-serif` (Stack Sans Headline / display).
- Design evidence: `src/app/layout.tsx` maps `--font-serif` → Stack Sans Headline; sibling home titles in `HomeTopPicks.tsx`, `HomeDealerProjects.tsx`, `HomeProminentProjects.tsx`, `HomeHighlightedProjects.tsx`, `HomeTrustedDevelopers.tsx`, `HomeNewlyAdded.tsx`, and `HomeSellCta.tsx` all use `font-serif font-black`; hero stats in the same file use `font-serif font-black`.
- Owner: `src/features/home/components/HomeHero.tsx`
- Scope and affected surfaces: Homepage hero H1 only
- Uncertainty: none

## Design decision

Switch the hero H1 from `font-sans` to `font-serif` so the first-viewport brand headline uses the same display face already established for home section titles and the hero stats row.

## Reuse

- Theme font utility: `font-serif`
- Exemplar: `src/features/home/components/HomeTopPicks.tsx` (`h2` with `font-serif font-black`)

## Changes

1. `src/features/home/components/HomeHero.tsx`
   - Change: On the H1 that contains “believe in finding it”, replace `font-sans` with `font-serif` in the className string.
     - Old: `text-4xl sm:text-5xl md:text-6xl font-sans font-black tracking-tight leading-tight text-white max-w-3xl text-center`
     - New: `text-4xl sm:text-5xl md:text-6xl font-serif font-black tracking-tight leading-tight text-white max-w-3xl text-center`
   - Preserve: Size scale, weight, tracking, leading, color, terracotta span on “believe”, supporting paragraph (`font-medium` sans body), and all search-card markup.
   - Verify: Hero H1 renders in Stack Sans Headline, matching “SQFTGO’s Top Picks” and other home section titles.

## Scope

- Inherit: Homepage only (HomeHero is the sole consumer).
- Verify: `/` at mobile and desktop widths.
- Exclude: Body copy, search labels, tab buttons, other routes, font token definitions in `layout.tsx` / `globals.css`.

## Validation

- Product: Homepage hero headline uses the display typeface.
- Interface: Open [http://localhost:3000](http://localhost:3000); confirm H1 matches section title face; confirm supporting subtitle remains body sans.
- System: No new font utilities or parallel headline classes introduced.
- Repository: `pnpm lint` → exits with 0 for touched file (or project lint clean for this change)

## Stop conditions

- Stop if product intentionally keeps the hero tagline on Mozilla Text as a separate brand voice (document that exception before changing).

## Design documentation

- After acceptance and validation: none
