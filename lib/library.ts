import { db } from "@/db";
import { book, author, bookAuthor } from "@/db/schema";
import { eq } from "drizzle-orm";
import { isValidISBN, openlibraryCoverUrl } from "./utils";

const OPENLIBRARY_BASE_URL = "https://openlibrary.org";

/**
 * Prefills the cover links from an OpenLibrary cover id. The links point to
 * OpenLibrary; nothing is downloaded or stored by us.
 */
function coverUrlsFromOpenLibraryId(coverId: number | undefined) {
  if (coverId === undefined) {
    return { coverSmallUrl: null, coverMediumUrl: null, coverLargeUrl: null };
  }
  return {
    coverSmallUrl: openlibraryCoverUrl(coverId, "S"),
    coverMediumUrl: openlibraryCoverUrl(coverId, "M"),
    coverLargeUrl: openlibraryCoverUrl(coverId, "L"),
  };
}

/**
 * Fetches book data from OpenLibrary by ISBN and populates the database
 * @param isbn ISBN-10 or ISBN-13
 * @returns The created book record with its ID
 */
export async function populateBookByISBN(isbn: string) {
  try {
    const cleanISBN = isbn.replace(/[-\s]/g, "");
    const existingBook = await db.query.book.findFirst({
      where: (fields, { or, eq }) =>
        or(
          eq(fields.isbn10, cleanISBN || ""),
          eq(fields.isbn13, cleanISBN || ""),
        ),
    });

    if (existingBook) {
      return existingBook;
    }

    const bookData = await getBookByISBN(cleanISBN);

    if (!bookData) {
      throw new Error(`No book data found for ISBN: ${cleanISBN}`);
    }

    const workKey = bookData["works"][0]["key"];
    const workData = await getElement(workKey);
    if (!workData) {
      throw new Error(`No work data found for ISBN: ${cleanISBN}`);
    }

    const [insertedBook] = await db
      .insert(book)
      .values({
        openlibraryWorkKey: workKey,
        openlibraryEditionKey: bookData["key"],
        isbn10: bookData.isbn_10?.[0],
        isbn13: bookData.isbn_13?.[0],
        title: bookData.title,
        description: bookData.description,
        series: bookData.series?.[0]?.key,
        subjects: workData.subjects,
        subjectPeople: workData.subject_people,
        subjectPlaces: workData.subject_places,
        subjectTimes: workData.subject_times,
        ...coverUrlsFromOpenLibraryId(bookData.covers?.at(0)),
        publishedDate: bookData.publish_date,
        pages: bookData.number_of_pages,
        physicalFormat: bookData.physical_format,
        language: bookData.languages?.at(0)?.key,
        publishers: bookData.publishers,
      })
      .returning();

    if (bookData.authors || workData.authors) {
      const authorData = bookData.authors || workData.authors || [];

      for (const authorRef of authorData) {
        const authorKey = authorRef.author?.key || authorRef.key;
        let existingAuthor = await db.query.author.findFirst({
          where: eq(author.openlibraryKey, authorKey),
        });

        if (!existingAuthor) {
          const authorData = await getElement(authorKey);
          if (!authorData) continue;
          [existingAuthor] = await db
            .insert(author)
            .values({
              openlibraryKey: authorKey,
              name: authorData.name,
              aliases: authorData.alternate_names,
              bio: authorData.bio,
              birthDate: authorData.birth_date,
              deathDate: authorData.death_date,
            })
            .returning();
        }

        await db
          .insert(bookAuthor)
          .values({
            bookId: insertedBook.id,
            authorId: existingAuthor.id,
          })
          .onConflictDoNothing();
      }
    }

    console.log(`Successfully populated book: ${insertedBook.title}`);
    return insertedBook;
  } catch (error) {
    console.error(`Error populating book with ISBN ${isbn}:`, error);
    throw error;
  }
}

/**
 * Fetches a book by its ISBN from the OpenLibrary API
 * @param isbn ISBN of the book
 * @returns OpenLibrary edition json
 */
async function getBookByISBN(isbn: string) {
  if (!isValidISBN(isbn)) throw Error(`Invalid ISBN: ${isbn}`);

  return getElement(`/isbn/${isbn}`);
}

/**
 * Fetches an element from the OpenLibrary API
 * @param key OpenLibrary key (e.g. `/works/OL17267881W`)
 * @returns OpenLibrary json data
 */
async function getElement(key: string) {
  const response = await fetch(`${OPENLIBRARY_BASE_URL}/${key}.json`);

  if (response.status != 200) {
    return null;
  }

  return await response.json();
}
