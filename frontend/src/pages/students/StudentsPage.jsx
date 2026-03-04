import { useEffect, useState } from "react";
import api from "../../api/client.js";
import SectionHeader from "../../components/SectionHeader.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { ROLES } from "../../data/nav.js";

const defaultStudent = {
  name: "",
  phone: "",
  email: "",
  course: "",
  batch: "",
  joinedAt: "",
  courseEndDate: "",
  feesTotal: "",
  feesPaid: "",
  progressNotes: ""
};

const defaultSchedule = {
  course: "",
  batch: "",
  classDate: "",
  startTime: "",
  endTime: "",
  topic: "",
  trainer: "",
  notes: ""
};

const StudentsPage = () => {
  const { user } = useAuth();
  const canManageStudents = user?.role === ROLES.ADMIN || user?.role === ROLES.STAFF;
  const [courses, setCourses] = useState([]);
  const [students, setStudents] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [form, setForm] = useState(defaultStudent);
  const [scheduleForm, setScheduleForm] = useState(defaultSchedule);
  const [attendance, setAttendance] = useState({ student: "", date: "", status: "present", notes: "" });
  const [attendanceSummary, setAttendanceSummary] = useState({ total: 0, present: 0, absent: 0 });
  const [installmentDrafts, setInstallmentDrafts] = useState({});
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const clearMessages = () => {
    setFeedback("");
    setError("");
  };

  const load = async () => {
    try {
      const [{ data: courseRows }, { data: studentRows }, { data: summary }, { data: scheduleRows }] =
        await Promise.all([
          api.get("/courses"),
          api.get("/students"),
          api.get("/attendance/report/summary"),
          api.get("/schedules")
        ]);
      setCourses(courseRows);
      setStudents(studentRows);
      setAttendanceSummary(summary);
      setSchedules(scheduleRows);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load student module data.");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const saveStudent = async (event) => {
    event.preventDefault();
    if (!canManageStudents) return;
    clearMessages();
    try {
      await api.post("/students", {
        ...form,
        feesTotal: Number(form.feesTotal || 0),
        feesPaid: Number(form.feesPaid || 0)
      });
      setForm(defaultStudent);
      setFeedback("Student saved successfully.");
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save student.");
    }
  };

  const markAttendance = async (event) => {
    event.preventDefault();
    if (!canManageStudents) return;
    clearMessages();
    try {
      await api.post("/attendance/mark", attendance);
      setAttendance({ student: "", date: "", status: "present", notes: "" });
      setFeedback("Attendance updated.");
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to mark attendance.");
    }
  };

  const addInstallment = async (studentId) => {
    if (!canManageStudents) return;
    clearMessages();
    const rawAmount = installmentDrafts[studentId];
    const amount = Number(rawAmount || 0);
    if (!amount || amount <= 0) {
      setError("Enter a valid installment amount.");
      return;
    }
    try {
      await api.post(`/students/${studentId}/installment`, { amount });
      setInstallmentDrafts((prev) => ({ ...prev, [studentId]: "" }));
      setFeedback("Installment added.");
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to add installment.");
    }
  };

  const generateCertificate = async (studentId, studentName) => {
    clearMessages();
    try {
      const response = await api.get(`/students/${studentId}/certificate/pdf`, {
        responseType: "blob"
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `certificate-${studentName?.replace(/\s+/g, "-").toLowerCase() || "student"}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setFeedback("Certificate downloaded.");
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to generate certificate.");
    }
  };

  const saveSchedule = async (event) => {
    event.preventDefault();
    if (!canManageStudents) return;
    clearMessages();
    try {
      await api.post("/schedules", scheduleForm);
      setScheduleForm(defaultSchedule);
      setFeedback("Schedule added.");
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save schedule.");
    }
  };

  const deleteSchedule = async (id) => {
    if (!canManageStudents) return;
    clearMessages();
    try {
      await api.delete(`/schedules/${id}`);
      setFeedback("Schedule deleted.");
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete schedule.");
    }
  };

  return (
    <section className="page">
      <SectionHeader
        title="Class / Student Management"
        subtitle="Admissions, fees installments, attendance tracking, progress notes and certificates."
      />
      {error ? <article className="panel error-text">{error}</article> : null}
      {feedback ? <article className="panel info-text">{feedback}</article> : null}

      <div className="card-grid stats">
        <article className="stat-card">
          <p className="stat-title">Total Attendance</p>
          <h3 className="stat-value">{attendanceSummary.total}</h3>
        </article>
        <article className="stat-card">
          <p className="stat-title">Present</p>
          <h3 className="stat-value">{attendanceSummary.present}</h3>
        </article>
        <article className="stat-card">
          <p className="stat-title">Absent</p>
          <h3 className="stat-value">{attendanceSummary.absent}</h3>
        </article>
      </div>

      <article className="panel">
        <h3>Course Levels & Module Instructions</h3>
        <div className="list">
          {courses.map((course) => (
            <div className="list-row" key={`course-module-${course._id}`}>
              <div>
                <strong>
                  {course.name} ({course.level || "beginner"}) - {course.durationWeeks} weeks - INR {course.fee}
                </strong>
                <small>{course.description || "No description provided."}</small>
                <div className="inline-actions">
                  {(course.syllabusModules || []).map((module, index) => (
                    <span key={`${course._id}-module-${index}`} className="muted">
                      {index + 1}. {module}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </article>

      {canManageStudents ? (
        <div className="card-grid two-col">
          <article className="panel">
            <h3>Add Student</h3>
            <form className="form-grid" onSubmit={saveStudent}>
              <label>
                Name
                <input required value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))} />
              </label>
              <label>
                Phone
                <input required value={form.phone} onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))} />
              </label>
              <label>
                Email
                <input value={form.email} onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))} />
              </label>
              <label>
                Course
                <select required value={form.course} onChange={(e) => setForm((prev) => ({ ...prev, course: e.target.value }))}>
                  <option value="">Select course</option>
                  {courses.map((course) => (
                    <option key={course._id} value={course._id}>
                      {course.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Batch
                <input value={form.batch} onChange={(e) => setForm((prev) => ({ ...prev, batch: e.target.value }))} />
              </label>
              <label>
                Joined Date
                <input type="date" value={form.joinedAt} onChange={(e) => setForm((prev) => ({ ...prev, joinedAt: e.target.value }))} />
              </label>
              <label>
                Course End Date
                <input
                  type="date"
                  value={form.courseEndDate}
                  onChange={(e) => setForm((prev) => ({ ...prev, courseEndDate: e.target.value }))}
                />
              </label>
              <label>
                Fees Total
                <input
                  type="number"
                  value={form.feesTotal}
                  onChange={(e) => setForm((prev) => ({ ...prev, feesTotal: e.target.value }))}
                />
              </label>
              <label>
                Fees Paid
                <input
                  type="number"
                  value={form.feesPaid}
                  onChange={(e) => setForm((prev) => ({ ...prev, feesPaid: e.target.value }))}
                />
              </label>
              <label>
                Progress Notes
                <textarea
                  value={form.progressNotes}
                  onChange={(e) => setForm((prev) => ({ ...prev, progressNotes: e.target.value }))}
                />
              </label>
              <button className="btn btn-primary" type="submit">
                Save Student
              </button>
            </form>
          </article>

          <article className="panel">
            <h3>Mark Attendance</h3>
            <form className="form-grid compact" onSubmit={markAttendance}>
              <label>
                Student
                <select
                  required
                  value={attendance.student}
                  onChange={(event) => setAttendance((prev) => ({ ...prev, student: event.target.value }))}
                >
                  <option value="">Choose student</option>
                  {students.map((student) => (
                    <option key={student._id} value={student._id}>
                      {student.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Date
                <input
                  type="date"
                  value={attendance.date}
                  onChange={(event) => setAttendance((prev) => ({ ...prev, date: event.target.value }))}
                />
              </label>
              <label>
                Status
                <select
                  value={attendance.status}
                  onChange={(event) => setAttendance((prev) => ({ ...prev, status: event.target.value }))}
                >
                  <option value="present">present</option>
                  <option value="absent">absent</option>
                </select>
              </label>
              <label>
                Notes
                <textarea
                  value={attendance.notes}
                  onChange={(event) => setAttendance((prev) => ({ ...prev, notes: event.target.value }))}
                />
              </label>
              <button className="btn btn-primary" type="submit">
                Mark Attendance
              </button>
            </form>
          </article>
        </div>
      ) : null}

      <div className="card-grid two-col">
        <article className="panel">
          <h3>Batch Scheduling / Class Calendar</h3>
          {canManageStudents ? (
            <form className="form-grid compact" onSubmit={saveSchedule}>
              <label>
                Course
                <select
                  required
                  value={scheduleForm.course}
                  onChange={(event) => setScheduleForm((prev) => ({ ...prev, course: event.target.value }))}
                >
                  <option value="">Select course</option>
                  {courses.map((course) => (
                    <option key={course._id} value={course._id}>
                      {course.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Batch
                <input
                  required
                  value={scheduleForm.batch}
                  onChange={(event) => setScheduleForm((prev) => ({ ...prev, batch: event.target.value }))}
                />
              </label>
              <label>
                Class Date
                <input
                  required
                  type="date"
                  value={scheduleForm.classDate}
                  onChange={(event) => setScheduleForm((prev) => ({ ...prev, classDate: event.target.value }))}
                />
              </label>
              <label>
                Start Time
                <input
                  required
                  type="time"
                  value={scheduleForm.startTime}
                  onChange={(event) => setScheduleForm((prev) => ({ ...prev, startTime: event.target.value }))}
                />
              </label>
              <label>
                End Time
                <input
                  required
                  type="time"
                  value={scheduleForm.endTime}
                  onChange={(event) => setScheduleForm((prev) => ({ ...prev, endTime: event.target.value }))}
                />
              </label>
              <label>
                Topic
                <input
                  required
                  value={scheduleForm.topic}
                  onChange={(event) => setScheduleForm((prev) => ({ ...prev, topic: event.target.value }))}
                />
              </label>
              <label>
                Trainer
                <input
                  value={scheduleForm.trainer}
                  onChange={(event) => setScheduleForm((prev) => ({ ...prev, trainer: event.target.value }))}
                />
              </label>
              <label>
                Notes
                <textarea
                  value={scheduleForm.notes}
                  onChange={(event) => setScheduleForm((prev) => ({ ...prev, notes: event.target.value }))}
                />
              </label>
              <button className="btn btn-primary" type="submit">
                Add Schedule
              </button>
            </form>
          ) : (
            <p className="muted">Read-only schedule view for students.</p>
          )}
        </article>

        <article className="panel">
          <h3>Class Calendar View</h3>
          <div className="list">
            {schedules.map((schedule) => (
              <div className="list-row" key={schedule._id}>
                <div>
                  <strong>
                    {new Date(schedule.classDate).toLocaleDateString()} - {schedule.topic}
                  </strong>
                  <small>
                    {schedule.course?.name} | Batch {schedule.batch} | {schedule.startTime} - {schedule.endTime} |{" "}
                    {schedule.trainer || "Trainer TBD"}
                  </small>
                </div>
                {canManageStudents ? (
                  <button className="btn btn-danger" type="button" onClick={() => deleteSchedule(schedule._id)}>
                    Delete
                  </button>
                ) : null}
              </div>
            ))}
            {!schedules.length ? <p className="muted">No schedules added yet.</p> : null}
          </div>
        </article>
      </div>

      <article className="panel">
        <h3>Students Table</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Course</th>
                <th>Batch</th>
                <th>Fees</th>
                <th>Pending</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => {
                const pending = Math.max((student.feesTotal || 0) - (student.feesPaid || 0), 0);
                return (
                  <tr key={student._id}>
                    <td>{student.name}</td>
                    <td>{student.course?.name}</td>
                    <td>{student.batch || "-"}</td>
                    <td>
                      INR {student.feesPaid} / {student.feesTotal}
                    </td>
                    <td>INR {pending}</td>
                    <td>
                      <div className="row-actions">
                        {canManageStudents ? (
                          <>
                            <input
                              type="number"
                              placeholder="Amount"
                              value={installmentDrafts[student._id] || ""}
                              onChange={(event) =>
                                setInstallmentDrafts((prev) => ({
                                  ...prev,
                                  [student._id]: event.target.value
                                }))
                              }
                              style={{ width: "110px" }}
                            />
                            <button className="btn" onClick={() => addInstallment(student._id)} type="button">
                              Installment
                            </button>
                          </>
                        ) : null}
                        <button
                          className="btn"
                          onClick={() => generateCertificate(student._id, student.name)}
                          type="button"
                        >
                          Certificate
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
};

export default StudentsPage;
