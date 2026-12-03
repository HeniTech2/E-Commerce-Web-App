import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { HiArrowRight } from "react-icons/hi";
import { fetchBlogPosts } from "../api";
import { cldImage } from "../lib/cloudinary";
import { YunaFlower } from "../components/YunaLogo";

const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

// Cover photo, or the Yuna flower on a blush background when the post has none
const Cover = ({ post, className = "" }) =>
  post.image ? (
    <img
      src={cldImage(post.image, { w: 800, h: 520, crop: "fill" })}
      alt={post.title}
      loading="lazy"
      className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${className}`}
    />
  ) : (
    <div className="flex h-full w-full items-center justify-center bg-blush-gradient">
      <YunaFlower size={56} />
    </div>
  );

const Blog = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cat, setCat] = useState("All");

  useEffect(() => {
    let alive = true;
    fetchBlogPosts()
      .then((d) => {
        if (!alive) return;
        if (d.success) setPosts(d.posts || []);
        else setError(d.message || "Could not load the blog.");
      })
      .catch(() => alive && setError("Could not load the blog. Please try again."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(posts.map((p) => p.category).filter(Boolean)))],
    [posts]
  );

  const visible = cat === "All" ? posts : posts.filter((p) => p.category === cat);
  const [featured, ...rest] = visible;

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-14">
      {/* Header */}
      <div className="mb-8 flex items-center gap-4">
        <YunaFlower size={44} />
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink md:text-4xl">The Yuna Blog</h1>
          <p className="mt-1 text-sm text-stone">Style tips, trends and stories from our team.</p>
        </div>
      </div>

      {/* Category filter */}
      {categories.length > 2 && (
        <div className="mb-8 flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                cat === c
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-white text-ink2 hover:bg-blush"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-3xl bg-blush2/60" />
          ))}
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-2xl border border-border bg-white p-8 text-center shadow-card">
          <p className="text-stone">{error}</p>
        </div>
      )}

      {/* Empty */}
      {!loading && !error && visible.length === 0 && (
        <div className="rounded-3xl border border-border bg-primaryLight p-10 text-center">
          <YunaFlower size={48} />
          <p className="mt-3 font-display text-xl font-semibold text-ink">No posts yet</p>
          <p className="mt-1 text-sm text-stone">Check back soon for fresh stories.</p>
        </div>
      )}

      {/* Featured (latest) post */}
      {!loading && !error && featured && (
        <Link
          to={`/blog/${featured.slug}`}
          className="group mb-10 grid overflow-hidden rounded-3xl border border-border bg-white shadow-card md:grid-cols-2"
        >
          <div className="aspect-[4/3] overflow-hidden md:aspect-auto md:min-h-[320px]">
            <Cover post={featured} />
          </div>
          <div className="flex flex-col justify-center p-6 md:p-10">
            <span className="mb-3 w-fit rounded-full bg-primaryLight px-3 py-1 text-xs font-semibold text-primary">
              {featured.category}
            </span>
            <h2 className="font-display text-2xl font-semibold text-ink md:text-3xl">{featured.title}</h2>
            {featured.excerpt && (
              <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-stone">{featured.excerpt}</p>
            )}
            <p className="mt-4 text-xs text-stone">
              {featured.author} · {fmtDate(featured.createdAt)}
            </p>
            <span className="mt-5 flex items-center gap-1.5 text-sm font-semibold text-primary">
              Read story <HiArrowRight className="transition-transform group-hover:translate-x-1" />
            </span>
          </div>
        </Link>
      )}

      {/* Other posts */}
      {!loading && !error && rest.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((p) => (
            <Link
              key={p.id}
              to={`/blog/${p.slug}`}
              className="group overflow-hidden rounded-3xl border border-border bg-white shadow-card transition-shadow hover:shadow-soft"
            >
              <div className="aspect-[3/2] overflow-hidden">
                <Cover post={p} />
              </div>
              <div className="p-5">
                <span className="mb-2 inline-block rounded-full bg-primaryLight px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                  {p.category}
                </span>
                <h3 className="font-display text-lg font-semibold leading-snug text-ink">{p.title}</h3>
                {p.excerpt && (
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-stone">{p.excerpt}</p>
                )}
                <p className="mt-3 text-xs text-stone">
                  {p.author} · {fmtDate(p.createdAt)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default Blog;