import type { PaymentInput, PaymentRecord, Student } from "../../types";

/** TODO: Implement these payment operations for the integration assignment. */
const unimplemented = (): never => {
  throw new Error("Payment API integration is not implemented.");
};

export const paymentsApi = {
  getOutstandingStudents(): Promise<Student[]> { return unimplemented(); },
  getAll(): Promise<PaymentRecord[]> { return unimplemented(); },
  pay(_input: PaymentInput): Promise<PaymentRecord> { return unimplemented(); },
};
