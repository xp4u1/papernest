"use server";

import { db } from "@/db";
import { post } from "@/db/schema";
import { createForumActivity } from "@/lib/activity";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { addXp, XP_REWARDS } from "@/lib/xp";

export async function createPost(formData: FormData) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.session) {
    return;
  }

  const title = formData.get("title")?.toString().trim();
  const content = formData.get("content")?.toString().trim();
  const bookIdValue = formData.get("book")?.toString().trim();
  const parsedBookId = Number.parseInt(bookIdValue ?? "", 10);

  if (!title || !content) {
    return;
  }

  const values = {
    title,
    content,
    userId: session.user.id,
    ...(Number.isFinite(parsedBookId) ? { bookId: parsedBookId } : {}),
  };

  const [createdPost] = await db
    .insert(post)
    .values(values)
    .returning({ id: post.id });

  if (!createdPost) {
    return;
  }

  await createForumActivity(session.user.id, createdPost.id, "post");

  await addXp(session.user.id, XP_REWARDS.forumPost);

  redirect(`/forum/${createdPost.id}`);
}
