import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";

/**
 * Forum list row: the post title, and who answered or created it and when.
 *
 * @param actionType - `"answered"` if the latest activity was a comment, otherwise `"created"`.
 * @param ago - The already formatted relative time.
 */
export default function ForumEntryCard({
  id,
  title,
  username,
  image,
  ago,
  actionType,
}: {
  id: number;
  title: string;
  username: string;
  image: string;
  ago: string;
  actionType: "answered" | "created";
}) {
  return (
    <Card>
      <CardContent>
        <Link href={"/forum/" + id}>
          <h1 className="font-heading text-lg">{title}</h1>
        </Link>
      </CardContent>
      <CardFooter className="flex">
        <Avatar size="sm" className="mr-3">
          <AvatarFallback>{username.at(0)?.toUpperCase()}</AvatarFallback>
          <AvatarImage src={image} />
        </Avatar>
        <p>
          <Link href={"/user/" + username} className="font-bold text-primary">
            {username}
          </Link>{" "}
          hat {ago} {actionType === "answered" ? "geantwortet" : "gepostet"}
        </p>
      </CardFooter>
    </Card>
  );
}
