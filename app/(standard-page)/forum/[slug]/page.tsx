import ForumCommentSection from "@/components/forum-comment-section";
import ForumPost from "@/components/forum-post";
import { getPostWithNestedComments } from "@/lib/forum";
import { notFound, redirect } from "next/navigation";

/**
 * Forum post page. The slug is the post id. Event and review posts redirect to
 * their own pages; anything that is not a valid post id gives a 404.
 */
export default async function ForumPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const postId = Number.parseInt(slug);
  if (!postId || Number.isNaN(postId)) {
    notFound();
  }

  const post = await getPostWithNestedComments(postId);
  if (!post) {
    notFound();
  }

  // Events and reviews have their own pages that also render this post.
  if (post.post.event) {
    redirect(`/forum/event/${postId}`);
  }

  if (post.post.review) {
    redirect(`/forum/review/${postId}`);
  }

  return (
    <div className="flex flex-col gap-5">
      <ForumPost post={post.post} />
      <ForumCommentSection postId={postId} comments={post.comments} />
    </div>
  );
}
