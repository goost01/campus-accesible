"use client";

import { useState, useRef, useId } from "react";
import type { MapNodeData } from "@/components/map/MapView";

interface Place {
  id: string;
  name: string;
  node: MapNodeData;
}

interface Props {
  onSelectPlace: (place: Place) => void;
}

export default function SearchBar({ onSelectPlace }: Props) {
  const [query, setQuery]         = useState("");
  const [results, setResults]     = useState<Place[]>([]);
  const [loading, setLoading]     = useState(false);
  const [isOpen, setIsOpen]       = useState(false);
  const inputRef                  = useRef<HTMLInputElement>(null);
  const listboxId                 = useId();
  let debounceTimer               = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function search(value: string) {
    if (value.trim().length < 2) {
      setResults([]);
      setIsOpen(false);
      return;
    }
    setLoading(true);
    try {
      const res  = await fetch(`/api/places?q=${encodeURIComponent(value)}`);
      const data = await res.json();
      setResults(data.places ?? []);
      setIsOpen(true);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value;
    setQuery(value);

    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => search(value), 300);
  }

  function handleSelect(place: Place) {
    setQuery(place.name);
    setIsOpen(false);
    setResults([]);
    onSelectPlace(place);
    inputRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      setIsOpen(false);
    }
  }

  return (
    <div className="relative w-full" role="search">
      <label
        htmlFor="campus-search"
        className="block text-sm font-medium text-[var(--ca-text)] mb-1"
      >
        Buscar edificio o sala
      </label>

      <div className="relative">
        <input
          ref={inputRef}
          id="campus-search"
          type="search"
          value={query}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder="Ej: Edificio A, Biblioteca, Sala 201…"
          autoComplete="off"
          aria-autocomplete="list"
          aria-controls={isOpen ? listboxId : undefined}
          aria-expanded={isOpen}
          className="w-full rounded-lg border-2 border-[var(--ca-border)] bg-white px-4 py-3 text-base
                     text-[var(--ca-text)] placeholder-[var(--ca-text-muted)]
                     focus:border-[var(--ca-focus)] focus:outline-none
                     transition-colors"
        />

        {loading && (
          <span
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ca-text-muted)] text-sm"
            aria-live="polite"
            aria-label="Buscando…"
          >
            ⏳
          </span>
        )}
      </div>

      {/* Lista de sugerencias */}
      {isOpen && results.length > 0 && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Resultados de búsqueda"
          className="absolute z-50 mt-1 w-full rounded-lg border border-[var(--ca-border)]
                     bg-white shadow-lg overflow-hidden max-h-64 overflow-y-auto"
        >
          {results.map((place) => (
            <li
              key={place.id}
              role="option"
              aria-selected={false}
              onClick={() => handleSelect(place)}
              onKeyDown={(e) => e.key === "Enter" && handleSelect(place)}
              tabIndex={0}
              className="px-4 py-3 cursor-pointer hover:bg-blue-50 focus:bg-blue-50
                         focus:outline-none text-sm text-[var(--ca-text)] border-b
                         border-[var(--ca-border)] last:border-0"
            >
              {place.name}
            </li>
          ))}
        </ul>
      )}

      {isOpen && results.length === 0 && !loading && query.length >= 2 && (
        <p
          role="status"
          className="absolute z-50 mt-1 w-full rounded-lg border border-[var(--ca-border)]
                     bg-white shadow-lg px-4 py-3 text-sm text-[var(--ca-text-muted)]"
        >
          No se encontraron resultados para &quot;{query}&quot;
        </p>
      )}
    </div>
  );
}
