import { getPhotos } from "@/lib/gallery";
import { getSectionHeadings } from "@/lib/sectionHeadings";
import GalleryGrid from "@/components/GalleryGrid";

export const revalidate = 3600;

export async function generateMetadata() {
  const headings = await getSectionHeadings();
  return { title: "Gallery", description: headings.gallery.subheading };
}

export default async function GalleryPage() {
  const [headings, photos] = await Promise.all([getSectionHeadings(), getPhotos()]);
  const { gallery } = headings;

  return (
    <div>
      <h1 className="text-center text-3xl font-bold">{gallery.heading}</h1>
      <p className="mt-2 text-center text-muted">{gallery.subheading}</p>

      {photos.length === 0 ? (
        <p className="mt-10 text-center text-muted">No photos yet.</p>
      ) : (
        <GalleryGrid photos={photos} />
      )}
    </div>
  );
}
