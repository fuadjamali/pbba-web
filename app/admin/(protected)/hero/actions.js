"use server";

import { requireAdmin } from "@/lib/requireAdmin";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  getHeroSlide,
  createHeroSlide,
  updateHeroSlide,
  updateHeroSlideExtras,
  deleteHeroSlide,
  setHeroSlideOrder,
  toggleHeroSlideActive,
  updateHeroSettings,
} from "@/lib/heroSlides";
import { uploadImage, uploadVideo, deleteImage } from "@/lib/blob";

function refresh() {
  revalidatePath("/");
  revalidatePath("/admin/hero");
}

// Resolves this submission's media fields against `existing` (null on create). Handles the
// image<->video switch cleanly: whichever kind the slide *used* to be, if the new save picked
// the other kind, that old file gets deleted rather than left orphaned in Blob storage with
// nothing left pointing at it.
async function resolveMedia(formData, existing) {
  const mediaType = formData.get("mediaType")?.toString() === "video" ? "video" : "image";

  if (mediaType === "video") {
    const removeVideo = formData.get("removeBackgroundVideo") === "on";
    const uploadedVideo = await uploadVideo(formData.get("backgroundVideoFile"), "hero");

    let backgroundVideo;
    if (uploadedVideo) {
      await deleteImage(existing?.background_video);
      backgroundVideo = uploadedVideo;
    } else if (removeVideo) {
      await deleteImage(existing?.background_video);
      backgroundVideo = null;
    } else {
      backgroundVideo = existing?.background_video || null;
    }

    if (existing && existing.media_type !== "video") {
      await deleteImage(existing.background_image);
      await deleteImage(existing.background_image_mobile);
    }

    return { mediaType, backgroundImage: null, backgroundImageMobile: null, backgroundVideo };
  }

  const removeImage = formData.get("removeBackgroundImage") === "on";
  const uploaded = await uploadImage(formData.get("backgroundImageFile"), "hero");

  let backgroundImage;
  if (uploaded) {
    await deleteImage(existing?.background_image);
    backgroundImage = uploaded;
  } else if (removeImage) {
    await deleteImage(existing?.background_image);
    backgroundImage = null;
  } else {
    backgroundImage = existing?.background_image || null;
  }

  const removeMobileImage = formData.get("removeBackgroundImageMobile") === "on";
  const uploadedMobile = await uploadImage(formData.get("backgroundImageMobileFile"), "hero");

  let backgroundImageMobile;
  if (uploadedMobile) {
    await deleteImage(existing?.background_image_mobile);
    backgroundImageMobile = uploadedMobile;
  } else if (removeMobileImage) {
    await deleteImage(existing?.background_image_mobile);
    backgroundImageMobile = null;
  } else {
    backgroundImageMobile = existing?.background_image_mobile || null;
  }

  if (existing && existing.media_type === "video") {
    await deleteImage(existing.background_video);
  }

  return { mediaType, backgroundImage, backgroundImageMobile, backgroundVideo: null };
}

// The split banner's second photo, badge and captions. A video slide keeps no second photo.
async function saveExtras(id, formData, existing, mediaType) {
  const uploaded = mediaType === "video" ? null : await uploadImage(formData.get("secondaryImageFile"), "hero");
  let secondaryImage = existing?.secondary_image || null;
  if (uploaded || mediaType === "video" || formData.get("removeSecondaryImage") === "on") {
    await deleteImage(existing?.secondary_image);
    secondaryImage = uploaded;
  }
  await updateHeroSlideExtras(id, {
    secondaryImage,
    badgeText: formData.get("badgeText")?.toString().trim(),
    imageCaption: formData.get("imageCaption")?.toString().trim(),
    secondaryCaption: formData.get("secondaryCaption")?.toString().trim(),
  });
}

function readCommon(formData) {
  return {
    heading: formData.get("heading")?.toString().trim(),
    subheading: formData.get("subheading")?.toString().trim(),
    primaryCtaLabel: formData.get("primaryCtaLabel")?.toString().trim(),
    primaryCtaHref: formData.get("primaryCtaHref")?.toString().trim(),
    secondaryCtaLabel: formData.get("secondaryCtaLabel")?.toString().trim(),
    secondaryCtaHref: formData.get("secondaryCtaHref")?.toString().trim(),
    overlayStrength: formData.get("overlayStrength")?.toString(),
    textStyle: formData.get("textStyle")?.toString(),
    focalPosition: formData.get("focalPosition"),
    active: formData.get("active") === "on",
  };
}

export async function createHeroSlideAction(formData) {
  await requireAdmin();
  const heading = formData.get("heading")?.toString().trim();
  if (!heading) return;

  const media = await resolveMedia(formData, null);
  const created = await createHeroSlide({ ...readCommon(formData), ...media });
  await saveExtras(created.id, formData, null, media.mediaType);

  refresh();
  redirect("/admin/hero");
}

export async function updateHeroSlideAction(id, formData) {
  await requireAdmin();
  const heading = formData.get("heading")?.toString().trim();
  if (!heading) return;

  const existing = await getHeroSlide(id);
  const media = await resolveMedia(formData, existing);
  await updateHeroSlide(id, { ...readCommon(formData), ...media });
  await saveExtras(id, formData, existing, media.mediaType);

  refresh();
  redirect("/admin/hero");
}

export async function deleteHeroSlideAction(formData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const slide = await getHeroSlide(id);
  if (slide) {
    await deleteImage(slide.background_image);
    await deleteImage(slide.background_image_mobile);
    await deleteImage(slide.background_video);
    await deleteImage(slide.secondary_image);
  }
  await deleteHeroSlide(id);
  refresh();
}

// Called directly from NavReorderableList (a client component) — same reuse as Site Navigation's
// reorder action. That component's signature is (parentId, orderedIds); hero slides have no
// nesting, so parentId is always ignored here.
export async function reorderHeroSlidesAction(_parentId, orderedIds) {
  await requireAdmin();
  await setHeroSlideOrder(orderedIds);
  refresh();
}

export async function toggleHeroSlideActiveAction(formData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const active = formData.get("active") === "true";
  await toggleHeroSlideActive(id, active);
  refresh();
}

export async function updateHeroSettingsAction(prevState, formData) {
  await requireAdmin();
  await updateHeroSettings({ heightPx: formData.get("heightPx")?.toString().trim() });
  revalidatePath("/");
  revalidatePath("/admin/hero");
  return { success: "Hero height saved." };
}
