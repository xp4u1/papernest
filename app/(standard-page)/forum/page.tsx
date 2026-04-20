import ForumEntryCard from "@/components/forum-entry-card";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { db } from "@/db";
import { comment, post, user } from "@/db/schema";
import { relativeTimestamp } from "@/lib/utils";
import { desc, eq } from "drizzle-orm";
import { Search } from "lucide-react";
import Link from "next/link";

const DEFAULT_LIMIT = 4;
const LOAD_MORE_STEP = 4;

export default async function ForumPage({
  searchParams,
}: {
  searchParams?: Promise<{ limit?: string | string[] }>;
}) {
  const { limit: limitParam } = (await searchParams) ?? {};
  const requestedLimit = Array.isArray(limitParam) ? limitParam[0] : limitParam;
  const parsedLimit = Number.parseInt(requestedLimit ?? "", 10);
  const limit =
    Number.isFinite(parsedLimit) && parsedLimit > 0
      ? parsedLimit
      : DEFAULT_LIMIT;

  const latestCommentPerPost = db
    .selectDistinctOn([comment.postId], {
      id: comment.id,
      postId: comment.postId,
      userId: comment.userId,
      createdAt: comment.createdAt,
    })
    .from(comment)
    .orderBy(comment.postId, desc(comment.createdAt))
    .as("latest_comment_per_post");

  const recentlyActive = await db
    .select({
      id: post.id,
      createdAt: latestCommentPerPost.createdAt,
      postTitle: post.title,
      username: user.username,
      image: user.image,
    })
    .from(latestCommentPerPost)
    .innerJoin(post, eq(latestCommentPerPost.postId, post.id))
    .innerJoin(user, eq(latestCommentPerPost.userId, user.id))
    .orderBy(desc(latestCommentPerPost.createdAt))
    .limit(limit);

  const newlyCreated = await db.query.post.findMany({
    orderBy: desc(post.createdAt),
    limit,
    columns: {
      id: true,
      title: true,
      createdAt: true,
    },
    with: {
      user: {
        columns: {
          username: true,
          image: true,
        },
      },
    },
  });

  return (
    <div className="flex gap-15">
      <div className="w-64 flex flex-col gap-5">
        <Button color="primary" className="p-5">
          <p className="">Beitrag erstellen</p>
        </Button>

        <InputGroup className="bg-background">
          <InputGroupInput placeholder="Nach Beiträgen suchen" />
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
        </InputGroup>
      </div>

      <div className="flex-1 flex flex-col gap-5">
        <h1 className="font-bold font-heading text-lg">
          Zuletzt aktive Diskussionen
        </h1>

        <div className="flex flex-col gap-3">
          {recentlyActive.map((entry) => (
            <ForumEntryCard
              key={entry.id}
              id={entry.id}
              title={entry.postTitle}
              username={entry.username}
              image={entry.image!}
              ago={relativeTimestamp(entry.createdAt) || ""}
            />
          ))}
        </div>

        <h1 className="font-bold font-heading text-lg mt-5">
          Neu eröffnete Diskussionen
        </h1>

        <div className="flex flex-col gap-3">
          {newlyCreated.map((entry) => (
            <ForumEntryCard
              key={entry.id}
              id={entry.id}
              title={entry.title}
              username={entry.user.username}
              image={entry.user.image!}
              ago={relativeTimestamp(entry.createdAt) || ""}
            />
          ))}
        </div>

        {(recentlyActive.length === limit || newlyCreated.length === limit) && (
          <div className="flex justify-center mt-2">
            <Button asChild variant="outline" className="px-4">
              <Link href={`/forum?limit=${limit + LOAD_MORE_STEP}`}>
                Mehr Beiträge laden
              </Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
