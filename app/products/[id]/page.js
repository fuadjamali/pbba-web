import Link from "next/link";
import { notFound } from "next/navigation";
import { getProduct } from "@/lib/products";
import { getProductPhotos } from "@/lib/productPhotos";
import AddToCartButton from "@/components/AddToCartButton";
import ProductGallery from "@/components/ProductGallery";
import { isModuleEnabled } from "@/lib/plan";
import { buildListMetadata } from "@/lib/pageMetadata";
import SiteShell from "@/components/SiteShell";
import Breadcrumbs from "@/components/Breadcrumbs";

export const revalidate = 3600;

export async function generateMetadata({ params }) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) return {};
  const meta = await buildListMetadata({
    title: product.name,
    description: product.description,
    path: `/products/${product.id}`,
  });
  return product.image ? { ...meta, openGraph: { ...meta.openGraph, images: [product.image] } } : meta;
}

export default async function ProductDetailPage({ params }) {
  const { id } = await params;
  const [product, cartEnabled, photos] = await Promise.all([
    getProduct(id),
    isModuleEnabled("cart"),
    getProductPhotos(id),
  ]);

  if (!product) {
    notFound();
  }

  // Falls back to the single legacy `image` column for products that predate the photo
  // gallery (no product_photos rows yet), so they still render exactly as before.
  const galleryPhotos = photos.length > 0 ? photos : product.image ? [{ image: product.image }] : [];

  return (
    <SiteShell>

      <main className="mx-auto max-w-4xl px-6 py-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Products", href: "/#products" }, { label: product.name }]}
          />
          {product.category && (
            <span className="rounded-full border border-border px-3 py-1 text-xs font-medium text-muted">
              {product.category}
            </span>
          )}
        </div>
        <div className="grid gap-10 sm:grid-cols-2">
          <div>
            <ProductGallery key={product.id} photos={galleryPhotos} productName={product.name} />
          </div>

          <div>
            <h1 className="text-3xl font-bold">{product.name}</h1>
            {product.price && (
              <p className="mt-3 text-2xl font-bold text-primary">{product.price}</p>
            )}
            {product.description && (
              <p className="mt-6 whitespace-pre-line text-muted">{product.description}</p>
            )}

            {product.price_amount != null && cartEnabled ? (
              <AddToCartButton product={product} />
            ) : (
              <Link
                href="/#enquiry"
                className="mt-8 inline-block rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
              >
                Enquire about this
              </Link>
            )}
          </div>
        </div>
      </main>
    </SiteShell>
  );
}
