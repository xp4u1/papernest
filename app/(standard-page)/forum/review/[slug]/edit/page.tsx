import ReviewForm from "@/components/review-form";
import { db } from "@/db";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { updateReview } from "./actions";

/**
 * Edit page for a review. Only the review's author can open it; everyone else gets a 404.
 * The slug is the id of the forum post backing the review.
 */
export default async function EditReviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const postId = Number.parseInt(slug);
  if (!postId || Number.isNaN(postId)) {
    notFound();
  }

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/login");
  }

  const reviewToEdit = await db.query.review.findFirst({
    where: (fields, { eq }) => eq(fields.postId, postId),
    columns: { userId: true, rating: true, hasSpoiler: true },
    with: {
      post: {
        columns: { title: true, content: true },
      },
    },
  });

  if (!reviewToEdit || reviewToEdit.userId !== session.user.id) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-bold font-heading text-lg">Rezension bearbeiten</h1>

      <ReviewForm
        action={updateReview.bind(null, postId)}
        submitLabel="Änderungen speichern"
        initial={{
          title: reviewToEdit.post.title,
          content: reviewToEdit.post.content,
          rating: reviewToEdit.rating,
          hasSpoiler: reviewToEdit.hasSpoiler,
        }}
      />
    </div>
  );
}
