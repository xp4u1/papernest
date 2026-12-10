import ForumCommentSection from "@/components/forum-comment-section";
import ForumPost from "@/components/forum-post";
import ReviewDetails from "@/components/review-details";
import { getPostWithNestedComments, getReviewDetails } from "@/lib/forum";
import { notFound } from "next/navigation";

/**
 * Review page. The slug is the id of the forum post backing the review.
 * Shows the review metadata (spoiler notice, rating), then the normal forum post and its comments.
 */
export default async function ReviewPage({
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
    getReviewDetails(postId),
  ]);
  if (!post || !details) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-5">
      <ReviewDetails review={details} />
      <ForumPost post={post.post} />
      <ForumCommentSection postId={postId} comments={post.comments} />
    </div>
  );
}
