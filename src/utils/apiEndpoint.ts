/**
 * Student integration task:
 * Configure the backend base URL and endpoint paths after reviewing the
 * frontend service methods in src/api/management/.
 */
export const API_BASE_URL = "";

export const API_ENDPOINTS = {
  // TODO: Students define routes and HTTP methods based on the UI workflows.
  students: "",
  studentById: (_id: number) => "",
  studentsByGender: (_gender: string) => "",
  studentFine: (_id: number) => "",
  books: "",
  borrow: "",
  return: "",
  librarySummary: "",
} as const;

export function withQuery(path: string, params: Record<string, string | undefined>): string {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) query.set(key, value);
  });
  const suffix = query.toString();
  return suffix ? `${path}?${suffix}` : path;
}
