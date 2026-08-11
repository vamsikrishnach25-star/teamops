import { useMemo, useState } from 'react';
import Modal from './Modal';
import { createTask } from '../api/tasks';

const inputClass =
  'w-full bg-bg border border-border px-3 py-2 text-text font-body text-sm focus:outline-none focus:border-accent transition-colors';
const labelClass = 'block text-xs font-display uppercase tracking-wider text-text-dim mb-1.5';

export default function CreateTaskModal({ open, onClose, projects, onCreated }) {
  const [projectId, setProjectId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [assignedTo, setAssignedTo] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const selectedProject = useMemo(
    () => projects.find((p) => p._id === projectId),
    [projects, projectId]
  );
  const members = selectedProject?.members || [];

  const reset = () => {
    setProjectId('');
    setTitle('');
    setDescription('');
    setPriority('medium');
    setAssignedTo('');
    setError('');
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !projectId) {
      setError('Project and title are required.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const { task } = await createTask({
        title: title.trim(),
        description: description.trim(),
        priority,
        project: projectId,
        assignedTo: assignedTo || undefined,
      });
      onCreated(task);
      reset();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create task.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={handleClose} title="New Task">
      <form onSubmit={handleSubmit}>
        {error && (
          <div className="mb-4 px-3 py-2 bg-red-950/40 border border-red-800/50 text-red-400 text-sm">
            {error}
          </div>
        )}

        <label className="block mb-4">
          <span className={labelClass}>Project</span>
          <select
            autoFocus
            value={projectId}
            onChange={(e) => {
              setProjectId(e.target.value);
              setAssignedTo('');
            }}
            className={inputClass}
          >
            <option value="">Select a project…</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block mb-4">
          <span className={labelClass}>Title</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputClass}
            placeholder="Wire up the new endpoint"
          />
        </label>

        <label className="block mb-4">
          <span className={labelClass}>Description</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className={inputClass}
            placeholder="Optional details"
          />
        </label>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <label className="block">
            <span className={labelClass}>Priority</span>
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className={inputClass}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>

          <label className="block">
            <span className={labelClass}>Assignee</span>
            <select
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              disabled={!projectId}
              className={`${inputClass} disabled:opacity-40`}
            >
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={handleClose}
            className="text-xs font-display uppercase tracking-wider text-text-dim hover:text-text transition-colors px-3 py-2"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="bg-accent text-bg font-display text-xs font-bold uppercase tracking-wider px-4 py-2 hover:bg-accent/90 disabled:opacity-50 transition-colors"
          >
            {saving ? 'Creating...' : 'Create Task'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
