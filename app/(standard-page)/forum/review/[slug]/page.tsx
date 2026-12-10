import ForumCommentSection from "@/components/forum-comment-section";
import ForumPost from "@/components/forum-post";
import ReviewDetails from "@/components/review-details";
import SpoilerOverlay from "@/components/spoiler-overlay";
import { Button } from "@/components/ui/button";
import { db } from "@/db";
import { auth } from "@/lib/auth";
import { getPostWithNestedComments, getReviewDetails } from "@/lib/forum";
import { headers } from "next/headers";
import Link from "next/link";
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

  const session = await auth.api.getSession({ headers: await headers() });
  const isAuthor = session?.user.id === post.post.user.id;

  const viewer = session
    ? await db.query.user.findFirst({
        where: (fields, { eq }) => eq(fields.id, session.user.id),
        columns: { hideSpoilers: true },
      })
    : null;
  const hideThisSpoiler = (viewer?.hideSpoilers ?? false) && details.hasSpoiler;

  return (
    <div className="flex flex-col gap-5">
      {isAuthor && (
        <div className="flex justify-end">
          <Button asChild variant="outline" className="px-4">
            <Link href={`/forum/review/${postId}/edit`}>
              Rezension bearbeiten
            </Link>
          </Button>
        </div>
      )}

      <ReviewDetails review={details} />
      <SpoilerOverlay active={hideThisSpoiler}>
        <ForumPost post={post.post} />
      </SpoilerOverlay>
      <ForumCommentSection postId={postId} comments={post.comments} />
    </div>
  );
}
