import { useEffect, useRef, useState } from "react";
import { request } from "../../shared/api/workspace";
import NoteEditor from "../../features/notes/NoteEditor";
import { noteFontStyle } from '../../features/notes/noteFonts';
import TaskBoard from "../../features/tasks/TaskBoard";
import { DrawingPreview } from "../../features/notes/DrawingPad";
import styles from "./MainPage.module.css";

const SECTIONS = [["all", "Всё"], ["tasks", "Задачи"], ["notes", "Заметки"]];

export default function MainPage() {
  const [tasks, setTasks] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [section, setSection] = useState("all");
  const [search, setSearch] = useState("");
  const [text, setText] = useState("");
  const [adding, setAdding] = useState(false);
  const [pending, setPending] = useState([]);
  const [editor, setEditor] = useState(null);
  const [notice, setNotice] = useState("");
  const inputRef = useRef(null);
  const locks = useRef(new Set());
  const query = search.trim().toLocaleLowerCase("ru");
  const visibleTasks = tasks.filter((task) => task.title.toLocaleLowerCase("ru").includes(query));
  const visibleNotes = notes.filter((note) =>
    (note.title + " " + note.content).toLocaleLowerCase("ru").includes(query),
  );

  async function load(signal) {
    setLoading(true);
    setError("");
    try {
      const [nextTasks, nextNotes] = await Promise.all([
        request("/tasks", { signal }),
        request("/notes", { signal }),
      ]);
      setTasks(nextTasks);
      setNotes(nextNotes);
    } catch (err) {
      if (err.name !== "AbortError") setError(err.message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timeout);
  }, [notice]);

  function focusTask() {
    setSection("tasks");
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  async function addTask(event) {
    event.preventDefault();
    if (!text.trim() || locks.current.has("new-task")) return;
    locks.current.add("new-task");
    setAdding(true);
    setError("");
    try {
      const task = await request("/tasks", {
        method: "POST",
        body: { title: text.trim() },
      });
      setTasks((current) => [task, ...current]);
      setText("");

      setNotice("Задача добавлена");
      inputRef.current?.focus();
    } catch (err) {
      setError(err.message);
    } finally {
      locks.current.delete("new-task");
      setAdding(false);
    }
  }

  async function mutate(id, action) {
    if (locks.current.has(id)) return;
    locks.current.add(id);
    setPending((current) => [...current, id]);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      locks.current.delete(id);
      setPending((current) => current.filter((key) => key !== id));
    }
  }

  function changeTaskStatus(task, completed) {
    if (task.completed === completed) return;
    mutate(task.id, async () => {
      const updated = await request("/tasks/" + task.id, {
        method: "PATCH",
        body: { completed },
      });
      setTasks((current) =>
        current.map((item) => (item.id === task.id ? updated : item)),
      );
      setNotice(completed ? "Задача выполнена" : "Задача возвращена в работу");
    });
  }

  function deleteTask(task) {
    mutate(task.id, async () => {
      await request("/tasks/" + task.id, { method: "DELETE" });
      setTasks((current) => current.filter((item) => item.id !== task.id));
      setNotice("Задача удалена");
    });
  }

  function deleteNote(note) {
    if (!window.confirm("Удалить заметку «" + note.title + "»?")) return;
    mutate(note.id, async () => {
      await request("/notes/" + note.id, { method: "DELETE" });
      setNotes((current) => current.filter((item) => item.id !== note.id));
      setNotice("Заметка удалена");
    });
  }

  async function saveNote(values) {
    const saved = await request(
      editor.note ? "/notes/" + editor.note.id : "/notes",
      {
        method: editor.note ? "PATCH" : "POST",
        body: values,
      },
    );
    setNotes((current) => [
      saved,
      ...current.filter((item) => item.id !== saved.id),
    ]);
    setEditor(null);
    setNotice("Заметка сохранена");
  }

  return (
    <div className={styles.workspace}>
      <header className={styles.pageHeader}>
        <h1>{section === "tasks" ? "Задачи" : section === "notes" ? "Заметки" : "Дела и мысли"}</h1>
        <div className={styles.headerActions}>
          <button type="button" className={styles.secondaryButton} onClick={focusTask} disabled={loading}>Новая задача</button>
          <button type="button" className={styles.primaryButton} onClick={() => setEditor({ note: null })} disabled={loading}>Новая заметка</button>
        </div>
      </header>

      <div className={styles.toolbar}>
        <nav className={styles.navigation} aria-label="Разделы">
          {SECTIONS.map(([key, title]) => (
            <button key={key} type="button" aria-current={section === key ? "page" : undefined} onClick={() => setSection(key)}>{title}</button>
          ))}
        </nav>
        <input className={styles.search} type="search" aria-label="Поиск задач и заметок" placeholder="Поиск" value={search} onChange={(event) => setSearch(event.target.value)} />
      </div>

      {error && <div className={styles.error} role="alert"><p>{error}</p><button type="button" onClick={() => load()}>Повторить загрузку</button></div>}
      {loading ? <p className={styles.loading} role="status">Загружаем…</p> : (
        <>
          {section !== "notes" && (
            <section className={styles.taskPanel} aria-labelledby="tasks-title">
              <h2 id="tasks-title">Задачи</h2>
              <form onSubmit={addTask} className={styles.addForm}>
                <input ref={inputRef} aria-label="Новая задача" placeholder="Что нужно сделать?" maxLength={500} value={text} onChange={(event) => setText(event.target.value)} disabled={adding} />
                <button type="submit" disabled={!text.trim() || adding}>{adding ? "Добавляем…" : "Добавить"}</button>
              </form>
              <TaskBoard tasks={visibleTasks} pending={pending} onStatusChange={changeTaskStatus} onDelete={deleteTask} searching={Boolean(query)} />
            </section>
          )}

          {section !== "tasks" && (
            <section className={styles.notesSection} aria-labelledby="notes-title">
              <h2 id="notes-title">Заметки</h2>
              <div className={styles.notesGrid}>
                {visibleNotes.map((note) => (
                  <article key={note.id} className={styles.noteCard + " " + styles[note.color]}>
                    <div className={styles.noteMeta}>
                      <time dateTime={note.updatedAt}>{new Date(note.updatedAt).toLocaleDateString("ru-RU", { day: "numeric", month: "long" })}</time>
                      <button type="button" className={styles.deleteButton} disabled={pending.includes(note.id)} aria-label={"Удалить заметку: " + note.title} onClick={() => deleteNote(note)}>Удалить</button>
                    </div>
                    <button type="button" className={styles.noteBody} disabled={pending.includes(note.id)} onClick={() => setEditor({ note })} aria-label={"Открыть заметку: " + note.title}>
                      <h3 style={noteFontStyle(note.font)}>{note.title}</h3>
                      {note.content && <p style={noteFontStyle(note.font)} className={note.font === "handwritten" ? styles.handwrittenNote : undefined}>{note.content}</p>}
                      {(note.drawing.length > 0 || note.stickers?.length > 0) && <DrawingPreview strokes={note.drawing} stickers={note.stickers || []} className={styles.drawingPreview} />}
                    </button>
                  </article>
                ))}
              </div>
              {!visibleNotes.length && <p className={styles.empty}>{query ? "Заметки не найдены. Попробуйте другой запрос." : "Здесь появятся ваши заметки."}</p>}
            </section>
          )}
        </>
      )}
      <div role="status" aria-live="polite" className={notice ? styles.toast : styles.srOnly}>{notice}</div>
      {editor && <NoteEditor note={editor.note} onSave={saveNote} onClose={() => setEditor(null)} />}
    </div>
  );
}

