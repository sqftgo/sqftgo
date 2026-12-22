/**
 * Shared homepage carousel card width.
 * `flex flex-col` + parent `items-stretch` lets every card in a rail match height.
 */
export const HOME_CARD_RAIL =
  "w-[300px] sm:w-[340px] flex-shrink-0 snap-start flex flex-col self-stretch" as const;

export const PARTNER_CARD_RAIL =
  "w-[340px] sm:w-[400px] flex-shrink-0 snap-start flex flex-col self-stretch" as const;
