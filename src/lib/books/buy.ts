export function buyLinks(book: {
  title: string;
  author: string;
  isbn13?: string | null;
  isbn10?: string | null;
  publisherUrl?: string | null;
}) {
  const isbn = book.isbn13 || book.isbn10 || "";
  const bookshop = isbn
    ? `https://uk.bookshop.org/book/${isbn}`
    : `https://uk.bookshop.org/search?keywords=${encodeURIComponent(`${book.title} ${book.author}`)}`;
  return {
    bookshop,
    publisher: book.publisherUrl || null,
  };
}
