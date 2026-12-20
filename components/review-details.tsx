import { Card, CardContent } from "@/components/ui/card";
import { MAX_RATING } from "@/lib/reviews";
import { Star, TriangleAlert } from "lucide-react";

/** The review fields shown by {@link ReviewDetails}, as loaded by `getReviewDetails`. */
export type ReviewDetailsData = {
  rating: number;
  hasSpoiler: boolean;
};

/**
 * Review metadata shown above the review's forum post: spoiler notice first,
 * then the star rating.
 */
export default function ReviewDetails({
  review,
}: {
  review: ReviewDetailsData;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-3 text-sm">
        <p className="flex items-center gap-3">
          <TriangleAlert
            className={
              review.hasSpoiler
                ? "size-4 text-destructive"
                : "size-4 text-muted-foreground"
            }
            aria-hidden
          />
          {review.hasSpoiler ? "Enthält Spoiler" : "Keine Spoiler"}
        </p>

        <p
          className="flex items-center gap-3"
          aria-label={`Bewertung: ${review.rating} von ${MAX_RATING} Sternen`}
        >
          <span className="flex gap-0.5" aria-hidden>
            {Array.from({ length: MAX_RATING }, (_, index) => (
              <Star
                key={index}
                className={
                  index < review.rating
                    ? "size-4 fill-primary text-primary"
                    : "size-4 text-muted-foreground"
                }
              />
            ))}
          </span>
          {review.rating} von {MAX_RATING}
        </p>
      </CardContent>
    </Card>
  );
}
