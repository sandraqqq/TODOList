import { useState } from 'react';
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core';
import styles from './TaskBoard.module.css';

const COLUMNS = [
  { id: 'active', title: 'В работе', completed: false },
  { id: 'done', title: 'Выполнено', completed: true },
];

function TaskCard({ task, pending, onStatusChange, onDelete }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } = useDraggable({
    id: task.id, disabled: pending, data: { task },
  });
  return <li ref={setNodeRef} className={[styles.task, task.completed ? styles.completed : '', isDragging ? styles.dragging : ''].join(' ')} aria-busy={pending}>
    <label className={styles.label}>
      <input type="checkbox" checked={task.completed} disabled={pending} onChange={() => onStatusChange(task, !task.completed)} />
      <span>{task.title}</span>
    </label>
    <button type="button" className={styles.handle} ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={'Перетащить задачу: ' + task.title} disabled={pending}>Перенести</button>
    {pending ? <span className={styles.saving} role="status">Сохраняем…</span> : <button type="button" className={styles.deleteButton} aria-label={'Удалить задачу: ' + task.title} onClick={() => onDelete(task)}>Удалить</button>}
  </li>;
}

function TaskColumn({ column, tasks, pending, onStatusChange, onDelete, searching }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  return <section ref={setNodeRef} className={[styles.column, column.completed ? styles.doneColumn : '', isOver ? styles.over : ''].join(' ')} aria-labelledby={'column-' + column.id}>
    <header className={styles.columnHeader}><h3 id={'column-' + column.id}>{column.title}</h3></header>
    <ul className={styles.list}>
      {tasks.map((task) => <TaskCard key={task.id} task={task} pending={pending.includes(task.id)} onStatusChange={onStatusChange} onDelete={onDelete} />)}
    </ul>
    {!tasks.length && <div className={styles.empty}>{searching ? 'Нет задач по вашему запросу' : column.completed ? 'Перетащите сюда выполненную задачу' : 'Добавьте задачу или верните её в работу'}</div>}
  </section>;
}

export default function TaskBoard({ tasks, pending, onStatusChange, onDelete, searching }) {
  const [activeTask, setActiveTask] = useState(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  function finish({ active, over }) {
    setActiveTask(null);
    const task = tasks.find((item) => item.id === active.id);
    const column = COLUMNS.find((item) => item.id === over?.id);
    if (task && column && task.completed !== column.completed && !pending.includes(task.id)) {
      onStatusChange(task, column.completed);
    }
  }

  const announcements = {
    onDragStart: ({ active }) => 'Выбрана задача «' + active.data.current.task.title + '».',
    onDragOver: ({ over }) => over ? 'Колонка «' + COLUMNS.find((column) => column.id === over.id)?.title + '».' : 'Переместите задачу в одну из колонок.',
    onDragEnd: ({ over }) => over ? 'Задача отпущена в колонке «' + COLUMNS.find((column) => column.id === over.id)?.title + '».' : 'Перемещение отменено.',
    onDragCancel: () => 'Перемещение отменено.',
  };

  return <>
    <p className={styles.hint}>Переносите задачи между колонками или отмечайте выполненные галочкой.</p>
    <DndContext sensors={sensors} onDragStart={({ active }) => setActiveTask(active.data.current.task)} onDragEnd={finish} onDragCancel={() => setActiveTask(null)} accessibility={{ announcements, screenReaderInstructions: { draggable: 'Нажмите пробел, чтобы взять задачу. Перемещайте её стрелками, затем нажмите пробел для переноса или Escape для отмены. Также можно изменить статус с помощью галочки.' } }}>
      <div className={styles.board}>
        {COLUMNS.map((column) => <TaskColumn key={column.id} column={column} tasks={tasks.filter((task) => task.completed === column.completed)} pending={pending} onStatusChange={onStatusChange} onDelete={onDelete} searching={searching} />)}
      </div>
      <DragOverlay dropAnimation={null}>{activeTask && <div className={styles.overlay}><span>{activeTask.title}</span></div>}</DragOverlay>
    </DndContext>
  </>;
}
