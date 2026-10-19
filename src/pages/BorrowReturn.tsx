import { useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CornerDownLeft,
  Search,
} from "lucide-react";
import Modal from "../components/common/Modal";
import PageHeader from "../components/common/PageHeader";
import type { Book, BorrowRecord, Student } from "../types";
import { formatCurrency } from "../utils/constants";

const getToday = () => {
  const today = new Date();
  return new Date(today.getTime() - today.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
};

export default function BorrowReturn() {
  const [students, setStudents] = useState<Student[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [records, setRecords] = useState<BorrowRecord[]>([]);
  const [activeRecords, setActiveRecords] = useState<BorrowRecord[]>([]);
  const [activeStudents, setActiveStudents] = useState<Student[]>([]);
  const [returnableBooks, setReturnableBooks] = useState<Book[]>([]);
  const [selectedBorrow, setSelectedBorrow] = useState<BorrowRecord | null>(null);
  const [modal, setModal] = useState<"borrow" | "return" | null>(null);
  const [studentId, setStudentId] = useState("");
  const [bookId, setBookId] = useState("");
  const [search, setSearch] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [borrowDate, setBorrowDate] = useState(getToday);
  const [dueDate, setDueDate] = useState("");
  const [returnDate, setReturnDate] = useState(getToday);
  const [error, setError] = useState("");
  const [pageError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const submit = () => {
    setError("TODO: implement borrow and return integration.");
  };

  const visibleRecords = records;
  const searchedStudents = students;
  const searchedBooks = books;
  const searchedReturnStudents = activeStudents;
  const searchedReturnBooks = returnableBooks;
  const openModal = (mode: "borrow" | "return") => {
    setStudentId("");
    setBookId("");
    setQuantity(1);
    setBorrowDate(getToday());
    setDueDate("");
    setReturnDate(getToday());
    setError("");
    setFieldErrors({});
    setSelectedBorrow(null);
    setModal(mode);
  };

  const openReturnForRecord = (record: BorrowRecord) => {
    setStudentId(String(record.studentId));
    setBookId(String(record.bookId));
    setQuantity(record.numberOfBooks);
    setReturnDate(getToday());
    setError("");
    setFieldErrors({});
    setModal("return");
  };

  return (
    <>
      <PageHeader
        title="Borrow / Return"
        description="Manage active book borrowing and returning records."
        action={
          <div className="header-actions">
            <button
              className="primary-button"
              onClick={() => openModal("borrow")}
            >
              <ArrowUpFromLine size={18} /> Borrow Book
            </button>
            <button
              className="secondary-button"
              onClick={() => openModal("return")}
            >
              <ArrowDownToLine size={18} /> Return Book
            </button>
          </div>
        }
      />

      {pageError && (
        <div className="error-message" role="alert">
          {pageError}
        </div>
      )}
      <div className="info-strip">
        <span>
          Maximum books per student: <strong>5</strong>
        </span>
        <span>
          Active borrow records: <strong>{activeRecords.length}</strong>
        </span>
      </div>

      <div className="borrow-search-toolbar">
        <label className="search-box">
          <Search size={18} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student name or book title..."
            aria-label="Search by student name or book title"
          />
        </label>
      </div>

      <div className="table-card">
        <div className="table-scroll borrow-record-scroll">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Student</th>
                <th>Book</th>
                <th>Borrow Date</th>
                <th>Due Date</th>
                <th>Return Date</th>
                <th>Overdue Days</th>
                <th>Fine</th>
                <th>Quantity</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {visibleRecords.map((record) => {
                return <tr key={record.borrowRecordId}>
                  <td></td><td className="strong"></td><td></td>
                  <td></td><td></td><td></td>
                  <td><span className="table-value-badge overdue"></span></td>
                  <td><span className="table-value-badge"></span></td>
                  <td><span className="table-value-badge quantity"></span></td>
                  <td><button className="return-row-button"><CornerDownLeft size={14} aria-hidden="true" />Return</button></td>
                </tr>;
              })}
              {records.length === 0 && <tr><td colSpan={10} className="empty">No borrow records match your search.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modal !== null}
        title={modal === "borrow" ? "Borrow Book" : "Return Book"}
        width="small"
        onClose={() => setModal(null)}
      >
        <div className="form-grid">
          <div className="form-field full">
            <label>Student</label>
            <select
              className={fieldErrors.studentId ? "input-error" : ""}
              aria-invalid={Boolean(fieldErrors.studentId)}
              value={studentId}
              onChange={(e) => {
                setStudentId(e.target.value);
                setBookId("");
                setQuantity(1);
                setSelectedBorrow(null);
                setActiveStudents([]);
                setReturnableBooks([]);
                setActiveRecords([]);
              }}
            >
              <option value="">Select student</option>
              {(modal === "return" ? searchedReturnStudents : searchedStudents).map((student) => <option></option>)}
            </select>
            {fieldErrors.studentId && (
              <span className="field-error">{fieldErrors.studentId}</span>
            )}
          </div>
          <div className="form-field">
            <label>Book</label>
            <select
              className={fieldErrors.bookId ? "input-error" : ""}
              aria-invalid={Boolean(fieldErrors.bookId)}
              value={bookId}
              onChange={(e) => {
                setBookId(e.target.value);
                setQuantity(1);
                setSelectedBorrow(null);
              }}
            >
              <option value="">Select book</option>
              {(modal === "return" ? searchedReturnBooks : searchedBooks).map((book) => <option></option>)}
            </select>
            {fieldErrors.bookId && (
              <span className="field-error">{fieldErrors.bookId}</span>
            )}
          </div>
          <div className="form-field">
            <label>Number of Books</label>
            <input
              className={fieldErrors.numberOfBooks ? "input-error" : ""}
              aria-invalid={Boolean(fieldErrors.numberOfBooks)}
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
            />
            {fieldErrors.numberOfBooks && (
              <span className="field-error">{fieldErrors.numberOfBooks}</span>
            )}
          </div>
          {modal === "borrow" && (
            <>
              <div className="form-field">
                <label htmlFor="borrow-date">Borrow Date</label>
                <input
                  className={fieldErrors.borrowDate ? "input-error" : ""}
                  aria-invalid={Boolean(fieldErrors.borrowDate)}
                  id="borrow-date"
                  type="date"
                  value={borrowDate}
                  onChange={(e) => setBorrowDate(e.target.value)}
                />
                {fieldErrors.borrowDate && (
                  <span className="field-error">{fieldErrors.borrowDate}</span>
                )}
              </div>
              <div className="form-field">
                <label htmlFor="due-date">Due Date</label>
                <input
                  className={fieldErrors.dueDate ? "input-error" : ""}
                  aria-invalid={Boolean(fieldErrors.dueDate)}
                  id="due-date"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
                {fieldErrors.dueDate && (
                  <span className="field-error">{fieldErrors.dueDate}</span>
                )}
              </div>
            </>
          )}
          {modal === "return" && selectedBorrow && (
            <div className="form-field full">
              <label>Due Date</label>
              <input
                value={selectedBorrow.dueDate ?? "Not provided by API"}
                readOnly
              />
            </div>
          )}
          {modal === "return" && (
            <div className="form-field full">
              <label htmlFor="return-date">Return Date</label>
              <input
                className={fieldErrors.returnDate ? "input-error" : ""}
                aria-invalid={Boolean(fieldErrors.returnDate)}
                id="return-date"
                type="date"
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
              />
              {fieldErrors.returnDate && (
                <span className="field-error">{fieldErrors.returnDate}</span>
              )}
            </div>
          )}
          {modal === "return" && selectedBorrow?.fineAmount != null && (
            <div className="form-field full">
              <label>Fine Recorded</label>
              <input
                value={formatCurrency(selectedBorrow.fineAmount)}
                readOnly
              />
            </div>
          )}
        </div>
        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}
        <div className="modal-footer">
          <button className="secondary-button" onClick={() => setModal(null)}>
            Cancel
          </button>
          <button className="primary-button" onClick={submit}>
            {modal === "borrow" ? "Borrow Book" : "Return Book"}
          </button>
        </div>
      </Modal>
    </>
  );
}
