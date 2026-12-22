# Align Home Hero Search Borders to Sand

Written against: dbc9c3c14c9e2dfb501756a408be28c5bc7f9a5c

## Evidence chain

- Surface: `src/features/home/components/HomeHero.tsx` (hero search card chrome)
- Problem: The floating search form and its internal divider use cool `slate-100` borders while the rest of the homepage chrome uses warm `sand` borders.
- Design evidence: Home sections such as `HomeTopPicks.tsx` (`border-sand`, `border-sand/50`, `border-sand/30`), `HomeDealerProjects.tsx` (`border-sand`), and carousel controls across home use sand; brand neutrals in `src/app/globals.css` are cream/sand, not slate.
- Owner: `src/features/home/components/HomeHero.tsx`
- Scope and affected surfaces: Hero search card outer border and tab/fields divider only
- Uncertainty: none

## Design decision

Replace the hero search card’s slate border utilities with sand equivalents so the search chrome matches the warm border language used by the rest of the homepage.

## Reuse

- Theme color utility: `sand` (and opacity modifiers)
- Exemplar: `src/features/home/components/HomeTopPicks.tsx` tab shell (`border border-sand/50`) and active tab (`border-sand/30`)

## Changes

1. `src/features/home/components/HomeHero.tsx`
   - Change: On the search `<form>` container, replace the outer border class.
     - Old: `border border-slate-100/80`
     - New: `border border-sand/80`
   - Change: On the divider under the BUY/RENT/PLOTS/COMMERCIAL tabs, replace the border class.
     - Old: `border-t border-slate-100`
     - New: `border-t border-sand`
   - Preserve: White card background, shadow, radius, tab row, filter grid, indigo column dividers (`border-indigo/10`), terracotta submit button, and search behavior.
   - Verify: Search card edge and tab divider read as warm sand, consistent with Top Picks chrome below.

## Scope

- Inherit: Homepage hero search card only.
- Verify: `/` hero at mobile (stacked fields) and desktop (4-column row).
- Exclude: Filter-field indigo dividers, section background hexes, Sell CTA colors (separate plan), typography (separate plan).

## Validation

- Product: Hero search chrome uses warm sand borders.
- Interface: Open [http://localhost:3000](http://localhost:3000); inspect search card outline and the line under the purpose tabs against the Top Picks tab shell.
- System: No slate border utilities remain on the hero search card; no new border tokens introduced.
- Repository: `pnpm lint` → exits with 0 for touched file

## Stop conditions

- Stop if the search card is intentionally kept on cool slate to match a third-party reference mock that overrides the homepage sand system (document that exception first).

## Design documentation

- After acceptance and validation: none
