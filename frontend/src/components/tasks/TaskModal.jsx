import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import Spinner from '../ui/Spinner';
import { tasksApi } from '../../api/tasks';
import { teamsApi } from '../../api/teams';

const EMPTY = {
  title: '', description: '', status: 'todo',
  priority: 'medium', team_id: '', assigned_to: '', due_date: '',
};

export default function TaskModal({ isOpen, onClose, task = null, onSaved, defaultTeamId = null }) {
  const isEdit = Boolean(task);
  const [form, setForm]           = useState(EMPTY);
  const [teams, setTeams]         = useState([]);
  const [members, setMembers]     = useState([]);
  const [loading, setLoading]     = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError]         = useState('');

  // Populate form when editing
  useEffect(() => {
    if (!isOpen) return;
    if (task) {
      setForm({
        title:       task.title || '',
        description: task.description || '',
        status:      task.status || 'todo',
        priority:    task.priority || 'medium',
        team_id:     task.team_id || '',
        assigned_to: task.assignee_id || '',
        due_date:    task.due_date ? task.due_date.slice(0, 10) : '',
      });
    } else {
      setForm({ ...EMPTY, team_id: defaultTeamId || '' });
    }
    setError('');
  }, [isOpen, task, defaultTeamId]);

  // Fetch teams on open
  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    teamsApi.list()
      .then((r) => setTeams(r.data.teams))
      .finally(() => setLoading(false));
  }, [isOpen]);

  // Fetch members when team changes
  useEffect(() => {
    if (!form.team_id) { setMembers([]); return; }
    teamsApi.get(form.team_id).then((r) => setMembers(r.data.members));
  }, [form.team_id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    if (name === 'team_id') setForm((p) => ({ ...p, assigned_to: '' }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const payload = {
        title:       form.title.trim(),
        description: form.description || null,
        status:      form.status,
        priority:    form.priority,
        team_id:     Number(form.team_id),
        assigned_to: form.assigned_to ? Number(form.assigned_to) : null,
        due_date:    form.due_date || null,
      };
      const res = isEdit
        ? await tasksApi.update(task.id, payload)
        : await tasksApi.create(payload);
      onSaved(res.data.task);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save task.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEdit ? 'Edit Task' : 'Create Task'} size="md">
      {loading ? (
        <div className="flex justify-center py-8"><Spinner /></div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Title *</label>
            <input name="title" value={form.title} onChange={handleChange}
              required className="input" placeholder="Task title" />
          </div>

          {/* Description */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Description</label>
            <textarea name="description" value={form.description} onChange={handleChange}
              rows={3} className="input resize-none" placeholder="Optional details..." />
          </div>

          {/* Team */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Team *</label>
            <select name="team_id" value={form.team_id} onChange={handleChange}
              required className="input" disabled={isEdit}>
              <option value="">Select a team</option>
              {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>

          {/* Assignee */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Assign to</label>
            <select name="assigned_to" value={form.assigned_to} onChange={handleChange} className="input"
              disabled={!form.team_id}>
              <option value="">Unassigned</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.email})</option>)}
            </select>
          </div>

          {/* Status + Priority */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Status</label>
              <select name="status" value={form.status} onChange={handleChange} className="input">
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Priority</label>
              <select name="priority" value={form.priority} onChange={handleChange} className="input">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          {/* Due date */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Due date</label>
            <input type="date" name="due_date" value={form.due_date} onChange={handleChange} className="input" />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? <Spinner size="sm" /> : isEdit ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
