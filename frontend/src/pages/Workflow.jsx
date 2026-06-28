import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { getTasks, updateTask } from '../api/tasks';
import { useAuth } from '../context/AuthContext';

const COLUMNS = [
  { key: 'todo', label: 'To Do', color: 'bg-status-todo' },
  { key: 'in-progress', label: 'In Progress', color: 'bg-status-progress' },
  { key: 'review', label: 'Review', color: 'bg-status-review' },
  { key: 'done', label: 'Done', color: 'bg-status-done' },
];

export default function Workflow() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();

  const loadTasks = async () => {
    try {
      const data = await getTasks();
      setTasks(data.tasks);
    } catch (err) {
      setError('Could not load tasks.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const canDrag = ['admin', 'manager', 'contributor'].includes(user?.role);

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await updateTask(taskId, { status: newStatus });
      setTasks((prev) =>
        prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t))
      );
    } catch (err) {
      setError('Could not update task status.');
    }
  };

  if (loading) {
    return (
      <Layout>
        <p className="text-text-dim font-display text-sm">LOADING TASKS...</p>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-xl font-bold tracking-tight">Workflow</h1>
          <p className="text-text-dim text-sm mt-1">
            {tasks.length} task{tasks.length !== 1 ? 's' : ''} across all projects
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 px-3 py-2 bg-red-950/40 border border-red-800/50 text-red-400 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-4 gap-4">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.key);
          return (
            <div key={col.key} className="border border-border bg-surface">
              <div className="px-3 py-2.5 border-b border-border flex items-center gap-2">
                <span className={`w-2 h-2 ${col.color} inline-block`} />
                <span className="font-display text-xs uppercase tracking-wider text-text-dim">
                  {col.label}
                </span>
                <span className="ml-auto text-xs text-text-dim font-display">
                  {colTasks.length}
                </span>
              </div>
              <div className="p-2 space-y-2 min-h-[200px]">
                {colTasks.map((task) => (
                  <div
                    key={task._id}
                    className="bg-bg border border-border p-3 text-sm"
                  >
                    <p className="text-text font-body mb-2 leading-snug">{task.title}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-text-dim font-display uppercase">
                        {task.priority}
                      </span>
                      {task.assignedTo && (
                        <span className="text-xs text-accent font-body truncate max-w-[80px]">
                          {task.assignedTo.name}
                        </span>
                      )}
                    </div>
                    {canDrag && (
                      <select
                        value={task.status}
                        onChange={(e) => handleStatusChange(task._id, e.target.value)}
                        className="mt-2 w-full bg-surface border border-border text-xs text-text-dim font-display uppercase py-1 px-1.5 focus:outline-none focus:border-accent"
                      >
                        {COLUMNS.map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ))}
                {colTasks.length === 0 && (
                  <p className="text-xs text-text-dim font-body px-1 py-2">No tasks</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Layout>
  );
}