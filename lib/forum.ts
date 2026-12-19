import { and, asc, avg, count, desc, gte, SQL, sql, eq } from "drizzle-orm";

import { db } from "@/db";
import { comment, event, post, review, user } from "@/db/schema";

/** A comment with its replies nested under it, as shown on a forum post. */
export type NestedComment = {
  id: number;
  postId: number;
  parentCommentId: number | null;
  content: string;
  userId: string;
  username: string;
  image: string | null;
  createdAt: Date;
  updatedAt: Date;
  depth: number;
  replies: NestedComment[];
};

/** A comment row without its replies, as used while building the tree. */
type FlatCommentRow = Omit<NestedComment, "replies">;

/** A comment row as the raw SQL returns it: timestamps are strings, not `Date`s. */
type RawFlatCommentRow = Omit<FlatCommentRow, "createdAt" | "updatedAt"> & {
  createdAt: string;
  updatedAt: string;
};

/**
 * Loads a forum post with its author, book, and event/review links, plus all
 * of its comments as a tree.
 *
 * The comments come from one recursive SQL query, sorted so that every parent
 * precedes its replies. The tree is then built in memory.
 *
 * @param postId - The id of the forum post.
 * @returns The post and its top-level comments (replies nested inside), or `null` if the post does not exist.
 */
export async function getPostWithNestedComments(postId: number) {
  const forumPost = await db.query.post.findFirst({
    where: (fields, { eq }) => eq(fields.id, postId),
    with: {
      user: {
        columns: {
          id: true,
          username: true,
          image: true,
        },
      },
      book: {
        columns: {
          id: true,
          title: true,
        },
      },
      event: {
        columns: {
          id: true,
        },
      },
      review: {
        columns: {
          id: true,
        },
      },
    },
  });

  if (!forumPost) {
    return null;
  }

  const result = await db.execute(sql<RawFlatCommentRow>`
    WITH RECURSIVE comment_tree AS (
      SELECT
        c.id,
        c.post_id AS "postId",
        c.parent_comment_id AS "parentCommentId",
        c.content,
        c.user_id AS "userId",
        c.created_at AS "createdAt",
        c.updated_at AS "updatedAt",
        0::int AS depth,
        ARRAY[c.id]::int[] AS path
      FROM comment c
      WHERE c.post_id = ${postId}
        AND c.parent_comment_id IS NULL

      UNION ALL

      SELECT
        child.id,
        child.post_id AS "postId",
        child.parent_comment_id AS "parentCommentId",
        child.content,
        child.user_id AS "userId",
        child.created_at AS "createdAt",
        child.updated_at AS "updatedAt",
        tree.depth + 1 AS depth,
        tree.path || child.id AS path
      FROM comment child
      INNER JOIN comment_tree tree ON child.parent_comment_id = tree.id
      WHERE child.post_id = ${postId}
    )
    SELECT
      tree.id,
      tree."postId",
      tree."parentCommentId",
      tree.content,
      tree."userId",
      u.username,
      u.image,
      tree."createdAt",
      tree."updatedAt",
      tree.depth
    FROM comment_tree tree
    INNER JOIN "user" u ON u.id = tree."userId"
    ORDER BY tree.path;
  `);

  const toUtcDate = (value: string) => {
    const isoLikeValue = value.includes("T") ? value : value.replace(" ", "T");
    return new Date(`${isoLikeValue}Z`);
  };

  const flatComments = (result.rows as RawFlatCommentRow[]).map((row) => ({
    ...row,
    createdAt: toUtcDate(row.createdAt),
    updatedAt: toUtcDate(row.updatedAt),
  }));
  const commentById = new Map<number, NestedComment>();
  const rootComments: NestedComment[] = [];

  for (const row of flatComments) {
    commentById.set(row.id, {
      ...row,
      replies: [],
    });
  }

  for (const row of flatComments) {
    const node = commentById.get(row.id);

    if (!node) {
      continue;
    }

    if (!row.parentCommentId) {
      rootComments.push(node);
      continue;
    }

    const parent = commentById.get(row.parentCommentId);

    if (parent) {
      parent.replies.push(node);
    }
  }

  return {
    post: forumPost,
    comments: rootComments,
  };
}

/**
 * Lists posts ordered by their most recent comment, newest first. Each post
 * appears once, with the time and author of its latest comment.
 *
 * @param filter - Optional SQL condition on the joined post.
 * @param limit - Maximum number of posts to return.
 * @returns Each post's id, title, latest comment time and latest commenter.
 */
export async function getRecentlyActivePosts(
  filter: SQL | undefined,
  limit: number,
) {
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

  return await db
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
    .where(filter)
    .orderBy(desc(latestCommentPerPost.createdAt))
    .limit(limit);
}

/**
 * Lists the newest posts, newest first.
 *
 * @param filter - Optional SQL condition, such as a title/content match.
 * @param limit - Maximum number of posts to return.
 * @returns Each post's id, title, creation time and author.
 */
export async function getNewlyCreatedPosts(
  filter: SQL | undefined,
  limit: number,
) {
  return await db.query.post.findMany({
    orderBy: desc(post.createdAt),
    limit,
    where: filter,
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
}

/**
 * Lists events that have not started yet, soonest first.
 *
 * Past events are left out, so the list only shows what is still ahead.
 *
 * @param limit - Maximum number of events to return.
 * @returns Each event's post id, title and start.
 */
export async function getUpcomingEvents(limit: number) {
  return await db
    .select({
      postId: post.id,
      title: post.title,
      startsAt: event.startsAt,
    })
    .from(event)
    .innerJoin(post, eq(event.postId, post.id))
    .where(gte(event.startsAt, new Date()))
    .orderBy(asc(event.startsAt))
    .limit(limit);
}

/**
 * Loads the review-specific metadata for a post: star rating and spoiler flag.
 *
 * @param postId - The id of the forum post that backs the review.
 * @returns The review row, or `null` if the post is not a review.
 */
export async function getReviewDetails(postId: number) {
  return await db.query.review.findFirst({
    where: (fields, { eq }) => eq(fields.postId, postId),
    columns: {
      id: true,
      rating: true,
      hasSpoiler: true,
    },
  });
}

/**
 * Aggregates the community ratings of a book over all of its reviews.
 *
 * @param bookId - The id of the reviewed book.
 * @returns The number of reviews and their average rating (`null` when there are none).
 */
export async function getBookReviewStats(bookId: number) {
  const [row] = await db
    .select({
      count: count(),
      average: avg(review.rating),
    })
    .from(review)
    .where(eq(review.bookId, bookId));

  const reviewCount = Number(row?.count ?? 0);
  const average = row?.average == null ? null : Number(row.average);
  return { count: reviewCount, average: reviewCount > 0 ? average : null };
}

/**
 * Finds the review a user has already written about a book, if any.
 *
 * @param userId - The reviewer's user id.
 * @param bookId - The reviewed book's id.
 * @returns The id of the review's forum post, or `null` if the user has not reviewed the book.
 */
export async function getUserReviewPostId(userId: string, bookId: number) {
  const [row] = await db
    .select({ postId: review.postId })
    .from(review)
    .where(and(eq(review.userId, userId), eq(review.bookId, bookId)))
    .limit(1);
  return row?.postId ?? null;
}

/**
 * Loads the event-specific metadata for a post: location, start and authors.
 *
 * @param postId - The id of the forum post that backs the event.
 * @returns The event with its authors, or `null` if the post is not an event.
 */
export async function getEventDetails(postId: number) {
  return await db.query.event.findFirst({
    where: (fields, { eq }) => eq(fields.postId, postId),
    columns: {
      id: true,
      location: true,
      startsAt: true,
    },
    with: {
      authors: {
        with: {
          author: {
            columns: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });
}
