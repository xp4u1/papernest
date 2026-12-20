import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { createComment } from "@/lib/actions/comments";
import type { NestedComment } from "@/lib/forum";
import Form from "next/form";
import Comment from "./forum-comment";

/**
 * The comment form for a post, followed by its threaded comments.
 * Shared by the forum post page and the event page.
 */
export default function ForumCommentSection({
  postId,
  comments,
}: {
  postId: number;
  comments: NestedComment[];
}) {
  return (
    <div className="flex flex-col gap-5">
      <Form action={createComment} className="flex flex-col gap-5">
        <input name="postId" value={postId} type="hidden" />

        <Textarea
          name="text"
          placeholder="Beteilige dich an der Unterhaltung"
          className="bg-secondary"
        ></Textarea>

        <div className="flex w-full justify-end">
          <Button color="primary">Kommentieren</Button>
        </div>
      </Form>

      <h1 className="font-bold font-heading text-lg mt-10">Antworten</h1>

      {comments.length === 0 && (
        <p className="text-sm text-muted-foreground">Noch keine Kommentare.</p>
      )}
      {comments.map((comment) => (
        <Comment key={comment.id} comment={comment} />
      ))}
    </div>
  );
}
