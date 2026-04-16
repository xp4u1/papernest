import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { getPostWithNestedComments, NestedComment } from "@/lib/forum";
import { relativeTimestamp } from "@/lib/utils";
import { Reply } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

export function Comment({ comment }: { comment: NestedComment }) {
  return (
    <Card key={comment.id}>
      <CardHeader>
        <div className="flex-1 flex gap-3 items-center">
          <Link href={"/user/" + comment.username}>
            <Avatar>
              <AvatarFallback>
                {comment.username.at(0)?.toUpperCase()}
              </AvatarFallback>
              <AvatarImage src={comment.image!}></AvatarImage>
            </Avatar>
          </Link>

          <Link className="text-primary" href={"/user/" + comment.username}>
            {comment.username}
          </Link>

          <p className="text-muted-foreground end">
            {relativeTimestamp(comment.createdAt)}
          </p>

          <div className="flex-1" />

          <Button variant="ghost">
            <Reply />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <p>{comment.content}</p>

        {comment.replies.map((reply) => (
          <Comment key={reply.id} comment={reply} />
        ))}
      </CardContent>
    </Card>
  );
}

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
      <h1 className="font-bold font-heading text-lg">{post.post.title}</h1>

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
        <CardContent className="space-y-3">
          <p>{post.post.content}</p>
        </CardContent>
        <CardFooter className="flex justify-end">
          <Button color="primary">Kommentieren</Button>
        </CardFooter>
      </Card>

      <h1 className="font-bold font-heading text-lg mt-10">Antworten</h1>

      {post.comments.map((comment) => (
        <Comment key={comment.id} comment={comment} />
      ))}
    </div>
  );
}
