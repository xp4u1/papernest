import { db } from "@/db";
import { book, author, bookAuthor } from "@/db/schema";
import { eq } from "drizzle-orm";
import { BookFields } from "./book-editor";
import { isValidISBN, openlibraryCoverUrl } from "./utils";

/** Root of the OpenLibrary JSON API, without a trailing slash. */
const OPENLIBRARY_BASE_URL = "https://openlibrary.org";

/**
 * Maps an OpenLibrary edition and work to our book fields. OpenLibrary is only
 * a source of suggested values: nothing here is stored by itself.
 */
function bookFieldsFromOpenLibrary(
  edition: OpenLibraryEdition,
  work: OpenLibraryWork,
): BookFields {
  const coverId = edition.covers?.at(0);
  const description =
    typeof edition.description === "string"
      ? edition.description
      : (edition.description?.value ?? null);
  const series = edition.series?.[0];

  return {
    title: edition.title,
    description,
    series: typeof series === "string" ? series : null,
    seriesPosition: null,
    subjects: work.subjects ?? [],
    subjectPeople: work.subject_people ?? [],
    subjectPlaces: work.subject_places ?? [],
    subjectTimes: work.subject_times ?? [],
    isbn10: edition.isbn_10?.[0] ?? null,
    isbn13: edition.isbn_13?.[0] ?? null,
    publishedDate: edition.publish_date ?? null,
    pages: edition.number_of_pages ?? null,
    physicalFormat: edition.physical_format ?? null,
    language: edition.languages?.at(0)?.key ?? null,
    publishers: edition.publishers ?? [],
    coverSmallUrl:
      coverId === undefined ? null : openlibraryCoverUrl(coverId, "S"),
    coverMediumUrl:
      coverId === undefined ? null : openlibraryCoverUrl(coverId, "M"),
    coverLargeUrl:
      coverId === undefined ? null : openlibraryCoverUrl(coverId, "L"),
  };
}

/**
 * Loads the OpenLibrary edition and its work for an ISBN.
 * @throws if the ISBN is unknown to OpenLibrary
 */
async function loadOpenLibrary(isbn: string) {
  const edition = await getBookByISBN(isbn);
  if (!edition) {
    throw new Error(`No book data found for ISBN: ${isbn}`);
  }

  const workKey: string = edition["works"][0]["key"];
  const work = await getElement(workKey);
  if (!work) {
    throw new Error(`No work data found for ISBN: ${isbn}`);
  }

  return { edition, work, workKey } as {
    edition: OpenLibraryEdition;
    work: OpenLibraryWork;
    workKey: string;
  };
}

/**
 * Looks up an ISBN on OpenLibrary and returns suggested editor values.
 * Nothing is written to the database; the editor shows these values as a
 * prefilled form that the moderator reviews before saving.
 * @param isbn ISBN-10 or ISBN-13, with or without dashes
 * @returns suggested field values, or `null` if OpenLibrary does not know the ISBN
 */
export async function fetchBookDraftByISBN(
  isbn: string,
): Promise<BookFields | null> {
  const cleanISBN = isbn.replace(/[-\s]/g, "");
  if (!isValidISBN(cleanISBN)) return null;

  try {
    const { edition, work } = await loadOpenLibrary(cleanISBN);
    return bookFieldsFromOpenLibrary(edition, work);
  } catch {
    return null;
  }
}

/**
 * Stores a book and its authors from OpenLibrary, unless a book with this ISBN
 * is already in the database, in which case that book is returned unchanged.
 * Authors are reused by their OpenLibrary key; authors that cannot be loaded are skipped.
 *
 * @param isbn ISBN-10 or ISBN-13, with or without dashes
 * @returns The book row, either newly inserted or already existing
 * @throws if OpenLibrary does not know the ISBN; the error is logged and rethrown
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

    const { edition, work, workKey } = await loadOpenLibrary(cleanISBN);
    const fields = bookFieldsFromOpenLibrary(edition, work);

    const [insertedBook] = await db
      .insert(book)
      .values({
        ...fields,
        openlibraryWorkKey: workKey,
        openlibraryEditionKey: edition["key"],
      })
      .returning();

    const authorData = edition.authors || work.authors || [];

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

    console.log(`Successfully populated book: ${insertedBook.title}`);
    return insertedBook;
  } catch (error) {
    console.error(`Error populating book with ISBN ${isbn}:`, error);
    throw error;
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
/** The parts of an OpenLibrary edition (`/books/...`) that we read. */
type OpenLibraryEdition = any;
/** The parts of an OpenLibrary work (`/works/...`) that we read. */
type OpenLibraryWork = any;
/* eslint-enable @typescript-eslint/no-explicit-any */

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
