import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";
import {
  ActivityPayload,
  ForumActivityPayload,
  isForumActivity,
  isPageActivity,
  isStatusActivity,
  PageActivityPayload,
  StatusActivityPayload,
} from "@/lib/activity";

/** Link to a book, showing its title. */
function BookLink({
  payload,
}: {
  payload: PageActivityPayload | StatusActivityPayload;
}) {
  return (
    <Link className="text-primary" href={`/book/${payload.bookId}`}>
      {payload.bookTitle}
    </Link>
  );
}

/** Sentence and user for a reading-progress or reading-status activity, e.g. "Hat Seiten 10 - 20 von …". */
function BookRelatedContent({
  payload,
}: {
  payload: PageActivityPayload | StatusActivityPayload;
}) {
  return (
    <>
      <Link className="text-primary" href={`/user/${payload.userName}`}>
        {payload.userName}
      </Link>

      {isPageActivity(payload) && (
        <p>
          Hat Seiten {payload.startPage} - {payload.endPage} von{" "}
          <BookLink payload={payload} /> gelesen.
        </p>
      )}

      {isStatusActivity(payload) && payload.status === "completed" && (
        <p>
          Hat <BookLink payload={payload} /> beendet.
        </p>
      )}
      {isStatusActivity(payload) && payload.status === "reading" && (
        <p>
          Hat angefangen <BookLink payload={payload} /> zu lesen.
        </p>
      )}
      {isStatusActivity(payload) && payload.status === "want_to_read" && (
        <p>
          Will demnächst <BookLink payload={payload} /> lesen.
        </p>
      )}

      <Link href={`/user/${payload.userName}`}>
        <Avatar>
          <AvatarImage src={payload.userImage || ""} />
          <AvatarFallback>{payload.userName.at(0)}</AvatarFallback>
        </Avatar>
      </Link>
    </>
  );
}

/** Sentence and user for a forum post or comment activity. */
function OtherContent({ payload }: { payload: ForumActivityPayload }) {
  return (
    <>
      <div className="flex gap-3 items-center mb-2">
        <Link href={`/user/${payload.userName}`}>
          <Avatar>
            <AvatarImage src={payload.userImage || ""} />
            <AvatarFallback>{payload.userName.at(0)}</AvatarFallback>
          </Avatar>
        </Link>
        <Link className="text-primary" href={`/user/${payload.userName}`}>
          {payload.userName}
        </Link>
      </div>

      {payload.action === "post" && (
        <p>
          Hat im Forum einen Beitrag veröffentlicht:{" "}
          <Link className="text-primary" href={`/forum/${payload.postId}`}>
            {payload.postTitle}
          </Link>{" "}
        </p>
      )}

      {payload.action === "comment" && (
        <p>
          Hat im Forum unter dem Beitrag{" "}
          <Link className="text-primary" href={`/forum/${payload.postId}`}>
            {payload.postTitle}
          </Link>{" "}
          kommentiert.
        </p>
      )}
    </>
  );
}

/**
 * One entry of the activity feed: a cover (for book activities), the actor's
 * sentence, and the time since it happened.
 *
 * @param payload - The activity, parsed with `parseActivityPayload`.
 * @param ago - The already formatted relative time, e.g. "vor 2 Stunden".
 */
export default function ActivityCard({
  payload,
  ago,
}: {
  payload: ActivityPayload;
  ago: string;
}) {
  return (
    <Card>
      <CardContent>
        <div className="flex gap-6 items-stretch min-w-0">
          {(isPageActivity(payload) || isStatusActivity(payload)) && (
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={payload.bookCover ?? undefined}
                alt="book cover"
                className="max-h-32 w-auto"
              />
            </div>
          )}
          <div className="flex flex-row w-full min-w-0 wrap-break-word">
            <div className="flex-1 min-w-0 flex flex-col gap-2 justify-center">
              {(isPageActivity(payload) || isStatusActivity(payload)) && (
                <BookRelatedContent payload={payload} />
              )}

              {isForumActivity(payload) && <OtherContent payload={payload} />}
            </div>
            <div>
              <p className="text-muted-foreground">{ago}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
