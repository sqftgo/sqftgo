import { track } from "@vercel/analytics";

type DestinationEventProps = Record<string, string | number | boolean | null | undefined>;

/** Lightweight funnel events for Destinations (Vercel Analytics). */
export function trackDestinationEvent(
  name: string,
  props: DestinationEventProps = {}
): void {
  try {
    const clean: Record<string, string | number | boolean> = {};
    for (const [key, value] of Object.entries(props)) {
      if (value === null || value === undefined) continue;
      clean[key] = value;
    }
    track(name, clean);
  } catch {
    // Analytics must never break product flows.
  }
}
