import EventDetails from "@/components/event-details";
import ForumCommentSection from "@/components/forum-comment-section";
import ForumPost from "@/components/forum-post";
import { getEventDetails, getPostWithNestedComments } from "@/lib/forum";
import { notFound } from "next/navigation";

/**
 * Event page. The slug is the id of the forum post backing the event.
 * Shows the event metadata, then the normal forum post and its comments.
 */
export default async function EventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const postId = Number.parseInt(slug);
  if (!postId || Number.isNaN(postId)) {
    notFound();
  }

  const [post, details] = await Promise.all([
    getPostWithNestedComments(postId),
    getEventDetails(postId),
  ]);
  if (!post || !details) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-5">
      <EventDetails event={details} />
      <ForumPost post={post.post} />
      <ForumCommentSection postId={postId} comments={post.comments} />
    </div>
  );
}
