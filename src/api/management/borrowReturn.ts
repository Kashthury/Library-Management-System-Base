import type { BorrowInput, BorrowRecord } from "../../types";

/** TODO: Implement these borrowing API methods as the integration assignment. */
const unimplemented = (): never => {
  throw new Error("Borrow/return API integration is not implemented.");
};

export const borrowReturnApi = {
  getRecords(_filters: { search?: string; activeOnly?: boolean; studentId?: number; bookId?: number } = {}): Promise<BorrowRecord[]> { return unimplemented(); },
  borrow(_input: BorrowInput): Promise<BorrowRecord> { return unimplemented(); },
  return(_input: BorrowInput): Promise<BorrowRecord> { return unimplemented(); },
};
