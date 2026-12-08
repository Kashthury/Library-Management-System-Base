import { useEffect, useMemo, useState } from "react";
import { ArrowUpFromLine, CornerDownLeft, Search } from "lucide-react";
import Modal from "../components/common/Modal";
import PageHeader from "../components/common/PageHeader";
import { borrowReturnApi } from "../api/management/borrowReturn";
import type { Book, BorrowRecord, Student } from "../types";
import { FINE_RULES, formatCurrency, MAX_BORROWED_BOOKS } from "../utils/constants";

const getToday = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
const addDays = (date: string, days: number) => {
  const nextDate = new Date(`${date}T00:00:00`);
  nextDate.setDate(nextDate.getDate() + days);
  return nextDate.toISOString().slice(0, 10);
};
const dateDiff = (from: string, to: string) => Math.max(0, Math.floor((new Date(`${to}T00:00:00`).getTime() - new Date(`${from}T00:00:00`).getTime()) / 86_400_000));

export default function BorrowReturn() {
  const [students, setStudents] = useState<Student[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [records, setRecords] = useState<BorrowRecord[]>([]);
  const [modal, setModal] = useState<"borrow" | "return" | null>(null);
  const [returnLocked, setReturnLocked] = useState(false);
  const [studentId, setStudentId] = useState("");
  const [bookId, setBookId] = useState("");
  const [search, setSearch] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [borrowDate, setBorrowDate] = useState(getToday);
  const [dueDate, setDueDate] = useState(() => addDays(getToday(), 14));
  const [returnDate, setReturnDate] = useState(getToday);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const load = async () => {
    const [nextStudents, nextBooks, nextRecords] = await Promise.all([borrowReturnApi.getStudents(), borrowReturnApi.getBooks(), borrowReturnApi.getRecords()]);
    setStudents(nextStudents); setBooks(nextBooks); setRecords(nextRecords);
  };
  useEffect(() => { void load(); }, []);

  const activeRecords = records.filter((record) => record.returnDate === null && record.numberOfBooks > 0);
  const returnableRecords = activeRecords.filter((record) => record.studentId === Number(studentId));
  const returnableBooks = books.filter((book) => returnableRecords.some((record) => record.bookId === book.bookId));
  const selectedBorrow = returnableRecords.find((record) => record.bookId === Number(bookId));
  const overdueDays = selectedBorrow?.dueDate ? dateDiff(selectedBorrow.dueDate, returnDate) : 0;
  const fineRate = FINE_RULES.find(({ min, max }) => overdueDays >= min && overdueDays <= max)?.amount ?? 0;
  const returnFine = modal === "return" ? fineRate * quantity : 0;
  const visibleRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    return records.filter((record) => {
      if (!query) return true;
      const student = students.find((item) => item.studentId === record.studentId);
      const book = books.find((item) => item.bookId === record.bookId);
      return `${record.borrowRecordId} ${student?.studentName ?? ""} ${book?.bookTitle ?? ""}`.toLowerCase().includes(query);
    });
  }, [records, students, books, search]);

  const openModal = (mode: "borrow" | "return") => { const today = getToday(); setStudentId(""); setBookId(""); setQuantity(1); setBorrowDate(today); setDueDate(addDays(today, 14)); setReturnDate(today); setError(""); setFieldErrors({}); setReturnLocked(false); setModal(mode); };
  const openReturnForRecord = (record: BorrowRecord) => { setStudentId(String(record.studentId)); setBookId(String(record.bookId)); setQuantity(record.numberOfBooks); setReturnDate(getToday()); setError(""); setFieldErrors({}); setReturnLocked(true); setModal("return"); };

  const submit = async (finePaymentStatus?: "PAID" | "UNPAID") => {
    const errors: Record<string, string> = {};
    if (!studentId) errors.studentId = "Select a student.";
    if (!bookId) errors.bookId = "Select a book.";
    if (!Number.isInteger(quantity) || quantity <= 0) errors.numberOfBooks = "Enter a positive whole number.";
    if (modal === "borrow" && !borrowDate) errors.borrowDate = "Borrow date is required.";
    if (modal === "borrow" && !dueDate) errors.dueDate = "Due date is required.";
    if (modal === "borrow" && dueDate && borrowDate && dueDate < borrowDate) errors.dueDate = "Due date cannot be before the borrow date.";
    if (modal === "return" && !returnDate) errors.returnDate = "Return date is required.";
    setFieldErrors(errors); setError("");
    if (Object.keys(errors).length || !modal) return;
    try {
      const input = { studentId: Number(studentId), bookId: Number(bookId), numberOfBooks: quantity };
      if (modal === "borrow") await borrowReturnApi.borrow({ ...input, borrowDate, dueDate });
      else await borrowReturnApi.return({ ...input, returnDate, finePaymentStatus });
      await load(); setModal(null); setStudentId(""); setBookId(""); setQuantity(1);
    } catch (e) { setError(e instanceof Error ? e.message : "Operation failed"); }
  };

  return <>
    <PageHeader title="Borrow / Return" description="Manage active book borrowing and returning records." action={<div className="header-actions"><button className="primary-button" onClick={() => openModal("borrow")}><ArrowUpFromLine size={18} /> Borrow Book</button></div>} />
    <div className="info-strip"><span>Maximum books per student: <strong>{MAX_BORROWED_BOOKS}</strong></span><span>Active borrow records: <strong>{activeRecords.length}</strong></span></div>
    <div className="borrow-search-toolbar"><label className="search-box"><Search size={18} /><input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student name or book title..." aria-label="Search by student name or book title" /></label></div>
    <div className="table-card"><div className="table-scroll borrow-record-scroll"><table><thead><tr><th>ID</th><th>Student</th><th>Book</th><th>Borrow Date</th><th>Due Date</th><th>Return Date</th><th>Overdue Days</th><th>Fine</th><th>Quantity</th><th>Action</th></tr></thead><tbody>
      {visibleRecords.map((record) => {
        const student = students.find((item) => item.studentId === record.studentId);
        const book = books.find((item) => item.bookId === record.bookId);
        const overdueDays = record.overdueDays ?? (record.dueDate ? dateDiff(record.dueDate, record.returnDate ?? getToday()) : 0);
        const fine = record.fineAmount ?? 0;
        const active = record.returnDate === null && record.numberOfBooks > 0;
        return <tr key={record.borrowRecordId}><td>#{record.borrowRecordId}</td><td className="strong">{student?.studentName ?? `Student #${record.studentId}`}</td><td>{book?.bookTitle ?? `Book #${record.bookId}`}</td><td>{record.borrowDate}</td><td>{record.dueDate ?? "—"}</td><td>{record.returnDate ?? "—"}</td><td><span className={`table-value-badge overdue ${overdueDays === 0 ? "neutral" : ""}`}>{overdueDays}</span></td><td><span className={`table-value-badge ${fine > 0 ? "warning" : "neutral"}`}>{formatCurrency(fine)}</span></td><td><span className="table-value-badge quantity">{record.numberOfBooks}</span></td><td>{active ? <button className="return-row-button" onClick={() => openReturnForRecord(record)}><CornerDownLeft size={14} aria-hidden="true" />Return</button> : <span className="borrow-status returned">Returned</span>}</td></tr>;
      })}
      {visibleRecords.length === 0 && <tr><td colSpan={10} className="empty">No borrow records match your search.</td></tr>}
    </tbody></table></div></div>

    <Modal open={modal !== null} title={modal === "borrow" ? "Borrow Book" : "Return Book"} width={modal === "return" ? "medium" : "small"} onClose={() => setModal(null)}><div className={`form-grid ${modal === "return" ? "return-form-grid" : ""}`}>
      {modal === "return" && returnLocked && selectedBorrow ? <>
        <div className="form-field"><label>Student</label><input value={students.find((student) => student.studentId === selectedBorrow.studentId)?.studentName ?? `Student #${selectedBorrow.studentId}`} readOnly /></div>
        <div className="form-field"><label>Book</label><input value={books.find((book) => book.bookId === selectedBorrow.bookId)?.bookTitle ?? `Book #${selectedBorrow.bookId}`} readOnly /></div>
      </> : <>
        <div className="form-field full"><label>Student</label><select className={fieldErrors.studentId ? "input-error" : ""} aria-invalid={Boolean(fieldErrors.studentId)} value={studentId} onChange={(e) => { setStudentId(e.target.value); setBookId(""); setQuantity(1); }}><option value="">Select student</option>{(modal === "return" ? students.filter((student) => activeRecords.some((record) => record.studentId === student.studentId)) : students).map((student) => <option key={student.studentId} value={student.studentId}>#{student.studentId} - {student.studentName}</option>)}</select>{fieldErrors.studentId && <span className="field-error">{fieldErrors.studentId}</span>}</div>
        <div className="form-field full"><label>Book</label><select className={fieldErrors.bookId ? "input-error" : ""} aria-invalid={Boolean(fieldErrors.bookId)} value={bookId} onChange={(e) => { setBookId(e.target.value); setQuantity(1); }}><option value="">Select book</option>{(modal === "return" ? returnableBooks : books).map((book) => { const borrowedCount = returnableRecords.find((record) => record.bookId === book.bookId)?.numberOfBooks; return <option key={book.bookId} value={book.bookId}>#{book.bookId} - {book.bookTitle} ({modal === "return" ? `${borrowedCount} borrowed` : `${book.availableQuantity} available`})</option>; })}</select>{fieldErrors.bookId && <span className="field-error">{fieldErrors.bookId}</span>}</div>
      </>}
      <div className="form-field"><label>Number of Books</label><input className={fieldErrors.numberOfBooks ? "input-error" : ""} aria-invalid={Boolean(fieldErrors.numberOfBooks)} type="number" min="1" max={modal === "return" ? selectedBorrow?.numberOfBooks ?? 1 : MAX_BORROWED_BOOKS} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />{fieldErrors.numberOfBooks && <span className="field-error">{fieldErrors.numberOfBooks}</span>}</div>
      {modal === "borrow" && <><div className="form-field"><label htmlFor="borrow-date">Borrow Date</label><input className={fieldErrors.borrowDate ? "input-error" : ""} aria-invalid={Boolean(fieldErrors.borrowDate)} id="borrow-date" type="date" value={borrowDate} onChange={(e) => { setBorrowDate(e.target.value); if (dueDate < e.target.value) setDueDate(addDays(e.target.value, 14)); }} />{fieldErrors.borrowDate && <span className="field-error">{fieldErrors.borrowDate}</span>}</div><div className="form-field"><label htmlFor="due-date">Due Date</label><input className={fieldErrors.dueDate ? "input-error" : ""} aria-invalid={Boolean(fieldErrors.dueDate)} id="due-date" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />{fieldErrors.dueDate && <span className="field-error">{fieldErrors.dueDate}</span>}</div></>}
      {modal === "return" && <div className="form-field"><label htmlFor="return-date">Return Date</label><input className={fieldErrors.returnDate ? "input-error" : ""} aria-invalid={Boolean(fieldErrors.returnDate)} id="return-date" type="date" value={returnDate} onChange={(e) => setReturnDate(e.target.value)} />{fieldErrors.returnDate && <span className="field-error">{fieldErrors.returnDate}</span>}</div>}
      {modal === "return" && selectedBorrow && <section className="fine-details-card" aria-live="polite">
        <h3>Fine Details</h3>
        <dl>
          <div><dt>Student Name</dt><dd>{students.find((student) => student.studentId === selectedBorrow.studentId)?.studentName ?? `Student #${selectedBorrow.studentId}`}</dd></div>
          <div><dt>Book</dt><dd>{books.find((book) => book.bookId === selectedBorrow.bookId)?.bookTitle ?? `Book #${selectedBorrow.bookId}`}</dd></div>
          <div><dt>Number of Books Returning</dt><dd>{quantity}</dd></div>
          <div><dt>Borrowed Days</dt><dd>{overdueDays}</dd></div>
          <div><dt>Fine for One Book</dt><dd>{formatCurrency(fineRate)}</dd></div>
        </dl>
        <div className="fine-details-total"><span>Total Book Fine</span><strong>{formatCurrency(returnFine)}</strong></div>
        <p>Paid: no outstanding fine added. Unpaid: fine added to the student’s balance.</p>
      </section>}
    </div>{error && <div className="error-message" role="alert">{error}</div>}<div className="modal-footer"><button className="secondary-button" onClick={() => setModal(null)}>Cancel</button>{modal === "borrow" ? <button className="primary-button" onClick={() => void submit()}>Borrow Book</button> : returnFine > 0 ? <><button className="danger-button" onClick={() => void submit("UNPAID")}>Return with Unpaid</button><button className="primary-button" onClick={() => void submit("PAID")}>Return with Paid</button></> : <button className="primary-button" onClick={() => void submit("PAID")}>Return Book</button>}</div></Modal>
  </>;
}
