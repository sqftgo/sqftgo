"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { MapPin, Search } from "@/lib/icons/lucide";
import { isGoogleMapsConfigured } from "@/lib/maps/config";
import { resolvePlaceSelection } from "@/lib/maps/geocode";
import { loadPlacesLibrary } from "@/lib/maps/loader";
import type { AddressSelection } from "@/lib/maps/types";

type SuggestionItem = {
  placeId: string;
  primaryText: string;
  secondaryText: string;
};

type AddressAutocompleteProps = {
  value: string;
  onChange: (value: string) => void;
  onSelect: (selection: AddressSelection) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  /** Bias suggestions toward a city name when set. */
  cityBias?: string;
};

export function AddressAutocomplete({
  value,
  onChange,
  onSelect,
  placeholder = "Start typing the property address…",
  disabled,
  className = "",
  cityBias,
}: AddressAutocompleteProps) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [highlight, setHighlight] = useState(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(
    null
  );
  const configured = isGoogleMapsConfigured();

  const ensureSessionToken = useCallback(async () => {
    const places = await loadPlacesLibrary();
    if (!sessionTokenRef.current) {
      sessionTokenRef.current = new places.AutocompleteSessionToken();
    }
    return sessionTokenRef.current;
  }, []);

  const fetchSuggestions = useCallback(
    async (input: string) => {
      if (!configured || input.trim().length < 3) {
        setSuggestions([]);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const places = await loadPlacesLibrary();
        const sessionToken = await ensureSessionToken();
        const request: google.maps.places.AutocompleteRequest = {
          input: cityBias ? `${input}, ${cityBias}, India` : `${input}, India`,
          includedRegionCodes: ["in"],
          language: "en-IN",
          sessionToken,
        };
        const { suggestions: raw } =
          await places.AutocompleteSuggestion.fetchAutocompleteSuggestions(request);

        const next: SuggestionItem[] = [];
        for (const item of raw ?? []) {
          const prediction = item.placePrediction;
          if (!prediction?.placeId) continue;
          next.push({
            placeId: prediction.placeId,
            primaryText: prediction.mainText?.text || prediction.text?.text || "Place",
            secondaryText: prediction.secondaryText?.text || "",
          });
        }
        setSuggestions(next);
        setHighlight(0);
        setOpen(next.length > 0);
      } catch (err) {
        setSuggestions([]);
        setError(err instanceof Error ? err.message : "Address search failed");
      } finally {
        setLoading(false);
      }
    },
    [cityBias, configured, ensureSessionToken]
  );

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      void fetchSuggestions(value);
    }, 280);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [value, fetchSuggestions]);

  const pick = async (item: SuggestionItem) => {
    setOpen(false);
    setSuggestions([]);
    setLoading(true);
    setError(null);
    try {
      const selection = await resolvePlaceSelection(item.placeId);
      // End Places session after details fetch (billed as one Autocomplete session).
      sessionTokenRef.current = null;
      onChange(selection.formattedAddress);
      onSelect(selection);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resolve address");
    } finally {
      setLoading(false);
    }
  };

  if (!configured) {
    return (
      <div className={`space-y-2 ${className}`}>
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal/35" />
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            placeholder="Address (Maps key not set — free text only)"
            className="w-full bg-white border border-indigo/10 text-charcoal text-xs font-semibold pl-10 pr-3 py-2.5 rounded-xl focus:outline-none focus:border-terracotta/40"
          />
        </div>
        <p className="text-[10px] font-semibold text-amber-700/80">
          Set <code className="font-mono">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> to enable
          Places autocomplete and the interactive pin map.
        </p>
      </div>
    );
  }

  return (
    <div className={`relative space-y-1 ${className}`}>
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal/35" />
        <input
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          value={value}
          disabled={disabled}
          placeholder={placeholder}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          onBlur={() => {
            // Delay so click on suggestion registers.
            setTimeout(() => setOpen(false), 160);
          }}
          onKeyDown={(e) => {
            if (!open || suggestions.length === 0) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setHighlight((h) => Math.min(h + 1, suggestions.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setHighlight((h) => Math.max(h - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              const item = suggestions[highlight];
              if (item) void pick(item);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          className="w-full bg-white border border-indigo/10 text-charcoal text-xs font-semibold pl-10 pr-3 py-2.5 rounded-xl focus:outline-none focus:border-terracotta/40"
          autoComplete="off"
        />
        {loading && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold uppercase tracking-wider text-charcoal/40">
            …
          </span>
        )}
      </div>

      {open && suggestions.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-40 left-0 right-0 mt-1 max-h-56 overflow-auto rounded-xl border border-indigo/10 bg-white shadow-lg"
        >
          {suggestions.map((item, index) => (
            <li key={item.placeId} role="option" aria-selected={index === highlight}>
              <button
                type="button"
                className={`w-full text-left px-3 py-2.5 flex gap-2.5 items-start transition-colors ${
                  index === highlight ? "bg-sand/50" : "hover:bg-sand/30"
                }`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => void pick(item)}
              >
                <MapPin className="w-3.5 h-3.5 text-terracotta mt-0.5 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-charcoal truncate">
                    {item.primaryText}
                  </span>
                  {item.secondaryText ? (
                    <span className="block text-[10px] font-semibold text-charcoal/50 truncate">
                      {item.secondaryText}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {error ? (
        <p className="text-[10px] font-semibold text-rose-600">{error}</p>
      ) : (
        <p className="text-[10px] font-semibold text-charcoal/40">
          Powered by Google Places — pick a suggestion to drop the map pin.
        </p>
      )}
    </div>
  );
}
