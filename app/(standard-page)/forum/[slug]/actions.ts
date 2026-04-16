"use server";

import { db } from "@/db";
import { comment } from "@/db/schema";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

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

  const newComment: typeof comment.$inferInsert = {
    content: content.toString(),
    postId: Number.parseInt(formData.get("postId")?.toString() || ""),
    userId: session.user.id,
    parentCommentId: formData.has("parentCommentId")
      ? Number.parseInt(formData.get("parentCommentId")?.toString() || "")
      : null,
  };

  await db.insert(comment).values(newComment);
  redirect("/forum/" + formData.get("postId")?.toString());
}
