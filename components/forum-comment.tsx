"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { createComment } from "@/lib/actions/comments";
import { NestedComment } from "@/lib/forum";
import { relativeTimestamp } from "@/lib/utils";
import { Reply } from "lucide-react";
import Link from "next/link";
import Form from "next/form";
import { useState } from "react";

/**
 * One comment with its reply button, reply form and nested replies. Replies
 * are rendered recursively, so the thread can nest to any depth.
 *
 * @param comment - The comment, with its `replies` already nested.
 */
export default function Comment({ comment }: { comment: NestedComment }) {
  const [showForm, setShowForm] = useState(false);

  return (
    <Card>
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

          <Button
            variant="ghost"
            aria-label="Antworten"
            onClick={() => {
              setShowForm(!showForm);
              document.getElementById(`reply-${comment.id}`)?.scrollIntoView();
            }}
          >
            <Reply />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-1">
          {comment.content.split("\n").map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>

        {showForm && (
          <Form
            action={createComment}
            className="flex flex-col gap-5 border-t pt-5"
          >
            <input name="postId" value={comment.postId} type="hidden" />
            <input name="parentCommentId" value={comment.id} type="hidden" />

            <Textarea
              name="text"
              className="bg-secondary"
              placeholder={"Antwort an " + comment.username}
            />

            <div className="flex w-full justify-end">
              <Button color="primary">Kommentieren</Button>
            </div>
          </Form>
        )}

        {comment.replies.map((reply) => (
          <Comment key={reply.id} comment={reply} />
        ))}
      </CardContent>
    </Card>
  );
}
