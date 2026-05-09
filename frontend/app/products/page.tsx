"use client";

import { useQuery } from "@tanstack/react-query";
import { useSearchParams, useRouter } from "next/navigation";
import api from "@/lib/api";
import ProductCard from "@/components/product/ProductCard";
import { PaginatedResponse, Product, Category } from "@/types";
import { Suspense, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";

function ProductsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [showFilters, setShowFilters] = useState(false);

  const page = searchParams.get("page") || "1";
  const search = searchParams.get("search") || "";
  const category = searchParams.get("category") || "";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const sort = searchParams.get("sort") || "createdAt";
  const order = searchParams.get("order") || "desc";

  const { data, isLoading } = useQuery<PaginatedResponse<Product>>({
    queryKey: [
      "products",
      page,
      search,
      category,
      minPrice,
      maxPrice,
      sort,
      order,
    ],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set("page", page);
      params.set("limit", "12");
      params.set("sort", sort);
      params.set("order", order);
      if (search) params.set("search", search);
      if (category) params.set("category", category);
      if (minPrice) params.set("minPrice", minPrice);
      if (maxPrice) params.set("maxPrice", maxPrice);
      const res = await api.get(`/products?${params.toString()}`);
      return res.data;
    },
  });

  const { data: catData } = useQuery<{ data: Category[] }>({
    queryKey: ["categories"],
    queryFn: () => api.get("/categories").then((r) => r.data),
  });

  function updateFilter(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.set("page", "1");
    router.push(`/products?${params.toString()}`);
  }

  function clearFilters() {
    router.push("/products");
  }

  const hasFilters = !!(search || category || minPrice || maxPrice);
  const activeCatName = catData?.data?.find((c) => c._id === category)?.name;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {search
              ? `Results for "${search}"`
              : activeCatName
                ? activeCatName
                : "All Products"}
          </h1>
          {data && (
            <p className="text-sm text-gray-500 mt-1">
              {data.meta.total} product{data.meta.total !== 1 ? "s" : ""}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <select
            value={`${sort}-${order}`}
            onChange={(e) => {
              const [s, o] = e.target.value.split("-");
              const params = new URLSearchParams(searchParams.toString());
              params.set("sort", s);
              params.set("order", o);
              params.set("page", "1");
              router.push(`/products?${params.toString()}`);
            }}
            className="border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          >
            <option value="createdAt-desc">Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="ratings.average-desc">Top Rated</option>
          </select>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 border rounded-xl px-3 py-2 text-sm transition ${
              showFilters || hasFilters
                ? "border-indigo-500 bg-indigo-50 text-indigo-600"
                : "border-gray-300 hover:bg-gray-50 text-gray-700"
            }`}
          >
            <SlidersHorizontal size={16} />
            Filters
            {hasFilters && (
              <span className="bg-indigo-600 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                !
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Active filters */}
      {hasFilters && (
        <div className="flex flex-wrap gap-2 mb-5">
          {activeCatName && (
            <span className="flex items-center gap-1 bg-indigo-50 text-indigo-700 text-xs px-3 py-1.5 rounded-full font-medium">
              {activeCatName}
              <button onClick={() => updateFilter("category", "")}>
                <X size={12} />
              </button>
            </span>
          )}
          {search && (
            <span className="flex items-center gap-1 bg-indigo-50 text-indigo-700 text-xs px-3 py-1.5 rounded-full font-medium">
              "{search}"
              <button onClick={() => updateFilter("search", "")}>
                <X size={12} />
              </button>
            </span>
          )}
          {(minPrice || maxPrice) && (
            <span className="flex items-center gap-1 bg-indigo-50 text-indigo-700 text-xs px-3 py-1.5 rounded-full font-medium">
              ${minPrice || "0"} – ${maxPrice || "∞"}
              <button
                onClick={() => {
                  updateFilter("minPrice", "");
                  updateFilter("maxPrice", "");
                }}
              >
                <X size={12} />
              </button>
            </span>
          )}
          <button
            onClick={clearFilters}
            className="text-xs text-red-500 hover:underline px-2"
          >
            Clear all
          </button>
        </div>
      )}

      <div className="flex gap-6">
        {/* Sidebar */}
        {showFilters && (
          <aside className="w-56 shrink-0 space-y-6">
            {/* Categories */}
            <div>
              <h3 className="font-semibold text-gray-900 mb-3 text-sm">
                Category
              </h3>
              <div className="space-y-1">
                <button
                  onClick={() => updateFilter("category", "")}
                  className={`w-full text-left text-sm px-3 py-2 rounded-lg transition ${
                    !category
                      ? "bg-indigo-50 text-indigo-700 font-medium"
                      : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  All Categories
                </button>
                {catData?.data?.map((c) => (
                  <button
                    key={c._id}
                    onClick={() => updateFilter("category", c._id)}
                    className={`w-full text-left text-sm px-3 py-2 rounded-lg transition ${
                      category === c._id
                        ? "bg-indigo-50 text-indigo-700 font-medium"
                        : "text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Price */}
            <div>
              <h3 className="font-semibold text-gray-900 mb-3 text-sm">
                Price Range
              </h3>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  defaultValue={minPrice}
                  onBlur={(e) => updateFilter("minPrice", e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <input
                  type="number"
                  placeholder="Max"
                  defaultValue={maxPrice}
                  onBlur={(e) => updateFilter("maxPrice", e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* In Stock */}
            <div>
              <h3 className="font-semibold text-gray-900 mb-3 text-sm">
                Availability
              </h3>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={searchParams.get("inStock") === "true"}
                  onChange={(e) =>
                    updateFilter("inStock", e.target.checked ? "true" : "")
                  }
                  className="rounded text-indigo-600"
                />
                <span className="text-sm text-gray-600">In Stock Only</span>
              </label>
            </div>
          </aside>
        )}

        {/* Grid */}
        <div className="flex-1">
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-gray-100 rounded-2xl aspect-square animate-pulse"
                />
              ))}
            </div>
          ) : !data?.data?.length ? (
            <div className="text-center py-24 text-gray-400">
              <SlidersHorizontal
                size={48}
                className="mx-auto mb-4 opacity-30"
              />
              <p className="text-lg font-medium text-gray-500">
                No products found
              </p>
              <p className="text-sm mt-1">Try changing your filters</p>
              <button
                onClick={clearFilters}
                className="mt-4 text-indigo-600 text-sm font-medium hover:underline"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {data.data.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>

              {/* Pagination */}
              {data.meta.pages > 1 && (
                <div className="flex justify-center gap-2 mt-10">
                  <button
                    onClick={() =>
                      updateFilter("page", String(Number(page) - 1))
                    }
                    disabled={Number(page) <= 1}
                    className="px-4 py-2 border border-gray-300 rounded-xl text-sm disabled:opacity-40 hover:bg-gray-50"
                  >
                    ← Prev
                  </button>
                  {Array.from({ length: data.meta.pages }, (_, i) => i + 1).map(
                    (p) => (
                      <button
                        key={p}
                        onClick={() => updateFilter("page", String(p))}
                        className={`w-9 h-9 rounded-xl text-sm font-medium transition ${
                          Number(page) === p
                            ? "bg-indigo-600 text-white"
                            : "bg-white border border-gray-300 text-gray-600 hover:border-indigo-400"
                        }`}
                      >
                        {p}
                      </button>
                    ),
                  )}
                  <button
                    onClick={() =>
                      updateFilter("page", String(Number(page) + 1))
                    }
                    disabled={Number(page) >= data.meta.pages}
                    className="px-4 py-2 border border-gray-300 rounded-xl text-sm disabled:opacity-40 hover:bg-gray-50"
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="bg-gray-100 rounded-2xl aspect-square animate-pulse"
              />
            ))}
          </div>
        </div>
      }
    >
      <ProductsContent />
    </Suspense>
  );
}
