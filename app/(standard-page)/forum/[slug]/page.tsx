import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { getPostWithNestedComments } from "@/lib/forum";
import { relativeTimestamp } from "@/lib/utils";
import Link from "next/link";
import { notFound } from "next/navigation";
import Comment from "./comment";
import Form from "next/form";
import { createComment } from "./actions";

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

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 className="font-bold font-heading text-lg">{post.post.title}</h1>

        {post.post.book && (
          <p className="text-muted-foreground text-xs">
            Link zum Buch:{" "}
            <Link href={`/book/${post.post.book.id}`} className="text-primary">
              {post.post.book.title}
            </Link>
          </p>
        )}
      </div>

      <Card>
        <CardHeader>
          <div className="flex-1 flex gap-3 items-center">
            <Link href={"/user/" + post.post.user.username}>
              <Avatar>
                <AvatarFallback>
                  {post.post.user.username.at(0)?.toUpperCase()}
                </AvatarFallback>
                <AvatarImage src={post.post.user.image!}></AvatarImage>
              </Avatar>
            </Link>

            <Link
              className="text-primary"
              href={"/user/" + post.post.user.username}
            >
              {post.post.user.username}
            </Link>

            <div className="flex-1" />

            <p className="text-muted-foreground end">
              {relativeTimestamp(post.post.createdAt)}
            </p>
          </div>
        </CardHeader>
        <CardContent className="space-y-1">
          {post.post.content.split("\n").map((line) => (
            <p key={line}>{line}</p>
          ))}
        </CardContent>
      </Card>

      <Form action={createComment} className="flex flex-col gap-5">
        <input name="postId" value={post.post.id} type="hidden" />

        <Textarea
          name="text"
          placeholder="Beteilige dich an der Unterhaltung"
          className="bg-secondary"
        ></Textarea>

        <div className="flex w-full justify-end">
          <Button color="primary">Kommentieren</Button>
        </div>
      </Form>

      <h1 className="font-bold font-heading text-lg mt-10">Antworten</h1>

      {post.comments.map((comment) => (
        <Comment key={comment.id} comment={comment} />
      ))}
    </div>
  );
}
