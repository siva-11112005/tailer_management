import { useEffect, useState } from "react";
import api from "../../api/client.js";
import SectionHeader from "../../components/SectionHeader.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { ROLES, STUDENT_MODULE_OPTIONS } from "../../data/nav.js";

const defaultCreateForm = {
  name: "",
  email: "",
  phone: "",
  password: "",
  role: ROLES.CUSTOMER,
  assignedModules: []
};

const COURSE_LEVEL_OPTIONS = ["beginner", "intermediate", "advanced", "expert"];

const defaultCourseForm = {
  name: "",
  level: "beginner",
  durationWeeks: "8",
  fee: "",
  description: "",
  syllabusModulesText: "",
  active: true
};

const defaultWebsiteForm = {
  studioName: "",
  adminPhone: "",
  whatsappNumber: "",
  hours: "",
  address: "",
  mapEmbedUrl: ""
};

const SettingsPage = () => {
  const { user, refreshUser } = useAuth();
  const isAdmin = user?.role === ROLES.ADMIN;
  const isStaff = user?.role === ROLES.STAFF;

  const [users, setUsers] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [passwordDrafts, setPasswordDrafts] = useState({});
  const [createForm, setCreateForm] = useState(defaultCreateForm);
  const [courses, setCourses] = useState([]);
  const [courseDrafts, setCourseDrafts] = useState({});
  const [courseForm, setCourseForm] = useState(defaultCourseForm);
  const [websiteForm, setWebsiteForm] = useState(defaultWebsiteForm);

  const [profileForm, setProfileForm] = useState({ phone: "" });
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: ""
  });
  const [otpForm, setOtpForm] = useState({
    otp: "",
    newPassword: "",
    confirmPassword: ""
  });

  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const applyError = (err, fallback) => setError(err?.response?.data?.message || fallback);

  const splitModules = (value) =>
    String(value || "")
      .split(/\r?\n|,/)
      .map((entry) => entry.trim())
      .filter(Boolean);

  const courseToDraft = (course) => ({
    name: course.name || "",
    level: course.level || "beginner",
    durationWeeks: String(course.durationWeeks ?? ""),
    fee: String(course.fee ?? ""),
    description: course.description || "",
    syllabusModulesText: Array.isArray(course.syllabusModules)
      ? course.syllabusModules.join("\n")
      : "",
    active: course.active !== false
  });

  const toCoursePayload = (draft) => ({
    name: String(draft.name || "").trim(),
    level: COURSE_LEVEL_OPTIONS.includes(String(draft.level || "").toLowerCase())
      ? String(draft.level).toLowerCase()
      : "beginner",
    durationWeeks: Number(draft.durationWeeks || 0),
    fee: Number(draft.fee || 0),
    description: String(draft.description || "").trim(),
    syllabusModules: splitModules(draft.syllabusModulesText),
    active: Boolean(draft.active)
  });

  const loadUsers = async () => {
    if (!isAdmin && !isStaff) return;
    const { data } = await api.get("/users");
    setUsers(data);

    const nextDrafts = {};
    data.forEach((entry) => {
      nextDrafts[entry._id] = {
        name: entry.name || "",
        email: entry.email || "",
        phone: entry.phone || "",
        role: entry.role || ROLES.CUSTOMER,
        isActive: Boolean(entry.isActive),
        assignedModules: Array.isArray(entry.assignedModules) ? entry.assignedModules : []
      };
    });
    setDrafts(nextDrafts);
  };

  const loadCourses = async () => {
    if (!isAdmin) return;
    const { data } = await api.get("/courses");
    const rows = Array.isArray(data) ? data : [];
    setCourses(rows);

    const nextDrafts = {};
    rows.forEach((course) => {
      nextDrafts[course._id] = courseToDraft(course);
    });
    setCourseDrafts(nextDrafts);
  };

  const loadWebsiteSettings = async () => {
    if (!isAdmin) return;
    const { data } = await api.get("/website/settings");
    setWebsiteForm({
      studioName: data?.studioName || "",
      adminPhone: data?.adminPhone || "",
      whatsappNumber: data?.whatsappNumber || "",
      hours: data?.hours || "",
      address: data?.address || "",
      mapEmbedUrl: data?.mapEmbedUrl || ""
    });
  };

  useEffect(() => {
    setProfileForm({ phone: user?.phone || "" });
  }, [user?.phone]);

  useEffect(() => {
    loadUsers();
    loadCourses();
    loadWebsiteSettings();
  }, [isAdmin, isStaff]);

  const clearMessages = () => {
    setError("");
    setFeedback("");
  };

  const updateDraft = (userId, patch) => {
    setDrafts((prev) => ({
      ...prev,
      [userId]: { ...(prev[userId] || {}), ...patch }
    }));
  };

  const updateCourseDraft = (courseId, patch) => {
    setCourseDrafts((prev) => ({
      ...prev,
      [courseId]: { ...(prev[courseId] || {}), ...patch }
    }));
  };

  const toggleModule = (userId, key) => {
    const current = new Set(drafts[userId]?.assignedModules || []);
    if (current.has(key)) current.delete(key);
    else current.add(key);
    updateDraft(userId, { assignedModules: Array.from(current) });
  };

  const createUser = async (event) => {
    event.preventDefault();
    clearMessages();
    try {
      await api.post("/users", createForm);
      setCreateForm(defaultCreateForm);
      await loadUsers();
      setFeedback("User created successfully.");
    } catch (err) {
      applyError(err, "Unable to create user.");
    }
  };

  const saveUserAccess = async (entry) => {
    clearMessages();
    const draft = drafts[entry._id];
    try {
      await api.patch(`/users/${entry._id}/student-support`, {
        name: draft.name,
        email: draft.email,
        phone: draft.phone,
        role: draft.role,
        isActive: draft.isActive,
        assignedModules: draft.assignedModules
      });
      await loadUsers();
      setFeedback(`Access updated for ${entry.name}.`);
    } catch (err) {
      applyError(err, "Unable to update access.");
    }
  };

  const resetUserPassword = async (entry) => {
    clearMessages();
    const newPassword = String(passwordDrafts[entry._id] || "");
    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    try {
      await api.post(`/users/${entry._id}/student-password`, { newPassword });
      setPasswordDrafts((prev) => ({ ...prev, [entry._id]: "" }));
      setFeedback(`Password reset completed for ${entry.name}.`);
    } catch (err) {
      applyError(err, "Unable to reset password.");
    }
  };

  const updateMobile = async (event) => {
    event.preventDefault();
    clearMessages();
    try {
      await api.patch("/auth/profile/mobile", { phone: profileForm.phone });
      await refreshUser();
      setFeedback("Mobile number updated.");
    } catch (err) {
      applyError(err, "Unable to update mobile number.");
    }
  };

  const changePasswordWithOld = async (event) => {
    event.preventDefault();
    clearMessages();

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    try {
      await api.post("/auth/profile/change-password", {
        oldPassword: passwordForm.oldPassword,
        newPassword: passwordForm.newPassword
      });
      setPasswordForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
      setFeedback("Password changed successfully.");
    } catch (err) {
      applyError(err, "Unable to change password.");
    }
  };

  const sendOtp = async () => {
    clearMessages();
    try {
      const { data } = await api.post("/auth/profile/password-otp/send", {
        phone: profileForm.phone
      });
      await refreshUser();
      setFeedback(data.otp ? `OTP generated: ${data.otp}` : data.message || "OTP sent.");
    } catch (err) {
      applyError(err, "Unable to send OTP.");
    }
  };

  const changePasswordWithOtp = async (event) => {
    event.preventDefault();
    clearMessages();

    if (otpForm.newPassword !== otpForm.confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    try {
      const { data } = await api.post("/auth/profile/password-otp/verify", {
        otp: otpForm.otp,
        newPassword: otpForm.newPassword
      });
      if (data?.token) {
        localStorage.setItem("tailor_token", data.token);
      }
      setOtpForm({ otp: "", newPassword: "", confirmPassword: "" });
      setFeedback("Password changed successfully using OTP.");
    } catch (err) {
      applyError(err, "Unable to verify OTP.");
    }
  };

  const createCourse = async (event) => {
    event.preventDefault();
    clearMessages();

    const payload = toCoursePayload(courseForm);
    if (!payload.name) {
      setError("Course name is required.");
      return;
    }

    try {
      await api.post("/courses", payload);
      setCourseForm(defaultCourseForm);
      await loadCourses();
      setFeedback(`Course ${payload.name} created.`);
    } catch (err) {
      applyError(err, "Unable to create course.");
    }
  };

  const saveCourse = async (courseId) => {
    clearMessages();
    const draft = courseDrafts[courseId];
    if (!draft) return;

    const payload = toCoursePayload(draft);
    if (!payload.name) {
      setError("Course name is required.");
      return;
    }

    try {
      await api.put(`/courses/${courseId}`, payload);
      await loadCourses();
      setFeedback(`Course ${payload.name} updated.`);
    } catch (err) {
      applyError(err, "Unable to update course.");
    }
  };

  const saveWebsiteSettings = async (event) => {
    event.preventDefault();
    clearMessages();
    try {
      await api.put("/website/settings", websiteForm);
      setFeedback("Website business profile updated.");
    } catch (err) {
      applyError(err, "Unable to update website profile.");
    }
  };

  return (
    <section className="page">
      <SectionHeader
        title="Settings & Access"
        subtitle="Profile update, password tools, and role/module access control."
      />

      {error ? <article className="panel error-text">{error}</article> : null}
      {feedback ? <article className="panel info-text">{feedback}</article> : null}

      <div className="card-grid two-col">
        <article className="panel">
          <h3>Profile - Mobile Number</h3>
          <form className="form-grid" onSubmit={updateMobile}>
            <label>
              Mobile Number
              <input
                required
                value={profileForm.phone}
                onChange={(event) => setProfileForm((prev) => ({ ...prev, phone: event.target.value }))}
              />
            </label>
            <button className="btn btn-primary" type="submit">
              Update Mobile
            </button>
          </form>
        </article>

        <article className="panel">
          <h3>Change Password (Old Password)</h3>
          <form className="form-grid" onSubmit={changePasswordWithOld}>
            <label>
              Old Password
              <input
                required
                type="password"
                value={passwordForm.oldPassword}
                onChange={(event) => setPasswordForm((prev) => ({ ...prev, oldPassword: event.target.value }))}
              />
            </label>
            <label>
              New Password
              <input
                required
                type="password"
                value={passwordForm.newPassword}
                onChange={(event) => setPasswordForm((prev) => ({ ...prev, newPassword: event.target.value }))}
              />
            </label>
            <label>
              Confirm New Password
              <input
                required
                type="password"
                value={passwordForm.confirmPassword}
                onChange={(event) => setPasswordForm((prev) => ({ ...prev, confirmPassword: event.target.value }))}
              />
            </label>
            <button className="btn btn-primary" type="submit">
              Change Password
            </button>
          </form>
        </article>

        <article className="panel">
          <h3>Change Password via SMS OTP</h3>
          <div className="inline-actions">
            <button className="btn" type="button" onClick={sendOtp}>
              Send OTP to Mobile
            </button>
          </div>
          <form className="form-grid" onSubmit={changePasswordWithOtp}>
            <label>
              OTP Code
              <input
                required
                value={otpForm.otp}
                onChange={(event) => setOtpForm((prev) => ({ ...prev, otp: event.target.value }))}
              />
            </label>
            <label>
              New Password
              <input
                required
                type="password"
                value={otpForm.newPassword}
                onChange={(event) => setOtpForm((prev) => ({ ...prev, newPassword: event.target.value }))}
              />
            </label>
            <label>
              Confirm New Password
              <input
                required
                type="password"
                value={otpForm.confirmPassword}
                onChange={(event) => setOtpForm((prev) => ({ ...prev, confirmPassword: event.target.value }))}
              />
            </label>
            <button className="btn btn-primary" type="submit">
              Reset with OTP
            </button>
          </form>
        </article>
      </div>

      {isAdmin ? (
        <>
          <div className="card-grid two-col">
            <article className="panel">
              <h3>Website Business Profile</h3>
              <form className="form-grid" onSubmit={saveWebsiteSettings}>
                <label>
                  Studio Name
                  <input
                    value={websiteForm.studioName}
                    onChange={(event) =>
                      setWebsiteForm((prev) => ({ ...prev, studioName: event.target.value }))
                    }
                  />
                </label>
                <label>
                  Admin Phone
                  <input
                    value={websiteForm.adminPhone}
                    onChange={(event) =>
                      setWebsiteForm((prev) => ({ ...prev, adminPhone: event.target.value }))
                    }
                  />
                </label>
                <label>
                  WhatsApp Number
                  <input
                    value={websiteForm.whatsappNumber}
                    onChange={(event) =>
                      setWebsiteForm((prev) => ({ ...prev, whatsappNumber: event.target.value }))
                    }
                  />
                </label>
                <label>
                  Working Hours
                  <input
                    value={websiteForm.hours}
                    onChange={(event) => setWebsiteForm((prev) => ({ ...prev, hours: event.target.value }))}
                  />
                </label>
                <label>
                  Address
                  <textarea
                    rows={2}
                    value={websiteForm.address}
                    onChange={(event) =>
                      setWebsiteForm((prev) => ({ ...prev, address: event.target.value }))
                    }
                  />
                </label>
                <label>
                  Google Map Embed URL
                  <input
                    type="url"
                    value={websiteForm.mapEmbedUrl}
                    onChange={(event) =>
                      setWebsiteForm((prev) => ({ ...prev, mapEmbedUrl: event.target.value }))
                    }
                  />
                </label>
                <button className="btn btn-primary" type="submit">
                  Save Website Profile
                </button>
              </form>
            </article>
          </div>

          <div className="card-grid two-col">
            <article className="panel">
              <h3>Create Customer / Student / Staff</h3>
              <form className="form-grid" onSubmit={createUser}>
                <label>
                  Name
                  <input
                    required
                    value={createForm.name}
                    onChange={(event) => setCreateForm((prev) => ({ ...prev, name: event.target.value }))}
                  />
                </label>
                <label>
                  Email
                  <input
                    required
                    type="email"
                    value={createForm.email}
                    onChange={(event) => setCreateForm((prev) => ({ ...prev, email: event.target.value }))}
                  />
                </label>
                <label>
                  Mobile
                  <input
                    value={createForm.phone}
                    onChange={(event) => setCreateForm((prev) => ({ ...prev, phone: event.target.value }))}
                  />
                </label>
                <label>
                  Password
                  <input
                    required
                    type="password"
                    value={createForm.password}
                    onChange={(event) => setCreateForm((prev) => ({ ...prev, password: event.target.value }))}
                  />
                </label>
                <label>
                  Role
                  <select
                    value={createForm.role}
                    onChange={(event) => setCreateForm((prev) => ({ ...prev, role: event.target.value }))}
                  >
                    <option value={ROLES.CUSTOMER}>customer</option>
                    <option value={ROLES.STUDENT}>student</option>
                    <option value={ROLES.STAFF}>staff</option>
                  </select>
                </label>
                {createForm.role === ROLES.STUDENT ? (
                  <label>
                    Student Modules
                    <div className="inline-actions">
                      {STUDENT_MODULE_OPTIONS.map((module) => (
                        <button
                          key={module.key}
                          type="button"
                          className="btn"
                          onClick={() => {
                            const active = new Set(createForm.assignedModules || []);
                            if (active.has(module.key)) active.delete(module.key);
                            else active.add(module.key);
                            setCreateForm((prev) => ({ ...prev, assignedModules: Array.from(active) }));
                          }}
                        >
                          {(createForm.assignedModules || []).includes(module.key)
                            ? `[x] ${module.label}`
                            : module.label}
                        </button>
                      ))}
                    </div>
                  </label>
                ) : null}
                <button className="btn btn-primary" type="submit">
                  Create User
                </button>
              </form>
            </article>

            <article className="panel">
              <h3>User Access List</h3>
              <div className="list">
                {users.map((member) => {
                  const draft = drafts[member._id] || {};
                  return (
                    <div className="list-row" key={member._id}>
                      <div>
                        <strong>{member.name}</strong>
                        <small>
                          {member.email} | {member.phone || "-"} | {member.role}
                        </small>
                      </div>
                      {member.isOwner ? (
                        <small>Owner Admin (Locked)</small>
                      ) : (
                        <div className="inline-actions">
                          <select
                            value={draft.role || member.role}
                            onChange={(event) => updateDraft(member._id, { role: event.target.value })}
                          >
                            <option value={ROLES.CUSTOMER}>customer</option>
                            <option value={ROLES.STUDENT}>student</option>
                            <option value={ROLES.STAFF}>staff</option>
                          </select>
                          <button
                            className="btn"
                            type="button"
                            onClick={() => updateDraft(member._id, { isActive: !draft.isActive })}
                          >
                            {draft.isActive ? "Disable" : "Enable"}
                          </button>
                          <button className="btn btn-primary" type="button" onClick={() => saveUserAccess(member)}>
                            Save
                          </button>
                          <input
                            type="password"
                            placeholder="New password"
                            value={passwordDrafts[member._id] || ""}
                            onChange={(event) =>
                              setPasswordDrafts((prev) => ({ ...prev, [member._id]: event.target.value }))
                            }
                          />
                          <button className="btn" type="button" onClick={() => resetUserPassword(member)}>
                            Reset Password
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="list">
                {users
                  .filter((entry) => (drafts[entry._id]?.role || entry.role) === ROLES.STUDENT)
                  .map((entry) => (
                    <div className="list-row" key={`${entry._id}-modules`}>
                      <div>
                        <strong>{entry.name} - Student Modules</strong>
                        <small>Select study modules and save.</small>
                      </div>
                      <div className="inline-actions">
                        {STUDENT_MODULE_OPTIONS.map((module) => (
                          <button
                            key={`${entry._id}-${module.key}`}
                            type="button"
                            className="btn"
                            onClick={() => toggleModule(entry._id, module.key)}
                          >
                            {(drafts[entry._id]?.assignedModules || []).includes(module.key)
                              ? `[x] ${module.label}`
                              : module.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            </article>
          </div>

          <div className="card-grid two-col">
            <article className="panel">
              <h3>Course Catalog - Add Course</h3>
              <form className="form-grid" onSubmit={createCourse}>
                <label>
                  Course Name
                  <input
                    required
                    value={courseForm.name}
                    onChange={(event) => setCourseForm((prev) => ({ ...prev, name: event.target.value }))}
                  />
                </label>
                <label>
                  Level
                  <select
                    value={courseForm.level}
                    onChange={(event) => setCourseForm((prev) => ({ ...prev, level: event.target.value }))}
                  >
                    {COURSE_LEVEL_OPTIONS.map((level) => (
                      <option key={level} value={level}>
                        {level}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Duration (weeks)
                  <input
                    type="number"
                    min="1"
                    value={courseForm.durationWeeks}
                    onChange={(event) =>
                      setCourseForm((prev) => ({ ...prev, durationWeeks: event.target.value }))
                    }
                  />
                </label>
                <label>
                  Fee
                  <input
                    type="number"
                    min="0"
                    value={courseForm.fee}
                    onChange={(event) => setCourseForm((prev) => ({ ...prev, fee: event.target.value }))}
                  />
                </label>
                <label>
                  Description
                  <textarea
                    rows={3}
                    value={courseForm.description}
                    onChange={(event) =>
                      setCourseForm((prev) => ({ ...prev, description: event.target.value }))
                    }
                  />
                </label>
                <label>
                  Modules (one per line)
                  <textarea
                    rows={5}
                    value={courseForm.syllabusModulesText}
                    onChange={(event) =>
                      setCourseForm((prev) => ({ ...prev, syllabusModulesText: event.target.value }))
                    }
                  />
                </label>
                <button className="btn btn-primary" type="submit">
                  Create Course
                </button>
              </form>
            </article>

            <article className="panel">
              <h3>Course Catalog - Edit Course</h3>
              <div className="list">
                {courses.map((course) => {
                  const draft = courseDrafts[course._id] || courseToDraft(course);
                  return (
                    <div className="list-row" key={`course-${course._id}`}>
                      <div className="form-grid">
                        <strong>{course.name}</strong>
                        <label>
                          Course Name
                          <input
                            value={draft.name}
                            onChange={(event) =>
                              updateCourseDraft(course._id, { name: event.target.value })
                            }
                          />
                        </label>
                        <label>
                          Level
                          <select
                            value={draft.level}
                            onChange={(event) =>
                              updateCourseDraft(course._id, { level: event.target.value })
                            }
                          >
                            {COURSE_LEVEL_OPTIONS.map((level) => (
                              <option key={`${course._id}-${level}`} value={level}>
                                {level}
                              </option>
                            ))}
                          </select>
                        </label>
                        <div className="inline-actions">
                          <label>
                            Duration
                            <input
                              type="number"
                              min="1"
                              value={draft.durationWeeks}
                              onChange={(event) =>
                                updateCourseDraft(course._id, { durationWeeks: event.target.value })
                              }
                            />
                          </label>
                          <label>
                            Fee
                            <input
                              type="number"
                              min="0"
                              value={draft.fee}
                              onChange={(event) =>
                                updateCourseDraft(course._id, { fee: event.target.value })
                              }
                            />
                          </label>
                        </div>
                        <label>
                          Description
                          <textarea
                            rows={2}
                            value={draft.description}
                            onChange={(event) =>
                              updateCourseDraft(course._id, { description: event.target.value })
                            }
                          />
                        </label>
                        <label>
                          Modules (one per line)
                          <textarea
                            rows={4}
                            value={draft.syllabusModulesText}
                            onChange={(event) =>
                              updateCourseDraft(course._id, {
                                syllabusModulesText: event.target.value
                              })
                            }
                          />
                        </label>
                        <div className="inline-actions">
                          <button
                            className="btn"
                            type="button"
                            onClick={() =>
                              updateCourseDraft(course._id, { active: !Boolean(draft.active) })
                            }
                          >
                            {draft.active ? "Set Inactive" : "Set Active"}
                          </button>
                          <button
                            className="btn btn-primary"
                            type="button"
                            onClick={() => saveCourse(course._id)}
                          >
                            Save Course
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {!courses.length ? <p className="muted">No courses available.</p> : null}
              </div>
            </article>
          </div>
        </>
      ) : null}

      {isStaff ? (
        <div className="card-grid two-col">
          <article className="panel">
            <h3>Student Support Desk</h3>
            <div className="list">
              {users.map((entry) => {
                const draft = drafts[entry._id] || {};
                return (
                  <div className="list-row" key={`support-${entry._id}`}>
                    <div>
                      <strong>{entry.name}</strong>
                      <small>{entry.email} | {entry.phone || "-"} | {entry.role}</small>
                    </div>
                    <div className="form-grid">
                      <input
                        placeholder="Student name"
                        value={draft.name || ""}
                        onChange={(event) => updateDraft(entry._id, { name: event.target.value })}
                      />
                      <input
                        placeholder="Student email"
                        value={draft.email || ""}
                        onChange={(event) => updateDraft(entry._id, { email: event.target.value })}
                      />
                      <input
                        placeholder="Student mobile"
                        value={draft.phone || ""}
                        onChange={(event) => updateDraft(entry._id, { phone: event.target.value })}
                      />
                      <div className="inline-actions">
                        {STUDENT_MODULE_OPTIONS.map((module) => (
                          <button
                            key={`staff-${entry._id}-${module.key}`}
                            type="button"
                            className="btn"
                            onClick={() => toggleModule(entry._id, module.key)}
                          >
                            {(draft.assignedModules || []).includes(module.key)
                              ? `[x] ${module.label}`
                              : module.label}
                          </button>
                        ))}
                      </div>
                      <div className="inline-actions">
                        <button
                          className="btn"
                          type="button"
                          onClick={() => updateDraft(entry._id, { isActive: !draft.isActive })}
                        >
                          {draft.isActive ? "Disable" : "Enable"}
                        </button>
                        <button className="btn btn-primary" type="button" onClick={() => saveUserAccess(entry)}>
                          Save Student
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </article>

          <article className="panel">
            <h3>Student Password Help</h3>
            <div className="list">
              {users.map((entry) => (
                <div className="list-row" key={`pwd-${entry._id}`}>
                  <div>
                    <strong>{entry.name}</strong>
                    <small>{entry.email}</small>
                  </div>
                  <div className="inline-actions">
                    <input
                      type="password"
                      placeholder="New password"
                      value={passwordDrafts[entry._id] || ""}
                      onChange={(event) =>
                        setPasswordDrafts((prev) => ({ ...prev, [entry._id]: event.target.value }))
                      }
                    />
                    <button className="btn btn-primary" type="button" onClick={() => resetUserPassword(entry)}>
                      Reset Password
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </article>
        </div>
      ) : null}
    </section>
  );
};

export default SettingsPage;
