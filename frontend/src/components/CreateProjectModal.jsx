import { useState } from 'react';
import Modal from './Modal';
import { createProject } from '../api/projects';

const inputClass =
  'w-full bg-bg border border-border px-3 py-2 text-text font-body text-sm focus:outline-none focus:border-accent transition-colors';
const labelClass = 'block text-xs font-display uppercase tracking-wider text-text-dim mb-1.5';

export default function CreateProjectModal({ open, onClose, onCreated }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setName('');
    setDescription('');
    setError('');
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Project name is required.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const { project } = await createProject({ name: name.trim(), description: description.trim() });
      onCreated(project);
      reset();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create project.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={handleClose} title="New Project">
      <form onSubmit={handleSubmit}>
        {error && (
          <div className="mb-4 px-3 py-2 bg-red-950/40 border border-red-800/50 text-red-400 text-sm">
            {error}
          </div>
        )}

        <label className="block mb-4">
          <span className={labelClass}>Name</span>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
            placeholder="Q3 Platform Migration"
          />
        </label>

        <label className="block mb-6">
          <span className={labelClass}>Description</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className={inputClass}
            placeholder="Optional summary of what this project covers"
          />
        </label>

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
            {saving ? 'Creating...' : 'Create Project'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
