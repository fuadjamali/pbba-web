"use server";

import { requireAdmin } from "@/lib/requireAdmin";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createPost, updatePost, deletePost, getPostById } from "@/lib/blog";
import { uploadImage, deleteImage } from "@/lib/blob";

function readForm(formData) {
  return {
    title: formData.get("title")?.toString().trim() || "",
    excerpt: formData.get("excerpt")?.toString().trim() || "",
    body: formData.get("body")?.toString().trim() || "",
    publishedDate: formData.get("publishedDate")?.toString().trim() || undefined,
  };
}

export async function createPostAction(formData) {
  await requireAdmin();
  const data = readForm(formData);
  if (!data.title) return;

  data.image = await uploadImage(formData.get("imageFile"), "blog");

  const slug = await createPost(data);

  // Revalidate immediately rather than waiting for /blog's ISR window.
  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath(`/blog/${slug}`);
  revalidatePath("/admin/blog");
  redirect("/admin/blog");
}

export async function updatePostAction(id, formData) {
  await requireAdmin();
  const data = readForm(formData);
  if (!data.title) return;

  const oldPost = await getPostById(id);
  const uploaded = await uploadImage(formData.get("imageFile"), "blog");
  if (uploaded) {
    await deleteImage(oldPost?.image);
    data.image = uploaded;
  } else {
    data.image = oldPost?.image || null;
  }

  const newSlug = await updatePost(id, data);

  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath(`/blog/${newSlug}`);
  if (oldPost && oldPost.slug !== newSlug) {
    // The title changed enough to change the slug — the old URL is now a 404,
    // so make sure any cached copy of it is dropped too.
    revalidatePath(`/blog/${oldPost.slug}`);
  }
  revalidatePath("/admin/blog");
  redirect("/admin/blog");
}

export async function deletePostAction(formData) {
  await requireAdmin();
  const id = formData.get("id");
  if (!id) return;

  const existing = await getPostById(id);
  await deleteImage(existing?.image);
  const slug = await deletePost(id);

  revalidatePath("/");
  revalidatePath("/blog");
  if (slug) revalidatePath(`/blog/${slug}`);
  revalidatePath("/admin/blog");
  redirect("/admin/blog");
}
