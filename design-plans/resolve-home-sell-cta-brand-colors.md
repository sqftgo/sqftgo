# Resolve Home Sell CTA Brand Colors

Written against: dbc9c3c14c9e2dfb501756a408be28c5bc7f9a5c

## Evidence chain

- Surface: `src/features/home/components/HomeSellCta.tsx` (homepage “List Property” band)
- Problem: The CTA band gradient ends on Tailwind default `orange-600`, and the decorative peach panel uses raw hex `#ffd6cc`, leaving the brand warm-accent token set.
- Design evidence: `src/app/globals.css` defines `--brand-terracotta`, `--brand-terracotta-hover`, and `--brand-terracotta-soft: #ffd6cc` (mapped as `terracotta`, `terracotta-hover`, `terracotta-soft`); homepage primary search CTA in `HomeHero.tsx` uses `bg-terracotta hover:bg-terracotta-hover`.
- Owner: `src/features/home/components/HomeSellCta.tsx`
- Scope and affected surfaces: Homepage sell CTA section only
- Uncertainty: none

## Design decision

Replace the non-brand orange gradient stop and raw soft-peach hex with the existing terracotta token utilities so the sell band stays inside the warm earth palette used by other homepage CTAs.

## Reuse

- Theme color utilities: `terracotta`, `terracotta-hover`, `terracotta-soft`
- Exemplar: `src/features/home/components/HomeHero.tsx` (`bg-terracotta hover:bg-terracotta-hover` on FIND PROPERTIES)

## Changes

1. `src/features/home/components/HomeSellCta.tsx`
   - Change: On the motion banner container, replace the gradient end stop.
     - Old: `bg-gradient-to-r from-terracotta to-orange-600`
     - New: `bg-gradient-to-r from-terracotta to-terracotta-hover`
   - Change: On the tilted peach background card, replace the raw hex fill.
     - Old: `bg-[#ffd6cc]`
     - New: `bg-terracotta-soft`
   - Preserve: Layout grid, copy, white CTA button styles (`bg-white hover:bg-cream text-terracotta`), tilt/hover motion, image column structure, border and shadow treatments.
   - Verify: Banner gradient stays terracotta→darker terracotta; peach panel matches `--brand-terracotta-soft` without a hardcoded hex.

## Scope

- Inherit: Homepage sell CTA only.
- Verify: `/` scrolled to the bottom CTA on desktop (image column visible) and mobile (image column hidden).
- Exclude: Hero navy/cream hexes, other orange utilities elsewhere in the repo, copy edits.

## Validation

- Product: Sell CTA band reads as brand terracotta, not default orange.
- Interface: Open [http://localhost:3000](http://localhost:3000), scroll to “Have a property to sell or rent?”; confirm gradient and peach panel; hover the List Property button still works.
- System: Classes resolve from `@theme` mappings in `globals.css`; no new color tokens required.
- Repository: `pnpm lint` → exits with 0 for touched file

## Stop conditions

- Stop if marketing intentionally requires a brighter orange endpoint distinct from `terracotta-hover` (then add a documented brand token instead of keeping `orange-600`).

## Design documentation

- After acceptance and validation: none
