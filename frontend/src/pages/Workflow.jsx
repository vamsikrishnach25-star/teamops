import { useEffect, useMemo, useState } from 'react';
import Layout from '../components/Layout';
import CreateProjectModal from '../components/CreateProjectModal';
import CreateTaskModal from '../components/CreateTaskModal';
import { getTasks, updateTask } from '../api/tasks';
import { getProjects } from '../api/projects';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const COLUMNS = [
  { key: 'todo', label: 'To Do', color: 'bg-status-todo' },
  { key: 'in-progress', label: 'In Progress', color: 'bg-status-progress' },
  { key: 'review', label: 'Review', color: 'bg-status-review' },
  { key: 'done', label: 'Done', color: 'bg-status-done' },
];

const PRIORITY_DOT = {
  low: 'bg-status-todo',
  medium: 'bg-status-progress',
  high: 'bg-red-500',
};

function SkeletonColumn() {
  return (
    <div className="border border-border bg-surface">
      <div className="px-3 py-2.5 border-b border-border h-10 bg-bg/40 animate-pulse" />
      <div className="p-2 space-y-2">
        {[0, 1].map((i) => (
          <div key={i} className="h-16 bg-bg/40 animate-pulse" />
        ))}
      </div>
    </div>
  );
}

export default function Workflow() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const { user } = useAuth();
  const { showToast } = useToast();

  const canManage = ['admin', 'manager'].includes(user?.role);
  const canDrag = ['admin', 'manager', 'contributor'].includes(user?.role);

  const loadAll = async () => {
    try {
      const [taskData, projectData] = await Promise.all([getTasks(), getProjects()]);
      setTasks(taskData.tasks);
      setProjects(projectData.projects);
    } catch {
      setError('Could not load the workflow board.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await updateTask(taskId, { status: newStatus });
      setTasks((prev) =>
        prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t))
      );
    } catch {
      showToast('Could not update task status.', 'error');
    }
  };

  const handleTaskCreated = (task) => {
    setTasks((prev) => [task, ...prev]);
    showToast('Task created.', 'success');
  };

  const handleProjectCreated = (project) => {
    setProjects((prev) => [...prev, { ...project, members: project.members || [] }]);
    showToast('Project created.', 'success');
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
      if (projectFilter !== 'all' && t.project?._id !== projectFilter) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      return true;
    });
  }, [tasks, search, projectFilter, priorityFilter]);

  const filtersActive = search || projectFilter !== 'all' || priorityFilter !== 'all';

  if (loading) {
    return (
      <Layout>
        <div className="mb-6">
          <div className="h-6 w-40 bg-surface animate-pulse mb-2" />
          <div className="h-4 w-64 bg-surface animate-pulse" />
        </div>
        <div className="grid grid-cols-4 gap-4">
          {COLUMNS.map((c) => (
            <SkeletonColumn key={c.key} />
          ))}
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-6 flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-xl font-bold tracking-tight">Workflow</h1>
          <p className="text-text-dim text-sm mt-1">
            {filteredTasks.length} of {tasks.length} task{tasks.length !== 1 ? 's' : ''}
            {filtersActive ? ' (filtered)' : ' across all projects'}
          </p>
        </div>

        {canManage && (
          <div className="flex gap-2">
            <button
              onClick={() => setShowProjectModal(true)}
              className="text-xs font-display uppercase tracking-wider text-text-dim hover:text-text border border-border px-3 py-2 transition-colors"
            >
              + Project
            </button>
            <button
              onClick={() => setShowTaskModal(true)}
              disabled={projects.length === 0}
              title={projects.length === 0 ? 'Create a project first' : undefined}
              className="text-xs font-display uppercase tracking-wider text-bg bg-accent hover:bg-accent/90 px-3 py-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              + Task
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="mb-4 px-3 py-2 bg-red-950/40 border border-red-800/50 text-red-400 text-sm">
          {error}
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tasks…"
          className="bg-surface border border-border px-3 py-1.5 text-sm text-text font-body focus:outline-none focus:border-accent transition-colors w-48"
        />
        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="bg-surface border border-border px-2 py-1.5 text-xs font-display uppercase tracking-wider text-text-dim focus:outline-none focus:border-accent"
        >
          <option value="all">All Projects</option>
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="bg-surface border border-border px-2 py-1.5 text-xs font-display uppercase tracking-wider text-text-dim focus:outline-none focus:border-accent"
        >
          <option value="all">All Priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        {filtersActive && (
          <button
            onClick={() => {
              setSearch('');
              setProjectFilter('all');
              setPriorityFilter('all');
            }}
            className="text-xs font-display uppercase tracking-wider text-text-dim hover:text-text transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      <div className="grid grid-cols-4 gap-4">
        {COLUMNS.map((col) => {
          const colTasks = filteredTasks.filter((t) => t.status === col.key);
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
                    className="bg-bg border border-border p-3 text-sm hover:border-accent/40 transition-colors"
                  >
                    <p className="text-text font-body mb-1.5 leading-snug">{task.title}</p>
                    {task.project?.name && (
                      <p className="text-[11px] text-text-dim font-body mb-2 truncate">
                        {task.project.name}
                      </p>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs text-text-dim font-display uppercase">
                        <span className={`w-1.5 h-1.5 rounded-full inline-block ${PRIORITY_DOT[task.priority]}`} />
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
                  <p className="text-xs text-text-dim font-body px-1 py-2">
                    {tasks.length === 0 ? 'No tasks yet' : 'No matches'}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <CreateProjectModal
        open={showProjectModal}
        onClose={() => setShowProjectModal(false)}
        onCreated={handleProjectCreated}
      />
      <CreateTaskModal
        open={showTaskModal}
        onClose={() => setShowTaskModal(false)}
        projects={projects}
        onCreated={handleTaskCreated}
      />
    </Layout>
  );
}
