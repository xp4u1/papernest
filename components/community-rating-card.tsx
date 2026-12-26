import { Card, CardContent } from "@/components/ui/card";
import { MAX_RATING } from "@/lib/reviews";
import { Star } from "lucide-react";

/** Aggregated community ratings of a book, from `getBookReviewStats`. */
export type CommunityRatingData = {
  count: number;
  average: number | null;
};

/**
 * Community rating of a book: the average of all reviews, shown as stars,
 * together with the number of reviews.
 */
export default function CommunityRatingCard({
  rating,
}: {
  rating: CommunityRatingData;
}) {
  if (rating.average === null) {
    return (
      <Card>
        <CardContent>
          <p className="text-muted-foreground">Noch keine Bewertungen</p>
        </CardContent>
      </Card>
    );
  }

  const average = rating.average.toLocaleString("de-DE", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const filledStars = Math.round(rating.average);

  return (
    <Card>
      <CardContent className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <span
            className="inline-flex gap-0.5"
            role="img"
            aria-label={`Durchschnitt: ${average} von ${MAX_RATING} Sternen`}
          >
            {Array.from({ length: MAX_RATING }, (_, index) => (
              <Star
                key={index}
                aria-hidden
                className={
                  index < filledStars
                    ? "size-4 fill-primary text-primary"
                    : "size-4 text-muted-foreground"
                }
              />
            ))}
          </span>
          <span className="font-bold">
            {average} von {MAX_RATING}
          </span>
        </div>
        <p className="text-muted-foreground">
          {rating.count === 1 ? "1 Rezension" : `${rating.count} Rezensionen`}
        </p>
      </CardContent>
    </Card>
  );
}
