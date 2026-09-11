import { getPhotosPage, getTopTags, getPhotoTimeline } from "@/lib/gallery";
import { getSectionHeadings } from "@/lib/sectionHeadings";
import { buildListMetadata } from "@/lib/pageMetadata";
import GalleryBrowser from "@/components/GalleryBrowser";

export const revalidate = 3600;

const PAGE_SIZE = 24;

export async function generateMetadata() {
  const headings = await getSectionHeadings();
  return buildListMetadata({
    title: "Gallery",
    description: headings.gallery.subheading,
    path: "/gallery",
  });
}

export default async function GalleryPage() {
  const [headings, { photos, hasMore }, tagCounts, timeline] = await Promise.all([
    getSectionHeadings(),
    getPhotosPage({ limit: PAGE_SIZE }),
    getTopTags(),
    getPhotoTimeline(),
  ]);
  const { gallery } = headings;

  return (
    <div>
      <h1 className="text-center text-3xl font-bold">{gallery.heading}</h1>
      <p className="mt-2 text-center text-muted">{gallery.subheading}</p>

      <GalleryBrowser
        initialPhotos={photos}
        initialHasMore={hasMore}
        tagCounts={tagCounts}
        timeline={timeline}
      />
    </div>
  );
}
