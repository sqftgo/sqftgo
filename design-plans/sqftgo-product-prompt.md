# SqftGo Product Prompt

Copy-ready brief for product / engineering work on SqftGo (sqftgo.com).

---

You are designing / implementing the SqftGo (sqftgo.com) real-estate marketplace product model for Bharat (heritage + luxury focus: Udaipur, Jaipur, Jodhpur, and expanding cities).

Build around FOUR distinct portals with clear identity rules, monetization, and admin control. Preserve existing brand/visual language; do not invent a new design system.

## A. IDENTITY MODEL (CRITICAL)

Roles:

1. Normal User (buyer/renter) — AuthRole: `user`
2. Professional Dealer (broker/builder/agent) — AuthRole: `broker` — ALWAYS requires a SEPARATE dealer profile + dealer dashboard
3. Service Provider (local professional business) — directory category is service-type based
4. Admin — AuthRole: `admin` — separate admin portal

Hybrid rule:

- A Normal User MAY also become a Service Provider (dual capability on one account).
- When a logged-in Normal User opens the Services tab/area, show an entry point: “Open / Create your Service Provider profile” → `/services/register` or `/services/manage`.
- A Professional Dealer MUST always keep a separate dealer profile. Dealer ≠ Service Provider. Do not merge dashboards.

## B. NORMAL USER — ACTIVITIES & LIMITS

Primary intent: Buy / Rent (also browse plots/commercial via hero tabs).

Activities:

1. Auth: signup/login (email + mobile OTP), profile edit, settings
2. Discover: home search, `/listings`, featured/new inventory, **custom public map** (`/map`)
3. Property detail: gallery, amenities, RERA, price, map pin when available
4. Shortlist: favorites, compare
5. Demand actions: inquiries, visits, my inquiries
6. Destinations: city pages with wedding & event places
7. Services: browse, book, manage bookings; optional service-provider profile
8. Owner listing: post-property with **address autocomplete + draggable map pin**
9. Projects: view partner projects

Contact monetization (buyer):

- Free: 3 contact unlocks / inquiries
- Paid subscription: +5 more
- Track usage; show remaining credits

## C. DEALER — ACTIVITIES & LIMITS

Intent: Buy / Sell / Rent / Lease + Projects. Separate profile always.

Activities: onboarding/KYC, firm profile, properties CRUD (with map pin), projects CRUD, inquiries, analytics, subscription + listing packs.

## D. SERVICE PROVIDER — ACTIVITIES & MONETIZATION

Publish local business; portfolio; bookings; verification; **paid Website Promotion** for clickable website link. Normal users may open this profile from Services without becoming dealers.

## E. DESTINATIONS — WEDDING & EVENT PLACES

Destination pages show wedding places + event places. Place owners can request listing; admin approves; each place gets a managed profile page.

## F. ADMIN PORTAL — CURRENT + GAPS

Keep existing users/dealers/services/KYC/properties/projects/taxonomy/listing packs/settings.

Add gaps:

1. Buyer contact-credit management
2. Destinations CMS
3. Wedding/event place management + owner request inbox
4. Unified lead desk
5. Dual-role visibility
6. Monetization dashboard
7. Property map coordinate oversight (fix/clear pins)

## G. MAPS & GEOLOCATION (GOOGLE)

APIs (keys via env; do not hardcode):

- Maps: Google Maps JavaScript API (`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`)
- Address Search: Google Places API (New)
- Address Coordinates: Google Geocoding API
- Optional custom map style: `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID`

How it works:

1. When a user adds a new property, they enter the property address.
2. While typing, suggest matching addresses via Google Places Autocomplete (New).
3. After selecting an address, show an interactive Google Map with a location pin.
4. Users can drag the pin to mark the exact location (manual adjust is required).
5. Persist `latitude`, `longitude`, `formatted_address`, `place_id`, `pin_adjusted` in the database — never re-fetch coords on every page view.
6. After admin approval (`Active`), the property appears automatically on the public customized map (`/map`).
7. Marker click → preview card (image, name, price, basic details) linking to the property page.
8. Visitors explore via zoom, location search, and filters (city / purpose / type / price).

Call hygiene:

- Load Maps JS once (singleton `setOptions` + `importLibrary`).
- Prefer Places place details location; use Geocoding only as fallback / reverse-geocode after pin drag (once per drag-end).
- Do not geocode stored listings on public map render — read DB coordinates only.

Base already scaffolded in repo:

- `src/lib/maps/*` — config, loader, geocode helpers
- `src/features/maps/*` — AddressAutocomplete, MapPinPicker, PropertyLocationFields, PropertyMapExplorer
- Property form Location step wired to Places + draggable pin
- `GET /api/maps/properties` — Active listings with saved coords
- Public `/map` page + nav link
- Migration `20261213120000_property_map_coordinates.sql`

## H. INFORMATION ARCHITECTURE

Primary: Home | Listings | **Map** | Destinations | Dealers | Services

## I. ACCEPTANCE CRITERIA

1. Buyer contact credits (3 free + 5 paid) with clear UI.
2. Normal user can open/create service profile from Services.
3. Dealer always separate.
4. Service website link locked behind paid promo.
5. Destination wedding/event places + owner request path.
6. Admin can operate credits, places, destinations without DB console.
7. Property add flow: Places autocomplete → map pin → drag adjust → save coords.
8. Active listings with coords appear on `/map` with preview cards; filters work without extra Google geocode calls.
