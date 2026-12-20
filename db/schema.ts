import { relations } from "drizzle-orm";
import {
  pgTable,
  pgEnum,
  bigint,
  text,
  timestamp,
  boolean,
  doublePrecision,
  integer,
  jsonb,
  index,
  primaryKey,
  foreignKey,
  unique,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/** Scratch table from the initial setup; not used by the app. */
export const test = pgTable("test", {
  id: text().primaryKey(),
  content: text().notNull(),
});

// Auth data

/** Allowed values for who may see a user's library and reading progress. */
const profileVisibility = ["public", "friends"] as const;

/** A user's profile visibility: `"public"` for everyone, `"friends"` for accepted friends only. */
export type ProfileVisibility = (typeof profileVisibility)[number];

/** Postgres enum `profile_visibility` backing the `user.profileVisibility` column. */
export const profileVisibilityEnum = pgEnum(
  "profile_visibility",
  profileVisibility,
);

/** A registered user, created by better-auth on first login. `username` comes from Discord. */
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  username: text("username").notNull().unique(),
  profileVisibility: profileVisibilityEnum("profile_visibility")
    .notNull()
    .default("public"),
  communityMod: boolean("community_mod").notNull().default(false),
  hideSpoilers: boolean("hide_spoilers").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

/** A login session of a user, managed by better-auth. */
export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_userId_idx").on(table.userId)],
);

/** A login provider linked to a user (e.g. Discord), with its tokens, managed by better-auth. */
export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("account_userId_idx").on(table.userId)],
);

/** A one-time token for verification flows, managed by better-auth. */
export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

/** Relations of a user: sessions, accounts, shelf entries, activity and friendship rows. */
export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  bookshelfEntries: many(bookshelfEntry),
  activityEvents: many(activityEvent),
  sentFriendRequests: many(friendship, {
    relationName: "friendship_requester",
  }),
  receivedFriendRequests: many(friendship, {
    relationName: "friendship_addressee",
  }),
}));

/** Relations of a login session: its user. */
export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

/** Relations of a linked login account: its user. */
export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

// Library data

/** A book in the shared library. Metadata is editable by community moderators and tracked in `edit_log`. */
export const book = pgTable(
  "book",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    isbn10: text("isbn_10").unique(),
    isbn13: text("isbn_13").unique(),

    /** OpenLibrary identifiers, only set for books imported from OpenLibrary. */
    openlibraryWorkKey: text("openlibrary_work_key"),
    openlibraryEditionKey: text("openlibrary_edition_key").unique(),

    title: text("title").notNull(),
    description: text("description"),
    /** Series name as free text. Books with the same name belong to the same series. */
    series: text("series"),
    /** Position of the book in its series, e.g. 3 or 1.5 for novellas between volumes. */
    seriesPosition: doublePrecision("series_position"),
    subjects: text("subjects").array(),
    subjectPeople: text("subject_people").array(),
    subjectPlaces: text("subject_places").array(),
    subjectTimes: text("subject_times").array(),
    publishedDate: text("published_date"),
    pages: integer("pages"),
    physicalFormat: text("physical_format"),
    language: text("language"),
    publishers: text("publishers")
      .array()
      .default(sql`ARRAY[]::text[]`),

    /** External cover image links (https only, no own storage), one per size. */
    coverSmallUrl: text("cover_small_url"),
    coverMediumUrl: text("cover_medium_url"),
    coverLargeUrl: text("cover_large_url"),

    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("book_openlibrary_work_key_idx").on(table.openlibraryWorkKey),
    index("book_isbn10_idx").on(table.isbn10),
    index("book_isbn13_idx").on(table.isbn13),
    index("book_title_idx").on(table.title),
    index("book_series_idx").on(table.series),
  ],
);

/** A book author. Authors may be shared by several books and events. */
export const author = pgTable(
  "author",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    name: text("name").notNull(),
    aliases: text("aliases")
      .array()
      .default(sql`ARRAY[]::text[]`),
    bio: text("bio"),
    birthDate: text("birth_date"),
    deathDate: text("death_date"),

    /** OpenLibrary author key, only set for authors imported from OpenLibrary. */
    openlibraryKey: text("openlibrary_key").unique(),

    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("author_name_idx").on(table.name)],
);

/** Join table: the authors of a book. */
export const bookAuthor = pgTable(
  "book_author",
  {
    bookId: integer("book_id")
      .notNull()
      .references(() => book.id, { onDelete: "cascade" }),
    authorId: integer("author_id")
      .notNull()
      .references(() => author.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.bookId, table.authorId] }),
    index("book_author_book_id_idx").on(table.bookId),
    index("book_author_author_id_idx").on(table.authorId),
  ],
);

/** Relations of a book: its authors, forum posts and shelf entries. */
export const bookRelations = relations(book, ({ many }) => ({
  authors: many(bookAuthor),
  posts: many(post),
  bookshelfEntries: many(bookshelfEntry),
}));

/** Relations of an author: their books and events. */
export const authorRelations = relations(author, ({ many }) => ({
  books: many(bookAuthor),
  events: many(eventAuthor),
}));

/** Relations of a book–author join row: the book and the author. */
export const bookAuthorRelations = relations(bookAuthor, ({ one }) => ({
  book: one(book, {
    fields: [bookAuthor.bookId],
    references: [book.id],
  }),
  author: one(author, {
    fields: [bookAuthor.authorId],
    references: [author.id],
  }),
}));

// Forum data

/**
 * A forum post. Events and reviews are posts with an extra row in `event` or
 * `review`; a post may also link to a book.
 */
export const post = pgTable(
  "post",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    bookId: integer("book_id").references(() => book.id, {
      onDelete: "cascade",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("post_user_id_idx").on(table.userId),
    index("post_created_at_idx").on(table.createdAt),
  ],
);

/** A comment on a forum post. Replies point to their parent via `parentCommentId`, forming a tree. */
export const comment = pgTable(
  "comment",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    postId: integer("post_id")
      .notNull()
      .references(() => post.id, { onDelete: "cascade" }),
    parentCommentId: integer("parent_comment_id"),
    content: text("content").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.parentCommentId],
      foreignColumns: [table.id],
      name: "comment_parent_comment_id_fkey",
    }).onDelete("cascade"),
    index("comment_post_id_idx").on(table.postId),
    index("comment_parent_comment_id_idx").on(table.parentCommentId),
    index("comment_user_id_idx").on(table.userId),
    index("comment_post_id_created_at_idx").on(table.postId, table.createdAt),
  ],
);

/** Relations of a post: its author, book, comments, and the event or review it may be. */
export const postRelations = relations(post, ({ one, many }) => ({
  user: one(user, {
    fields: [post.userId],
    references: [user.id],
  }),
  book: one(book, {
    fields: [post.bookId],
    references: [book.id],
  }),
  comments: many(comment),
  event: one(event),
  review: one(review),
}));

/** Relations of a comment: its post, author, parent comment and replies. */
export const commentRelations = relations(comment, ({ one, many }) => ({
  post: one(post, {
    fields: [comment.postId],
    references: [post.id],
  }),
  user: one(user, {
    fields: [comment.userId],
    references: [user.id],
  }),
  parent: one(comment, {
    fields: [comment.parentCommentId],
    references: [comment.id],
    relationName: "comment_thread",
  }),
  replies: many(comment, {
    relationName: "comment_thread",
  }),
}));

/**
 * A forum post that is also an event (book fair, reading, signing, ...).
 * The event keeps its own metadata; title and body live on the linked post,
 * so the event page can render the normal forum post.
 */
export const event = pgTable(
  "event",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    postId: integer("post_id")
      .notNull()
      .unique()
      .references(() => post.id, { onDelete: "cascade" }),
    /** Free-text location, e.g. "Frankfurter Buchmesse, Halle 4.1". */
    location: text("location").notNull(),
    startsAt: timestamp("starts_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("event_starts_at_idx").on(table.startsAt)],
);

/** Join table: an event can feature several book authors. */
export const eventAuthor = pgTable(
  "event_author",
  {
    eventId: integer("event_id")
      .notNull()
      .references(() => event.id, { onDelete: "cascade" }),
    authorId: integer("author_id")
      .notNull()
      .references(() => author.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.eventId, table.authorId] }),
    index("event_author_author_id_idx").on(table.authorId),
  ],
);

/** Relations of an event: its forum post and its authors. */
export const eventRelations = relations(event, ({ one, many }) => ({
  post: one(post, {
    fields: [event.postId],
    references: [post.id],
  }),
  authors: many(eventAuthor),
}));

/**
 * A forum post that is a review of a book. The book itself is linked through
 * the post's `bookId`; the review keeps its own metadata (rating, spoiler flag).
 * Title and body live on the linked post, so the review page can render the
 * normal forum post.
 */
export const review = pgTable(
  "review",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    postId: integer("post_id")
      .notNull()
      .unique()
      .references(() => post.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    bookId: integer("book_id")
      .notNull()
      .references(() => book.id, { onDelete: "cascade" }),
    /** Star rating from 1 to 5. */
    rating: integer("rating").notNull(),
    hasSpoiler: boolean("has_spoiler").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    check("review_rating_range", sql`${table.rating} BETWEEN 1 AND 5`),
    unique("review_user_book_unique").on(table.userId, table.bookId),
  ],
);

/** Relations of a review: its forum post. */
export const reviewRelations = relations(review, ({ one }) => ({
  post: one(post, {
    fields: [review.postId],
    references: [post.id],
  }),
}));

/** Relations of an event–author join row: the event and the author. */
export const eventAuthorRelations = relations(eventAuthor, ({ one }) => ({
  event: one(event, {
    fields: [eventAuthor.eventId],
    references: [event.id],
  }),
  author: one(author, {
    fields: [eventAuthor.authorId],
    references: [author.id],
  }),
}));

/** Whether an entry created a record or changed an existing one. */
export const editKind = pgEnum("edit_kind", ["create", "update"]);

/** Review state of an entry: not yet checked, approved, or reverted. */
export const editStatus = pgEnum("edit_status", [
  "pending",
  "approved",
  "reverted",
]);

/**
 * Changelog of direct edits by community moderators, for books and authors.
 * Each entry belongs to exactly one book or one author. `changes` maps each
 * edited field to `{ from, to }`; creating a record counts every filled field
 * as changed from `null`.
 */
export const editLog = pgTable(
  "edit_log",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    bookId: integer("book_id").references(() => book.id, {
      onDelete: "cascade",
    }),
    authorId: integer("author_id").references(() => author.id, {
      onDelete: "cascade",
    }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: editKind("kind").notNull().default("update"),
    status: editStatus("status").notNull().default("pending"),
    /** Moderator who approved or reverted the entry. */
    reviewedByUserId: text("reviewed_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    reviewedAt: timestamp("reviewed_at"),
    changes: jsonb("changes").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("edit_log_book_id_idx").on(table.bookId),
    index("edit_log_author_id_idx").on(table.authorId),
    check(
      "edit_log_target_check",
      sql`(${table.bookId} IS NULL) <> (${table.authorId} IS NULL)`,
    ),
  ],
);

/** Relations of an edit log entry: its book or author, the editor, and the reviewing moderator. */
export const editLogRelations = relations(editLog, ({ one }) => ({
  book: one(book, {
    fields: [editLog.bookId],
    references: [book.id],
  }),
  author: one(author, {
    fields: [editLog.authorId],
    references: [author.id],
  }),
  user: one(user, {
    fields: [editLog.userId],
    references: [user.id],
    relationName: "edit_log_user",
  }),
  reviewer: one(user, {
    fields: [editLog.reviewedByUserId],
    references: [user.id],
    relationName: "edit_log_reviewer",
  }),
}));

// Personal bookshelf

/** Allowed reading statuses; backs the `reading_status` enum. */
const readingStatus = ["reading", "completed", "want_to_read"] as const;
/** Where a book stands on a user's shelf. */
export type ReadingStatus = (typeof readingStatus)[number];
/** German labels for each {@link ReadingStatus}, in the order the UI shows them. */
export const readingStatusLabels: { id: ReadingStatus; label: string }[] = [
  {
    id: "reading",
    label: "Momentan am Lesen",
  },
  {
    id: "completed",
    label: "Bereits gelesen",
  },
  {
    id: "want_to_read",
    label: "Wunschliste",
  },
];

/** Postgres enum `reading_status` backing `bookshelf_entry.status`. */
export const readingStatusEnum = pgEnum("reading_status", readingStatus);

/** One book on a user's shelf, with its reading status and current page. Unique per user and book. */
export const bookshelfEntry = pgTable(
  "bookshelf_entry",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    bookId: integer("book_id")
      .notNull()
      .references(() => book.id, { onDelete: "cascade" }),
    status: readingStatusEnum("status").notNull().default("want_to_read"),
    currentPage: integer("current_page").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    unique("bookshelf_entry_user_book_unique").on(table.userId, table.bookId),
    index("bookshelf_entry_user_id_idx").on(table.userId),
    index("bookshelf_entry_book_id_idx").on(table.bookId),
  ],
);

/** Relations of a shelf entry: its user and book. */
export const bookshelfEntryRelations = relations(bookshelfEntry, ({ one }) => ({
  user: one(user, {
    fields: [bookshelfEntry.userId],
    references: [user.id],
  }),
  book: one(book, {
    fields: [bookshelfEntry.bookId],
    references: [book.id],
  }),
}));

/**
 * One entry of the activity feed. `payload` is a denormalized snapshot (see
 * `lib/activity.ts`) so feeds render without joins.
 */
export const activityEvent = pgTable(
  "activity_event",
  {
    id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    actorUserId: text("actor_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    activityType: text("activity_type"),
    payload: jsonb("payload")
      .notNull()
      .default(sql`'{}'::jsonb`),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("activity_event_created_at_idx").on(table.createdAt),
    index("activity_event_actor_user_id_created_at_idx").on(
      table.actorUserId,
      table.createdAt,
    ),
  ],
);

/** Relations of an activity entry: the user who caused it. */
export const activityEventRelations = relations(activityEvent, ({ one }) => ({
  actorUser: one(user, {
    fields: [activityEvent.actorUserId],
    references: [user.id],
  }),
}));

// Friends

/** Allowed friendship statuses; backs the `friendship_status` enum. */
const friendshipStatus = ["pending", "accepted"] as const;
/** State of a friendship row: a request not yet answered, or an accepted friendship. */
export type FriendshipStatus = (typeof friendshipStatus)[number];

/** Postgres enum `friendship_status` backing `friendship.status`. */
export const friendshipStatusEnum = pgEnum(
  "friendship_status",
  friendshipStatus,
);

/**
 * A friend request from `requesterId` to `addresseeId`. It becomes a
 * friendship once `status` is `accepted`. Each direction exists at most once.
 */
export const friendship = pgTable(
  "friendship",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    requesterId: text("requester_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    addresseeId: text("addressee_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: friendshipStatusEnum("status").notNull().default("pending"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    unique("friendship_requester_addressee_unique").on(
      table.requesterId,
      table.addresseeId,
    ),
    check(
      "friendship_not_self",
      sql`${table.requesterId} <> ${table.addresseeId}`,
    ),
    index("friendship_requester_id_idx").on(table.requesterId),
    index("friendship_addressee_id_idx").on(table.addresseeId),
  ],
);

/** Relations of a friendship: the requesting and the addressed user. */
export const friendshipRelations = relations(friendship, ({ one }) => ({
  requester: one(user, {
    fields: [friendship.requesterId],
    references: [user.id],
    relationName: "friendship_requester",
  }),
  addressee: one(user, {
    fields: [friendship.addresseeId],
    references: [user.id],
    relationName: "friendship_addressee",
  }),
}));

/** Total experience points per user. Levels are derived from this value (see `lib/xp.ts`). */
export const userXp = pgTable("user_xp", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  totalXP: integer("total_xp").notNull().default(0),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

// Row types of the tables above, as selected from the database.

/** A row of the `user` table. */
export type User = typeof user.$inferSelect;
/** A row of the `session` table. */
export type Session = typeof session.$inferSelect;
/** A row of the `account` table. */
export type Account = typeof account.$inferSelect;
/** A row of the `verification` table. */
export type Verification = typeof verification.$inferSelect;
/** A row of the `book` table. */
export type Book = typeof book.$inferSelect;
/** A row of the `edit_log` table. */
export type EditLog = typeof editLog.$inferSelect;
/** A row of the `author` table. */
export type Author = typeof author.$inferSelect;
/** A row of the `post` table. */
export type Post = typeof post.$inferSelect;
/** A row of the `comment` table. */
export type Comment = typeof comment.$inferSelect;
/** A row of the `event` table. */
export type Event = typeof event.$inferSelect;
/** A row of the `review` table. */
export type Review = typeof review.$inferSelect;
/** A row of the `bookshelf_entry` table. */
export type BookshelfEntry = typeof bookshelfEntry.$inferSelect;
/** A row of the `activity_event` table. */
export type ActivityEvent = typeof activityEvent.$inferSelect;
/** A row of the `friendship` table. */
export type Friendship = typeof friendship.$inferSelect;
/** A row of the `user_xp` table. */
export type UserXP = typeof userXp.$inferSelect;
