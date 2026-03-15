import { pgTable, text } from "drizzle-orm/pg-core";

export const test = pgTable("test", {
  id: text().primaryKey(),
  content: text().notNull(),
});
