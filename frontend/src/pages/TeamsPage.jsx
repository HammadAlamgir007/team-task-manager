import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { teamsApi } from '../api/teams';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/ui/Modal';
import Spinner from '../components/ui/Spinner';

export default function TeamsPage() {
  const { user } = useAuth();
  const [teams, setTeams]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm]           = useState({ name: '', description: '' });
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');

  useEffect(() => {
    teamsApi.list()
      .then((r) => setTeams(r.data.teams))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const r = await teamsApi.create(form);
      setTeams((prev) => [r.data.team, ...prev]);
      setModalOpen(false);
      setForm({ name: '', description: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create team.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Teams</h1>
          <p className="text-sm text-gray-500">{teams.length} team{teams.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary">
          <PlusIcon /> New Team
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : teams.length === 0 ? (
        <div className="card py-16 text-center">
          <p className="text-gray-400">No teams yet. Create your first team to get started.</p>
          <button onClick={() => setModalOpen(true)} className="btn-primary mt-4">Create a team</button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {teams.map((team) => (
            <Link
              key={team.id}
              to={`/teams/${team.id}`}
              className="card group p-5 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700 text-lg font-bold">
                    {team.name[0].toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900 group-hover:text-brand-700 transition-colors">
                      {team.name}
                    </p>
                    <p className="text-xs text-gray-400">{team.member_count} member{team.member_count !== 1 ? 's' : ''}</p>
                  </div>
                </div>
                <span className={`badge flex-shrink-0 ${team.my_role === 'owner' ? 'bg-brand-100 text-brand-700' : 'bg-gray-100 text-gray-600'}`}>
                  {team.my_role}
                </span>
              </div>
              {team.description && (
                <p className="mt-3 line-clamp-2 text-sm text-gray-500">{team.description}</p>
              )}
            </Link>
          ))}
        </div>
      )}

      {/* Create team modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create New Team">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Team name *</label>
            <input
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              required className="input" placeholder="e.g. Engineering"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              rows={3} className="input resize-none" placeholder="What does this team work on?"
            />
          </div>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <div className="flex justify-end gap-3 pt-1">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <Spinner size="sm" /> : 'Create Team'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function PlusIcon() { return <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>; }
