# Library Management System

React + TypeScript frontend for a library management system. This project is provided as an integration assignment: connect the frontend to a backend by implementing the API base URL and endpoint paths in `src/utils/apiEndpoint.ts` and completing the API integration described below.

## Student integration assignment

The frontend screens and service method signatures are provided. Your task is to implement the backend API and connect it to the frontend.

1. Review the workflows and data types in `src/pages/`, `src/api/management/`, and `src/types/`.
2. Design and implement API routes for students, books, borrowing and returning books, and the library summary. Decide suitable HTTP methods, request bodies, response shapes, and error responses based on the service calls and UI.
3. Set the backend base URL and route paths in `src/utils/apiEndpoint.ts`.
4. Implement the backend, then run it alongside the frontend (`npm install`, `npm run dev`) and connect the screens to the API.
5. Verify list, create, update, delete, filtering, fine, borrow, return, and summary workflows. Handle loading, success, and error states appropriately.

Do not assume route names or payload formats: document your API contract and keep it consistent between the backend and the frontend services.

### List endpoint filters used by the frontend

The frontend sends filtering and search parameters to list endpoints. Implement these on the backend:

- `GET /api/students?search=...&gender=M&hasActiveLoans=true` — search students by name, ID, or course; optionally filter by gender or active loans.
- `GET /api/books?search=...&studentId=...` — search books by title, author, or category. When `studentId` is supplied, return only books that student can return and include `borrowedQuantity`.
- `GET /api/borrow?search=...&activeOnly=true&studentId=...&bookId=...` — search borrowing records by related student/book, optionally return only active loans, and filter by student or book. Include `studentName` and `bookTitle` on each record so the UI does not need to join or filter lists locally. Return records in the desired display order from the backend.

Keep query parameter names and response fields aligned with the frontend services and types. Search should be optional; without it, each endpoint should return the unfiltered list (subject to any other supplied filters).

## Run the app

```bash
npm install
npm run dev
```

## Project structure

```text
src/
  api/management/  Feature-specific API methods
  components/       Reusable visual components
  lib/api.ts        Shared fetch client
  pages/            Page-level React components
  types/            API data types
  utils/            Endpoint URLs and shared helpers
```

Each page uses its corresponding service: `studentsApi`, `booksApi`, `borrowReturnApi`, or `librarySummaryApi`. These services call the backend through `src/lib/api.ts`. Success and error messages are handled by the pages.
