"use client";

import React, { useState, useRef, useEffect, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Search, Check } from "@/lib/icons/lucide";
import { motion, AnimatePresence } from "framer-motion";

export interface SelectOption {
  label: string;
  value: string;
}

interface CustomSelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchable?: boolean;
  className?: string;
  align?: "left" | "right";
  buttonClassName?: string;
  inlineChevron?: boolean;
  accent?: "indigo" | "terracotta";
  disabled?: boolean;
}

type MenuCoords = {
  top: number;
  left: number;
  width: number;
  placement: "bottom" | "top";
};

export default function CustomSelect({
  options,
  value,
  onChange,
  placeholder = "Select...",
  searchable = false,
  className = "",
  align = "left",
  buttonClassName = "",
  inlineChevron = false,
  accent = "terracotta",
  disabled = false,
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updatePosition = () => {
    const triggerEl = triggerRef.current;
    if (!triggerEl) return;

    const rect = triggerEl.getBoundingClientRect();
    const menuEl = menuRef.current;
    const menuWidth = Math.max(menuEl?.offsetWidth ?? 0, rect.width, 200);
    const menuHeight = menuEl?.offsetHeight ?? 240;
    const gap = 8;
    const padding = 8;

    const spaceBelow = window.innerHeight - rect.bottom - gap;
    const spaceAbove = rect.top - gap;
    const placement: "bottom" | "top" =
      spaceBelow < menuHeight && spaceAbove > spaceBelow ? "top" : "bottom";

    let top =
      placement === "bottom" ? rect.bottom + gap : rect.top - gap - menuHeight;
    let left = align === "right" ? rect.right - menuWidth : rect.left;

    left = Math.min(Math.max(padding, left), window.innerWidth - menuWidth - padding);
    top = Math.min(Math.max(padding, top), window.innerHeight - menuHeight - padding);

    setCoords({ top, left, width: menuWidth, placement });
  };

  useLayoutEffect(() => {
    if (!isOpen) {
      setCoords(null);
      return;
    }
    updatePosition();
    const onReposition = () => updatePosition();
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reposition when open / option set changes
  }, [isOpen, options.length, align, searchQuery]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setIsOpen(false);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const filteredOptions =
    searchable && searchQuery
      ? options.filter((opt) =>
          opt.label.toLowerCase().includes(searchQuery.toLowerCase())
        )
      : options;

  const menu = (
    <AnimatePresence>
      {isOpen && coords && (
        <motion.div
          ref={menuRef}
          initial={{ opacity: 0, y: coords.placement === "bottom" ? -5 : 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: coords.placement === "bottom" ? -5 : 5 }}
          transition={{ duration: 0.15 }}
          style={{
            position: "fixed",
            top: coords.top,
            left: coords.left,
            width: coords.width,
            zIndex: 9999,
          }}
          className="bg-white border border-sand rounded-xl shadow-xl overflow-hidden flex flex-col"
          role="listbox"
        >
          {searchable && (
            <div className="p-2 border-b border-sand/50 bg-sand/10">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-charcoal/40" />
                <input
                  suppressHydrationWarning
                  type="text"
                  autoFocus
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full pl-8 pr-3 py-1.5 text-xs text-charcoal bg-white border border-sand rounded-lg focus:outline-none transition-colors ${
                    accent === "indigo" ? "focus:border-indigo" : "focus:border-terracotta"
                  }`}
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            </div>
          )}

          <div className="max-h-60 overflow-y-auto dropdown-scrollbar py-1">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => (
                <button
                  suppressHydrationWarning
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={value === opt.value}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-3.5 py-2 text-sm flex items-center justify-between hover:bg-sand/30 transition-colors ${
                    value === opt.value
                      ? accent === "indigo"
                        ? "text-indigo font-bold bg-indigo/5"
                        : "text-terracotta font-bold bg-terracotta/5"
                      : "text-charcoal font-medium"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {value === opt.value && <Check className="w-3.5 h-3.5 flex-shrink-0" />}
                </button>
              ))
            ) : (
              <div className="px-3.5 py-3 text-xs text-charcoal/50 text-center">
                No options found
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div className={`relative ${className}`} ref={triggerRef}>
      <button
        suppressHydrationWarning
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={placeholder}
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          setIsOpen((open) => {
            const next = !open;
            if (next && triggerRef.current) {
              const rect = triggerRef.current.getBoundingClientRect();
              const width = Math.max(rect.width, 200);
              setCoords({
                top: rect.bottom + 8,
                left:
                  align === "right"
                    ? Math.max(8, rect.right - width)
                    : rect.left,
                width,
                placement: "bottom",
              });
            } else {
              setCoords(null);
            }
            return next;
          });
          setSearchQuery("");
        }}
        className={
          inlineChevron
            ? `flex items-center gap-1.5 text-left focus:outline-none focus-visible:ring-2 rounded-lg disabled:cursor-not-allowed disabled:opacity-55 ${
                accent === "indigo" ? "focus-visible:ring-indigo/40" : "focus-visible:ring-terracotta/40"
              } ${buttonClassName}`
            : `w-full flex items-center justify-between text-left focus:outline-none focus-visible:ring-2 rounded-xl disabled:cursor-not-allowed disabled:opacity-55 ${
                accent === "indigo" ? "focus-visible:ring-indigo/40" : "focus-visible:ring-terracotta/40"
              } ${buttonClassName}`
        }
      >
        <span className="truncate">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`text-charcoal/40 transition-transform duration-200 flex-shrink-0 ${
            isOpen ? "rotate-180" : ""
          } ${inlineChevron ? "w-3.5 h-3.5 ml-0.5" : "w-4 h-4 ml-2"}`}
        />
      </button>

      {mounted ? createPortal(menu, document.body) : null}
    </div>
  );
}
