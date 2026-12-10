import ForumCommentSection from "@/components/forum-comment-section";
import ForumPost from "@/components/forum-post";
import { getPostWithNestedComments } from "@/lib/forum";
import { notFound, redirect } from "next/navigation";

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

  // Events have their own page that also renders this post.
  if (post.post.event) {
    redirect(`/forum/event/${postId}`);
  }

  return (
    <div className="flex flex-col gap-5">
      <ForumPost post={post.post} />
      <ForumCommentSection postId={postId} comments={post.comments} />
    </div>
  );
}
