"use server";

import { db } from "@/db";
import { comment } from "@/db/schema";
import { createForumActivity } from "@/lib/activity";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { addXp, XP_REWARDS } from "@/lib/xp";

export async function createComment(formData: FormData) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.session) {
    return;
  }

  const content = formData.get("text");
  if (!content) {
    return;
  }

  const postId = Number.parseInt(formData.get("postId")?.toString() || "");

  const values: typeof comment.$inferInsert = {
    content: content.toString(),
    postId: postId,
    userId: session.user.id,
    parentCommentId: formData.has("parentCommentId")
      ? Number.parseInt(formData.get("parentCommentId")?.toString() || "")
      : null,
  };

  await db.insert(comment).values(values);
  await createForumActivity(session.user.id, postId, "comment");

  await addXp(session.user.id, XP_REWARDS.comment);

  redirect("/forum/" + formData.get("postId")?.toString());
}
