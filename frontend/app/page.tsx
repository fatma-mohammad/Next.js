import Link from "next/link";
import ProductCard from "@/components/product/ProductCard";
import { Product, Category } from "@/types";
import SellButton from "@/components/layout/SellButton";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

async function getFeatured(): Promise<Product[]> {
  try {
    const res = await fetch(`${API}/products/featured`, {
      next: { revalidate: 300 },
    });
    const data = await res.json();
    return data.data || [];
  } catch {
    return [];
  }
}

async function getCategories(): Promise<Category[]> {
  try {
    const res = await fetch(`${API}/categories`, {
      next: { revalidate: 3600 },
    });
    const data = await res.json();
    return data.data || [];
  } catch {
    return [];
  }
}

async function getBanners(): Promise<any[]> {
  try {
    const res = await fetch(`${API}/banners?position=hero`, {
      next: { revalidate: 300 },
    });
    const data = await res.json();
    return data.data || [];
  } catch {
    return [];
  }
}

const categoryIcons: Record<string, string> = {
  Electronics: "💻",
  Fashion: "👗",
  "Home & Living": "🏠",
  Sports: "⚽",
  Beauty: "💄",
  Books: "📚",
};

export default async function HomePage() {
  const [featured, categories, banners] = await Promise.all([
    getFeatured(),
    getCategories(),
    getBanners(),
  ]);

  const heroBanner = banners[0];

  return (
    <div>
      {/* Hero */}
      {heroBanner ? (
        <section
          className="relative min-h-[420px] flex items-center px-4 overflow-hidden"
          style={{ background: "linear-gradient(135deg, #4f46e5, #7c3aed)" }}
        >
          {heroBanner.image && (
            <div
              className="absolute inset-0 opacity-20 bg-cover bg-center"
              style={{ backgroundImage: `url(${heroBanner.image})` }}
            />
          )}
          <div className="max-w-4xl mx-auto w-full text-center relative z-10 py-20">
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-5 leading-tight">
              {heroBanner.title}
            </h1>
            {heroBanner.subtitle && (
              <p className="text-indigo-200 text-lg mb-8">
                {heroBanner.subtitle}
              </p>
            )}
            <div className="flex flex-wrap justify-center gap-4">
              <Link
                href="/products"
                className="bg-white text-indigo-600 font-semibold px-8 py-3 rounded-xl hover:bg-indigo-50 transition"
              >
                Shop Now
              </Link>
              <SellButton />
            </div>
          </div>
        </section>
      ) : (
        <section className="bg-gradient-to-br from-indigo-600 to-purple-700 text-white py-24 px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-5xl font-bold mb-6 leading-tight">
              Everything you need,
              <br />
              delivered fast.
            </h1>
            <p className="text-indigo-200 text-lg mb-8">
              Discover thousands of products from top sellers around the world.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link
                href="/products"
                className="bg-white text-indigo-600 font-semibold px-8 py-3 rounded-xl hover:bg-indigo-50 transition"
              >
                Shop Now
              </Link>
              <SellButton />
            </div>
          </div>
        </section>
      )}

      {/* Categories */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 py-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">
            Shop by Category
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat._id}
                href={`/products?category=${cat._id}`}
                className="flex flex-col items-center gap-2 p-5 bg-white rounded-2xl border border-gray-100 hover:border-indigo-300 hover:shadow-md transition text-center group"
              >
                <span className="text-3xl group-hover:scale-110 transition-transform">
                  {categoryIcons[cat.name] || "🛍️"}
                </span>
                <span className="text-sm font-medium text-gray-700">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 pb-16">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold text-gray-900">
            Featured Products
          </h2>
          <Link
            href="/products"
            className="text-indigo-600 text-sm font-medium hover:underline"
          >
            View all →
          </Link>
        </div>
        {featured.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {featured.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 text-gray-400">
            <p className="text-lg mb-2">No featured products yet</p>
            <Link
              href="/products"
              className="text-indigo-600 text-sm hover:underline"
            >
              Browse all products
            </Link>
          </div>
        )}
      </section>

      {/* Value props */}
      <section className="bg-white border-t py-12">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { icon: "🚚", label: "Free Shipping", desc: "On orders over $100" },
            { icon: "🔒", label: "Secure Payment", desc: "Stripe & PayPal" },
            { icon: "↩️", label: "Easy Returns", desc: "30-day return policy" },
            { icon: "💬", label: "24/7 Support", desc: "Always here to help" },
          ].map((v) => (
            <div key={v.label}>
              <div className="text-3xl mb-2">{v.icon}</div>
              <p className="font-semibold text-gray-900">{v.label}</p>
              <p className="text-sm text-gray-500">{v.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
