"use server";

import { db } from "@/db";
import { post } from "@/db/schema";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export async function createPost(formData: FormData) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.session) {
    return;
  }

  const title = formData.get("title")?.toString().trim();
  const content = formData.get("content")?.toString().trim();

  if (!title || !content) {
    return;
  }

  const [createdPost] = await db
    .insert(post)
    .values({
      title,
      content,
      userId: session.user.id,
    })
    .returning({ id: post.id });

  if (!createdPost) {
    return;
  }

  redirect(`/forum/${createdPost.id}`);
}
