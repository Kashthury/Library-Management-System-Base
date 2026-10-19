import type { Book, BookInput } from "../../types";

/** TODO: Implement these book API methods as the integration assignment. */
const unimplemented = (): never => {
  throw new Error("Book API integration is not implemented.");
};

export const booksApi = {
  getAll(_filters: { search?: string; studentId?: number } = {}): Promise<Book[]> { return unimplemented(); },
  create(_input: BookInput): Promise<Book> { return unimplemented(); },
};
