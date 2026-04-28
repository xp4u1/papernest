import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";
import {
  ActivityPayload,
  isPageActivity,
  isStatusActivity,
} from "@/lib/activity";
import { getCoverURL } from "@/lib/utils";

function BookLink({ payload }: { payload: ActivityPayload }) {
  return (
    <Link className="text-primary" href={`/book/${payload.bookId}`}>
      {payload.bookTitle}
    </Link>
  );
}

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
        <div className="flex gap-6 items-stretch">
          {payload.bookCover && (
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={getCoverURL(payload.bookCover, "M")}
                alt="book cover"
                className="max-h-32 w-auto"
              />
            </div>
          )}
          <div className="flex flex-row w-full">
            <div className="flex-1 flex flex-col gap-2 justify-center">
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
              {isStatusActivity(payload) &&
                payload.status === "want_to_read" && (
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
