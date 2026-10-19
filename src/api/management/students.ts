import type { FineInput, Gender, Student, StudentInput } from "../../types";

/** TODO: Implement these student API methods as the integration assignment. */
const unimplemented = (): never => {
  throw new Error("Student API integration is not implemented.");
};

export const studentsApi = {
  getAll(_filters: { search?: string; gender?: Gender; hasActiveLoans?: boolean } = {}): Promise<Student[]> { return unimplemented(); },
  getById(_id: number): Promise<Student> { return unimplemented(); },
  getByGender(_gender: Gender): Promise<Student[]> { return unimplemented(); },
  create(_input: StudentInput): Promise<Student> { return unimplemented(); },
  update(_id: number, _input: StudentInput): Promise<Student> { return unimplemented(); },
  remove(_id: number): Promise<void> { return unimplemented(); },
  calculateFine(_input: FineInput): Promise<Student> { return unimplemented(); },
};
