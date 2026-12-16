import { notFound } from "next/navigation";
import { getPostBySlug } from "@/lib/blog";
import { buildArticleMetadata } from "@/lib/pageMetadata";
import { isLegacyPlainTextBody, legacyPlainTextToHtml } from "@/lib/blogBodyFormat";
import { sanitizeBlogBody } from "@/lib/sanitizeBlogBody";
import Breadcrumbs from "@/components/Breadcrumbs";

export const revalidate = 3600;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return {};
  return buildArticleMetadata({
    title: post.title,
    description: post.excerpt,
    path: `/blog/${post.slug}`,
    image: post.image,
    publishedDate: post.published_date,
  });
}

export default async function BlogPostPage({ params }) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  // Posts saved before the rich text editor have a plain-text body; newer ones carry HTML, cleaned
  // again here because it is rendered unescaped.
  const bodyHtml = isLegacyPlainTextBody(post.body)
    ? legacyPlainTextToHtml(post.body)
    : sanitizeBlogBody(post.body) || "";

  return (
    <article>
      <Breadcrumbs
        items={[{ label: "Home", href: "/" }, { label: "Blog", href: "/blog" }, { label: post.title }]}
      />

      <p className="mt-6 text-xs text-muted">
        {new Date(post.published_date).toLocaleDateString(undefined, {
          year: "numeric",
          month: "long",
          day: "numeric",
        })}
      </p>
      <h1 className="mt-1 text-3xl font-bold">{post.title}</h1>

      {post.image && (
        <div className="relative mt-6 aspect-video overflow-hidden rounded-xl bg-gray-100 dark:bg-gray-800">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={post.image} alt={post.title} className="h-full w-full object-cover" />
        </div>
      )}

      <div className="blog-rich-content mt-8" dangerouslySetInnerHTML={{ __html: bodyHtml }} />
    </article>
  );
}
