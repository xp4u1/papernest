import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { relativeTimestamp } from "@/lib/utils";
import Link from "next/link";

/** The post fields shown by {@link ForumPost}. */
export type ForumPostData = {
  title: string;
  content: string;
  createdAt: Date;
  book: { id: number; title: string } | null;
  user: { username: string; image: string | null };
};

/**
 * Renders a forum post: title, optional book link, and the author card with the body.
 * Used by the forum post page and by the event page.
 */
export default function ForumPost({ post }: { post: ForumPostData }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 className="font-bold font-heading text-lg">{post.title}</h1>

        {post.book && (
          <p className="text-muted-foreground text-xs">
            Link zum Buch:{" "}
            <Link href={`/book/${post.book.id}`} className="text-primary">
              {post.book.title}
            </Link>
          </p>
        )}
      </div>

      <Card>
        <CardHeader>
          <div className="flex-1 flex gap-3 items-center">
            <Link href={"/user/" + post.user.username}>
              <Avatar>
                <AvatarFallback>
                  {post.user.username.at(0)?.toUpperCase()}
                </AvatarFallback>
                <AvatarImage src={post.user.image!}></AvatarImage>
              </Avatar>
            </Link>

            <Link className="text-primary" href={"/user/" + post.user.username}>
              {post.user.username}
            </Link>

            <div className="flex-1" />

            <p className="text-muted-foreground end">
              {relativeTimestamp(post.createdAt)}
            </p>
          </div>
        </CardHeader>
        <CardContent className="space-y-1">
          {post.content.split("\n").map((line) => (
            <p key={line}>{line}</p>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
