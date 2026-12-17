import React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { tasksApi } from "./api.js";

const filters = [
  { value: "all", label: "Everything" },
  { value: "todo", label: "To do" },
  { value: "in-progress", label: "In progress" },
  { value: "done", label: "Completed" }
];

const emptyForm = { title: "", description: "", priority: "medium", status: "todo", dueDate: "" };

function formatDueDate(value) {
  if (!value) return null;
  const date = parseCalendarDate(value);
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(date);
}

function parseCalendarDate(value) {
  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day);
}

function isOverdue(value, status) {
  if (!value || status === "done") return false;
  const due = parseCalendarDate(value);
  const today = new Date();
  due.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  return due < today;
}

function App() {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadTasks = useCallback(async (signal) => {
    setLoading(true);
    try {
      const result = await tasksApi.list({ status: filter, q: search.trim(), signal });
      setTasks(result.data);
      setError("");
    } catch (loadError) {
      if (loadError.name !== "AbortError") setError(loadError.message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [filter, search]);

  useEffect(() => {
    const controller = new AbortController();
    loadTasks(controller.signal);
    return () => controller.abort();
  }, [loadTasks]);

  const completedCount = useMemo(() => tasks.filter((task) => task.status === "done").length, [tasks]);
  const openCount = tasks.length - completedCount;

  function changeField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submitTask(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const payload = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      dueDate: form.dueDate || null
    };

    try {
      if (editingId) {
        await tasksApi.update(editingId, payload);
      } else {
        await tasksApi.create(payload);
      }
      setForm(emptyForm);
      setEditingId(null);
      await loadTasks();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  function startEditing(task) {
    setEditingId(task._id);
    setForm({
      title: task.title,
      description: task.description || "",
      priority: task.priority,
      status: task.status,
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : ""
    });
    document.getElementById("task-title")?.focus();
  }

  function cancelEditing() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function toggleTask(task) {
    const status = task.status === "done" ? "todo" : "done";
    try {
      await tasksApi.update(task._id, { status });
      await loadTasks();
    } catch (updateError) {
      setError(updateError.message);
    }
  }

  async function deleteTask(task) {
    try {
      await tasksApi.remove(task._id);
      if (editingId === task._id) cancelEditing();
      await loadTasks();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Daymark home">
          <span className="brand-mark" aria-hidden="true">d</span>
          <span>daymark</span>
        </a>
        <div className="topbar-note"><span className="live-dot" /> Your space to focus</div>
      </header>

      <section className="intro">
        <div className="eyebrow"><span className="eyebrow-line" /> A LITTLE MORE INTENTION</div>
        <h1>Make room for<br /><em>what matters.</em></h1>
        <p>A simple place to gather your thoughts and find your next step.</p>
      </section>

      <section className="workspace" aria-label="Task planner">
        <div className="board-heading">
          <div>
            <div className="section-kicker">YOUR DAY, AT A GLANCE</div>
            <h2>Today’s focus <span className="date-stamp">{new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric" }).format(new Date())}</span></h2>
          </div>
          <div className="stats" aria-live="polite">
            <div><strong>{openCount}</strong><span>open</span></div>
            <span className="stats-divider" />
            <div><strong>{completedCount}</strong><span>done</span></div>
          </div>
        </div>

        <div className="board-grid">
          <section className="task-panel" aria-label="Your tasks">
            <div className="task-toolbar">
              <div className="filter-tabs" role="tablist" aria-label="Filter tasks">
                {filters.map((item) => (
                  <button
                    className={`filter-tab ${filter === item.value ? "selected" : ""}`}
                    key={item.value}
                    onClick={() => setFilter(item.value)}
                    role="tab"
                    aria-selected={filter === item.value}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <label className="search-box">
                <span aria-hidden="true">⌕</span>
                <input
                  type="search"
                  placeholder="Find a task"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Search tasks"
                />
              </label>
            </div>

            {error && <div className="error-banner" role="alert">{error}</div>}

            <div className="task-list" aria-live="polite">
              {loading ? (
                <div className="empty-state"><span className="spinner" /> Gathering your tasks…</div>
              ) : error && tasks.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-icon" aria-hidden="true">!</span>
                  <strong>We couldn’t load your tasks.</strong>
                  <span>Check your API and database connection, then try again.</span>
                  <button className="retry-button" onClick={() => loadTasks()}>Try again</button>
                </div>
              ) : tasks.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-icon" aria-hidden="true">✳</span>
                  <strong>{search || filter !== "all" ? "Nothing here just yet" : "A fresh page."}</strong>
                  <span>{search || filter !== "all" ? "Try another search or filter." : "Add a task when you’re ready to begin."}</span>
                </div>
              ) : (
                tasks.map((task) => (
                  <article className={`task-row ${task.status === "done" ? "is-done" : ""}`} key={task._id}>
                    <button
                      className={`task-check ${task.status === "done" ? "checked" : ""}`}
                      onClick={() => toggleTask(task)}
                      aria-label={task.status === "done" ? `Mark ${task.title} as not done` : `Mark ${task.title} as done`}
                    >
                      {task.status === "done" && <span aria-hidden="true">✓</span>}
                    </button>
                    <div className="task-copy">
                      <h3>{task.title}</h3>
                      {task.description && <p>{task.description}</p>}
                      <div className="task-meta">
                        <span className={`priority priority-${task.priority}`}>{task.priority} priority</span>
                        {task.dueDate && (
                          <span className={`due-date ${isOverdue(task.dueDate, task.status) ? "overdue" : ""}`}>
                            <span aria-hidden="true">◷</span>
                            {isOverdue(task.dueDate, task.status) ? "Overdue · " : "Due "}
                            {formatDueDate(task.dueDate)}
                          </span>
                        )}
                        {task.status === "in-progress" && <span className="in-progress-label">In progress</span>}
                      </div>
                    </div>
                    <div className="task-actions">
                      <button className="icon-button" onClick={() => startEditing(task)} aria-label={`Edit ${task.title}`}>✎</button>
                      <button className="icon-button delete-button" onClick={() => deleteTask(task)} aria-label={`Delete ${task.title}`}>×</button>
                    </div>
                  </article>
                ))
              )}
            </div>
            <div className="list-footer">{tasks.length > 0 && <span>{tasks.length} {tasks.length === 1 ? "task" : "tasks"} in view</span>}</div>
          </section>

          <aside className="composer">
            <div className="composer-top">
              <span className="composer-icon" aria-hidden="true">{editingId ? "✎" : "＋"}</span>
              <div className="section-kicker">{editingId ? "MAKE A CHANGE" : "GET IT OUT OF YOUR HEAD"}</div>
            </div>
            <h2>{editingId ? "Edit this task" : "One thing at a time."}</h2>
            <p className="composer-hint">{editingId ? "Adjust the details and save your changes." : "Start with the next small thing."}</p>
            <form onSubmit={submitTask}>
              <label className="field-label" htmlFor="task-title">Task</label>
              <input
                id="task-title"
                name="title"
                value={form.title}
                onChange={changeField}
                placeholder="What needs your attention?"
                maxLength={80}
                required
              />
              <label className="field-label" htmlFor="task-description">A few details <span>optional</span></label>
              <textarea
                id="task-description"
                name="description"
                value={form.description}
                onChange={changeField}
                placeholder="Add a note to future-you"
                maxLength={280}
                rows={3}
              />
              <div className="field-row">
                <div>
                  <label className="field-label" htmlFor="task-priority">Priority</label>
                  <select id="task-priority" name="priority" value={form.priority} onChange={changeField}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <label className="field-label" htmlFor="task-due-date">Due date <span>optional</span></label>
                  <input id="task-due-date" name="dueDate" type="date" value={form.dueDate} onChange={changeField} />
                </div>
              </div>
              <label className="field-label status-label" htmlFor="task-status">Progress</label>
              <select id="task-status" name="status" value={form.status} onChange={changeField}>
                <option value="todo">To do</option>
                <option value="in-progress">In progress</option>
                <option value="done">Completed</option>
              </select>
              <button className="submit-button" type="submit" disabled={saving}>
                {saving ? "Saving…" : editingId ? "Save changes" : "Add to my day"}
                {!saving && <span aria-hidden="true">↗</span>}
              </button>
              {editingId && <button className="cancel-button" type="button" onClick={cancelEditing}>Cancel editing</button>}
            </form>
          </aside>
        </div>
      </section>

      <footer className="footer">
        <span>Make space for the work that counts.</span>
        <span>DAYMARK <span className="footer-dot">·</span> 01</span>
      </footer>
    </main>
  );
}

export default App;
