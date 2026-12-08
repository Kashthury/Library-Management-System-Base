import { useEffect, useState } from "react";
import { AlertTriangle, Eye, Pencil, Plus, Search, Trash2 } from "lucide-react";
import Modal from "../components/common/Modal";
import PageHeader from "../components/common/PageHeader";
import { studentsApi } from "../api/management/students";
import type { Gender, Student, StudentInput } from "../types";
import { formatCurrency } from "../utils/constants";

const emptyForm: StudentInput = { studentName: "", age: 0, gender: "" as Gender, course: "" };
const normalizeGender = (value: string): Gender => value.trim().toUpperCase().startsWith("F") ? "F" : "M";

export default function Students() {
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");
  const [gender, setGender] = useState<"ALL" | Gender>("ALL");
  const [modal, setModal] = useState<"add" | "edit" | "view" | "delete" | null>(null);
  const [selected, setSelected] = useState<Student | null>(null);
  const [viewingStudent, setViewingStudent] = useState<Student | null>(null);
  const [form, setForm] = useState<StudentInput>(emptyForm);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState("");

  const load = async () => setStudents(await studentsApi.getAll());
  useEffect(() => { void load(); }, []);

  const filtered = students.filter((student) =>
    (gender === "ALL" || normalizeGender(student.gender) === gender) &&
    `${student.studentName} ${student.course} ${student.studentId}`.toLowerCase().includes(search.toLowerCase()),
  );

  const openAdd = () => { setError(""); setFieldErrors({}); setSuccess(""); setForm(emptyForm); setModal("add"); };
  const openEdit = (student: Student) => {
    setError(""); setFieldErrors({}); setSuccess(""); setSelected(student);
    setForm({ studentName: student.studentName, age: student.age, gender: normalizeGender(student.gender), course: student.course });
    setModal("edit");
  };
  const openView = async (studentId: number) => {
    setError(""); setViewingStudent(null); setModal("view");
    try { setViewingStudent(await studentsApi.getById(studentId)); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load student"); }
  };
  const saveStudent = async () => {
    const errors: Record<string, string> = {};
    if (!form.studentName.trim()) errors.studentName = "Student name is required.";
    if (!Number.isFinite(form.age) || form.age <= 0) errors.age = "Age must be a positive number.";
    if (!form.gender) errors.gender = "Select a gender.";
    if (!form.course.trim()) errors.course = "Course is required.";
    setFieldErrors(errors); setError("");
    if (Object.keys(errors).length) return;
    try {
      const action = modal === "add" ? "Added" : "Updated";
      if (modal === "add") await studentsApi.create({ ...form, studentName: form.studentName.trim(), course: form.course.trim() });
      else if (modal === "edit" && selected) await studentsApi.update(selected.studentId, { ...form, studentName: form.studentName.trim(), course: form.course.trim() });
      await load(); setModal(null); setSuccess(`Successfully ${action.toLowerCase()} student record.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Operation failed"); }
  };
  const removeStudent = async () => {
    if (!selected) return;
    try { await studentsApi.remove(selected.studentId); await load(); setModal(null); setSuccess("Successfully deleted student record."); setSelected(null); }
    catch (e) { setError(e instanceof Error ? e.message : "Delete failed"); }
  };

  return <>
    <PageHeader title="Student Management" description="Register, search, update, delete and manage student fines." action={<button className="primary-button" onClick={openAdd}><Plus size={18} /> Register Student</button>} />
    <div className="toolbar student-toolbar">
      <div className="search-box student-search"><Search size={18} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, ID or course..." aria-label="Search students" /></div>
      <select className="student-gender-filter" value={gender} onChange={(e) => setGender(e.target.value as "ALL" | Gender)}><option value="ALL">All Genders</option><option value="M">Male</option><option value="F">Female</option></select>
    </div>
    {success && <div className="success-message" role="status">{success}</div>}
    <div className="table-card"><div className="table-scroll"><table>
      <thead><tr><th>ID</th><th>Student Name</th><th>Age</th><th>Gender</th><th>Course</th><th>Total Fine</th><th>Outstanding</th><th>Actions</th></tr></thead>
      <tbody>{filtered.map((student) => <tr key={student.studentId}>
        <td>#{student.studentId}</td><td className="strong">{student.studentName}</td><td>{student.age}</td>
        <td><span className={`gender-badge ${normalizeGender(student.gender) === "M" ? "male" : "female"}`}>{normalizeGender(student.gender)}</span></td>
        <td>{student.course}</td><td><span className="table-value-badge neutral">{formatCurrency(student.fineAmount)}</span></td><td><span className={`table-value-badge ${student.outstandingFineAmount > 0 ? "warning" : "available-stock"}`}>{formatCurrency(student.outstandingFineAmount)}</span></td>
        <td><div className="actions"><button className="action-button" title="View Student" aria-label={`View ${student.studentName}`} onClick={() => void openView(student.studentId)}><Eye size={16} /></button><button className="action-button" title="Edit" aria-label={`Edit ${student.studentName}`} onClick={() => openEdit(student)}><Pencil size={16} /></button><button className="action-button danger" title="Delete" aria-label={`Delete ${student.studentName}`} onClick={() => { setSelected(student); setError(""); setModal("delete"); }}><Trash2 size={16} /></button></div></td>
      </tr>)}{filtered.length === 0 && <tr><td colSpan={8} className="empty">No students found.</td></tr>}</tbody>
    </table></div></div>

    <Modal open={modal === "add" || modal === "edit"} title={modal === "add" ? "Register Student" : "Update Student"} onClose={() => setModal(null)}><StudentForm form={form} setForm={setForm} error={error} fieldErrors={fieldErrors} onSave={() => void saveStudent()} onCancel={() => setModal(null)} /></Modal>
    <Modal open={modal === "view"} title="Student Details" onClose={() => setModal(null)}>
      {!viewingStudent && !error && <div className="loading">Loading student...</div>}{error && <div className="error-message" role="alert">{error}</div>}
      {viewingStudent && <div className="student-details"><div className="student-detail"><span>Student ID</span><b>:</b><strong>#{viewingStudent.studentId}</strong></div><div className="student-detail"><span>Student Name</span><b>:</b><strong>{viewingStudent.studentName}</strong></div><div className="student-detail"><span>Age</span><b>:</b><strong>{viewingStudent.age}</strong></div><div className="student-detail"><span>Gender</span><b>:</b><strong>{normalizeGender(viewingStudent.gender) === "M" ? "Male" : "Female"}</strong></div><div className="student-detail"><span>Course</span><b>:</b><strong>{viewingStudent.course}</strong></div><div className="student-detail"><span>Total Fine</span><b>:</b><strong>{formatCurrency(viewingStudent.fineAmount)}</strong></div><div className="student-detail"><span>Outstanding</span><b>:</b><strong>{formatCurrency(viewingStudent.outstandingFineAmount)}</strong></div></div>}
      <div className="modal-footer"><button className="secondary-button" onClick={() => setModal(null)}>Close</button></div>
    </Modal>
    <Modal open={modal === "delete"} title="Delete student record?" width="small" onClose={() => setModal(null)}><div className="delete-confirmation"><div className="delete-confirmation-icon" aria-hidden="true"><AlertTriangle size={21} /></div><div className="delete-confirmation-copy"><p>This will permanently remove <strong>{selected?.studentName}</strong> from the student records.</p><span>This action cannot be undone.</span></div></div>{error && <div className="error-message" role="alert">{error}</div>}<div className="modal-footer delete-confirmation-footer"><button className="secondary-button" onClick={() => setModal(null)}>Cancel</button><button className="danger-button" onClick={() => void removeStudent()}><Trash2 size={16} /> Delete record</button></div></Modal>
  </>;
}

function StudentForm({ form, setForm, error, fieldErrors, onSave, onCancel }: { form: StudentInput; setForm: React.Dispatch<React.SetStateAction<StudentInput>>; error: string; fieldErrors: Record<string, string>; onSave: () => void; onCancel: () => void }) {
  return <><div className="form-grid">
    <div className="form-field full"><label>Student Name</label><input className={fieldErrors.studentName ? "input-error" : ""} aria-invalid={Boolean(fieldErrors.studentName)} value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} />{fieldErrors.studentName && <span className="field-error">{fieldErrors.studentName}</span>}</div>
    <div className="form-field"><label>Age</label><input className={fieldErrors.age ? "input-error" : ""} aria-invalid={Boolean(fieldErrors.age)} type="number" min="1" value={form.age || ""} onChange={(e) => setForm({ ...form, age: Number(e.target.value) })} />{fieldErrors.age && <span className="field-error">{fieldErrors.age}</span>}</div>
    <div className="form-field"><label>Gender</label><select className={fieldErrors.gender ? "input-error" : ""} aria-invalid={Boolean(fieldErrors.gender)} value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}><option value="" disabled>Select gender</option><option value="M">Male (M)</option><option value="F">Female (F)</option></select>{fieldErrors.gender && <span className="field-error">{fieldErrors.gender}</span>}</div>
    <div className="form-field full"><label>Course</label><input className={fieldErrors.course ? "input-error" : ""} aria-invalid={Boolean(fieldErrors.course)} value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} />{fieldErrors.course && <span className="field-error">{fieldErrors.course}</span>}</div>
  </div>{error && <div className="error-message" role="alert">{error}</div>}<div className="modal-footer"><button className="secondary-button" onClick={onCancel}>Cancel</button><button className="primary-button" onClick={onSave}>Save Student</button></div></>;
}
