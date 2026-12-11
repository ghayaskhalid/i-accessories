"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

export type SortOption =
  | "featured"
  | "price-asc"
  | "price-desc"
  | "rating-desc"
  | "rating-asc";

interface CatalogFilterContextValue {
  category: string;
  model: string;
  query: string;
  sort: SortOption;
  setCategory: (category: string) => void;
  setModel: (model: string) => void;
  setQuery: (query: string) => void;
  setSort: (sort: SortOption) => void;
  resetFilters: () => void;
}

const CatalogFilterContext = createContext<CatalogFilterContextValue | null>(null);

export function CatalogFilterProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [category, setCategory] = useState("");
  const [model, setModel] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortOption>("featured");

  const resetFilters = useCallback(() => {
    setCategory("");
    setModel("");
    setQuery("");
    setSort("featured");
  }, []);

  const value = useMemo(
    () => ({
      category,
      model,
      query,
      sort,
      setCategory,
      setModel,
      setQuery,
      setSort,
      resetFilters,
    }),
    [category, model, query, sort, resetFilters]
  );

  return (
    <CatalogFilterContext.Provider value={value}>
      {children}
    </CatalogFilterContext.Provider>
  );
}

export function useCatalogFilter(): CatalogFilterContextValue {
  const ctx = useContext(CatalogFilterContext);
  if (!ctx) {
    throw new Error("useCatalogFilter must be used within a CatalogFilterProvider");
  }
  return ctx;
}
