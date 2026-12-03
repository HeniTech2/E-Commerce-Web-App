import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { HiArrowLeft, HiArrowRight } from "react-icons/hi";
import { fetchBlogPost, fetchBlogPosts } from "../api";
import { cldImage } from "../lib/cloudinary";
import { YunaFlower } from "../components/YunaLogo";

const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

const BlogPostView = ({ slug }) => {
  const [post, setPost] = useState(null);
  const [others, setOthers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    window.scrollTo({ top: 0 });

    fetchBlogPost(slug)
      .then((d) => {
        if (!alive) return;
        if (d.success) setPost(d.post);
        else setError(d.message || "Post not found");
      })
      .catch(() => alive && setError("Could not load this post. Please try again."))
      .finally(() => alive && setLoading(false));

    fetchBlogPosts()
      .then((d) => {
        if (alive && d.success) setOthers((d.posts || []).filter((p) => p.slug !== slug).slice(0, 3));
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, [slug]);

  // Browser tab title while reading
  useEffect(() => {
    if (!post) return undefined;
    const prev = document.title;
    document.title = `${post.title} — Yuna`;
    return () => {
      document.title = prev;
    };
  }, [post]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-12 md:px-8">
        <div className="mb-6 h-8 w-2/3 animate-pulse rounded-xl bg-blush2/60" />
        <div className="mb-6 aspect-[16/9] animate-pulse rounded-3xl bg-blush2/60" />
        <div className="h-40 animate-pulse rounded-2xl bg-blush2/60" />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="mx-auto max-w-xl px-5 py-20 text-center">
        <YunaFlower size={48} />
        <h1 className="mt-4 font-display text-3xl font-semibold text-ink">Post not found</h1>
        <p className="mt-2 text-stone">{error || "This story is no longer available."}</p>
        <Link to="/blog" className="btn-rose mt-6 !py-2.5 text-sm">
          <HiArrowLeft /> Back to the blog
        </Link>
      </div>
    );
  }

  // Blank line = new paragraph; single line breaks are kept inside a paragraph
  const paragraphs = post.body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

  return (
    <article className="mx-auto max-w-3xl px-5 py-10 md:px-8 md:py-14">
      <Link
        to="/blog"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
      >
        <HiArrowLeft size={14} /> All stories
      </Link>

      <span className="mb-3 block w-fit rounded-full bg-primaryLight px-3 py-1 text-xs font-semibold text-primary">
        {post.category}
      </span>
      <h1 className="font-display text-3xl font-semibold leading-tight text-ink md:text-5xl">{post.title}</h1>
      <p className="mt-3 text-sm text-stone">
        By {post.author} · {fmtDate(post.createdAt)}
      </p>

      {post.image && (
        <div className="mt-8 overflow-hidden rounded-3xl border border-border shadow-card">
          <img
            src={cldImage(post.image, { w: 1400, crop: "limit" })}
            alt={post.title}
            className="w-full object-cover"
          />
        </div>
      )}

      <div className="mt-8 space-y-5 text-base leading-relaxed text-ink2">
        {paragraphs.map((p, i) => (
          <p key={i} className="whitespace-pre-line">
            {p}
          </p>
        ))}
      </div>

      {/* More stories */}
      {others.length > 0 && (
        <section className="mt-14 border-t border-border pt-10">
          <div className="mb-5 flex items-end justify-between">
            <h2 className="font-display text-2xl font-semibold text-ink">More stories</h2>
            <Link to="/blog" className="flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
              View all <HiArrowRight size={14} />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {others.map((p) => (
              <Link
                key={p.id}
                to={`/blog/${p.slug}`}
                className="group overflow-hidden rounded-2xl border border-border bg-white shadow-card transition-shadow hover:shadow-soft"
              >
                <div className="aspect-[3/2] overflow-hidden">
                  {p.image ? (
                    <img
                      src={cldImage(p.image, { w: 500, h: 330, crop: "fill" })}
                      alt={p.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-blush-gradient">
                      <YunaFlower size={36} />
                    </div>
                  )}
                </div>
                <p className="p-4 font-display text-sm font-semibold leading-snug text-ink">{p.title}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
};

// `key` resets the page (scroll, loading state) when you open another post
const BlogPost = () => {
  const { slug } = useParams();
  return <BlogPostView key={slug} slug={slug} />;
};

export default BlogPost;