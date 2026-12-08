import { useEffect, useMemo, useState } from "react";
import { CreditCard, History, Search } from "lucide-react";
import Modal from "../components/common/Modal";
import PageHeader from "../components/common/PageHeader";
import { paymentsApi } from "../api/management/payments";
import { studentsApi } from "../api/management/students";
import type { PaymentRecord, Student } from "../types";
import { formatCurrency } from "../utils/constants";

const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
const PAGE_SIZE = 5;

export default function Payments() {
  const [students, setStudents] = useState<Student[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [search, setSearch] = useState("");
  const [historySearch, setHistorySearch] = useState("");
  const [selected, setSelected] = useState<Student | null>(null);
  const [historyStudent, setHistoryStudent] = useState<Student | null>(null);
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [amount, setAmount] = useState(0);
  const [paymentDate, setPaymentDate] = useState(today());
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [page, setPage] = useState(1);

  const load = async () => {
    try {
      const [allStudents, allPayments] = await Promise.all([studentsApi.getAll(), paymentsApi.getAll()]);
      setStudents(allStudents); setPayments(allPayments);
    } catch { /* The integration assignment supplies these API implementations. */ }
  };
  useEffect(() => { void load(); }, []);
  const visibleStudents = useMemo(() => students.filter((student) => student.outstandingFineAmount > 0 && `${student.studentName} ${student.studentId}`.toLowerCase().includes(search.toLowerCase())), [students, search]);
  const totalOutstanding = students.reduce((total, student) => total + student.outstandingFineAmount, 0);
  const studentPayments = historyStudent ? [...payments].filter((payment) => payment.studentId === historyStudent.studentId).reverse() : [];
  const allPayments = [...payments].reverse();
  const historyRows = historyStudent ? studentPayments : allPayments.filter((payment) => {
    const name = students.find((student) => student.studentId === payment.studentId)?.studentName ?? `Student ${payment.studentId}`;
    return `${name} ${payment.studentId} ${payment.paymentId} ${payment.paymentDate} ${payment.amount}`.toLowerCase().includes(historySearch.toLowerCase());
  });
  const studentPageRows = visibleStudents.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const historyPageRows = historyRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openPayment = (student: Student) => { setSelected(student); setAmount(student.outstandingFineAmount); setPaymentDate(today()); setError(""); setSuccess(""); };
  const pay = async () => {
    if (!selected) return;
    try {
      await paymentsApi.pay({ studentId: selected.studentId, amount, paymentDate });
      setSelected(null); setSuccess("Payment recorded. Outstanding balance updated."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Payment failed."); }
  };

  return <>
    <PageHeader title={historyStudent || showAllHistory ? "Payment History" : "Payments"} description={historyStudent ? `Payments recorded for ${historyStudent.studentName}.` : showAllHistory ? "Complete payment history for the library." : "Review student fine balances and record payments."} action={historyStudent || showAllHistory ? <button className="secondary-button" onClick={() => { setHistoryStudent(null); setShowAllHistory(false); setPage(1); }}>Back to Payments</button> : <button className="secondary-button" onClick={() => { setShowAllHistory(true); setPage(1); }}><History size={16} /> Payment History</button>} />
    {historyStudent ? <>
      <div className="info-strip"><span>Student: <strong>{historyStudent.studentName}</strong></span><span>Total fine: <strong>{formatCurrency(historyStudent.fineAmount)}</strong></span><span>Outstanding: <strong>{formatCurrency(students.find((student) => student.studentId === historyStudent.studentId)?.outstandingFineAmount ?? historyStudent.outstandingFineAmount)}</strong></span></div>
      <div className="table-card"><div className="table-scroll"><table><thead><tr><th>Payment ID</th><th>Payment Date</th><th>Amount Paid</th></tr></thead><tbody>
        {historyPageRows.map((payment) => <tr key={payment.paymentId}><td>#{payment.paymentId}</td><td>{payment.paymentDate}</td><td><span className="table-value-badge available-stock">{formatCurrency(payment.amount)}</span></td></tr>)}
        {studentPayments.length === 0 && <tr><td colSpan={3} className="empty">No payments recorded for this student.</td></tr>}
      </tbody></table></div></div><Pagination page={page} total={studentPayments.length} onPageChange={setPage} />
    </> : showAllHistory ? <>
      <div className="info-strip"><span>Number of payments: <strong>{payments.length}</strong></span><span>Total collected: <strong>{formatCurrency(payments.reduce((sum, payment) => sum + payment.amount, 0))}</strong></span></div>
      <div className="toolbar"><div className="search-box"><Search size={18} /><input value={historySearch} onChange={(e) => { setHistorySearch(e.target.value); setPage(1); }} placeholder="Search student, payment ID, date or amount..." aria-label="Search all payment history" /></div></div>
      <div className="table-card"><div className="table-scroll"><table><thead><tr><th>Payment ID</th><th>Student</th><th>Payment Date</th><th>Amount Paid</th></tr></thead><tbody>
        {historyPageRows.map((payment) => <tr key={payment.paymentId}><td>#{payment.paymentId}</td><td className="strong">{students.find((student) => student.studentId === payment.studentId)?.studentName ?? `Student #${payment.studentId}`}</td><td>{payment.paymentDate}</td><td><span className="table-value-badge available-stock">{formatCurrency(payment.amount)}</span></td></tr>)}
        {historyRows.length === 0 && <tr><td colSpan={4} className="empty">No payments match your search.</td></tr>}
      </tbody></table></div></div><Pagination page={page} total={allPayments.length} onPageChange={setPage} />
    </> : <>
    <div className="info-strip"><span>Total outstanding fines: <strong>{formatCurrency(totalOutstanding)}</strong></span><span>Students with balances: <strong>{students.filter((student) => student.outstandingFineAmount > 0).length}</strong></span></div>
    {success && <div className="success-message" role="status">{success}</div>}
    <div className="toolbar"><div className="search-box"><Search size={18} /><input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search student name or ID..." aria-label="Search students with outstanding fines" /></div></div>
    <div className="table-card"><div className="table-scroll"><table><thead><tr><th>Student ID</th><th>Student</th><th>Total Fine</th><th>Outstanding Balance</th><th>Action</th></tr></thead><tbody>
    {studentPageRows.map((student) => <tr key={student.studentId}><td>#{student.studentId}</td><td className="strong">{student.studentName}</td><td><span className="table-value-badge neutral">{formatCurrency(student.fineAmount)}</span></td><td><span className="table-value-badge warning">{formatCurrency(student.outstandingFineAmount)}</span></td><td><div className="header-actions"><button className="primary-button" onClick={() => openPayment(student)}><CreditCard size={16} /> Pay fine</button><button className="action-button" title={`Payment history for ${student.studentName}`} aria-label={`Payment history for ${student.studentName}`} onClick={() => { setHistoryStudent(student); setPage(1); }}><History size={17} /></button></div></td></tr>)}
      {visibleStudents.length === 0 && <tr><td colSpan={5} className="empty">No students have an outstanding balance.</td></tr>}
    </tbody></table></div></div><Pagination page={page} total={visibleStudents.length} onPageChange={setPage} />
    </>}
    <Modal open={selected !== null} title="Record fine payment" width="small" onClose={() => setSelected(null)}>
      {selected && <><div className="form-grid"><div className="form-field full"><label>Student</label><input value={`#${selected.studentId} — ${selected.studentName}`} readOnly /></div><div className="form-field full"><label>Outstanding balance</label><input value={formatCurrency(selected.outstandingFineAmount)} readOnly /></div><div className="form-field"><label>Payment amount</label><input type="number" min="0.01" max={selected.outstandingFineAmount} step="0.01" value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></div><div className="form-field"><label>Payment date</label><input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} /></div></div>
        {error && <div className="error-message" role="alert">{error}</div>}<div className="modal-footer"><button className="secondary-button" onClick={() => setSelected(null)}>Cancel</button><button className="primary-button" onClick={() => void pay()}>Confirm payment</button></div></>}
    </Modal>
  </>;
}

function Pagination({ page, total, onPageChange }: { page: number; total: number; onPageChange: (page: number) => void }) {
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (total <= PAGE_SIZE) return null;
  const firstItem = (page - 1) * PAGE_SIZE + 1;
  const lastItem = Math.min(page * PAGE_SIZE, total);
  return <div className="pagination" aria-label="Table pagination">
    <span>Showing {firstItem}–{lastItem} of {total}</span>
    <div className="header-actions">
      <button className="secondary-button" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>Previous</button>
      <span className="pagination-page">Page {page} of {pageCount}</span>
      <button className="secondary-button" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>Next</button>
    </div>
  </div>;
}
