import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { teamsApi } from '../api/teams';
import { tasksApi } from '../api/tasks';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/ui/Modal';
import TaskModal from '../components/tasks/TaskModal';
import Spinner from '../components/ui/Spinner';

export default function TeamDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [team, setTeam]             = useState(null);
  const [members, setMembers]       = useState([]);
  const [tasks, setTasks]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [addOpen, setAddOpen]       = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [taskOpen, setTaskOpen]     = useState(false);
  const [addEmail, setAddEmail]     = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [addError, setAddError]     = useState('');
  const [inviteMsg, setInviteMsg]   = useState('');
  const [addSaving, setAddSaving]   = useState(false);
  const [removingId, setRemovingId] = useState(null);

  const fetchTeam = () => {
    return Promise.all([
      teamsApi.get(id),
      tasksApi.list({ team_id: id }),
    ]).then(([tr, tkr]) => {
      setTeam(tr.data.team);
      setMembers(tr.data.members);
      setTasks(tkr.data.tasks);
    });
  };

  useEffect(() => {
    fetchTeam().finally(() => setLoading(false));
  }, [id]);

  const isOwner = members.find((m) => m.id === user.id)?.role === 'owner';

  const handleAddMember = async (e) => {
    e.preventDefault();
    setAddSaving(true); setAddError('');
    try {
      await teamsApi.addMember(id, { email: addEmail });
      await fetchTeam();
      setAddOpen(false); setAddEmail('');
    } catch (err) {
      setAddError(err.response?.data?.message || 'Could not add member.');
    } finally { setAddSaving(false); }
  };

  // Bonus: stubbed invite — no SMTP, just shows confirmation
  const handleInvite = (e) => {
    e.preventDefault();
    setInviteMsg(`Invite sent to ${inviteEmail} (stubbed — no email delivered).`);
  };

  const handleRemoveMember = async (uid) => {
    if (!window.confirm('Remove this member?')) return;
    setRemovingId(uid);
    try { await teamsApi.removeMember(id, uid); await fetchTeam(); }
    catch { alert('Could not remove member.'); }
    finally { setRemovingId(null); }
  };

  const handleDeleteTeam = async () => {
    if (!window.confirm('Delete this team and all its tasks? This cannot be undone.')) return;
    await teamsApi.remove(id);
    navigate('/teams');
  };

  const handleTaskSaved = (saved) => {
    setTasks((prev) => {
      const idx = prev.findIndex((t) => t.id === saved.id);
      if (idx >= 0) { const next = [...prev]; next[idx] = saved; return next; }
      return [saved, ...prev];
    });
  };

  if (loading) return <div className="flex h-64 items-center justify-center"><Spinner size="lg" /></div>;
  if (!team)   return <div className="text-center text-gray-400 py-16">Team not found.</div>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-1 flex items-center gap-2 text-sm text-gray-500">
            <Link to="/teams" className="hover:text-brand-600">Teams</Link>
            <span>/</span>
            <span className="text-gray-900 font-medium">{team.name}</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{team.name}</h1>
          {team.description && <p className="mt-1 text-sm text-gray-500">{team.description}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {isOwner && (
            <>
              <button onClick={() => setInviteOpen(true)} className="btn-secondary">
                <MailIcon className="h-4 w-4" /> Invite via email
              </button>
              <button onClick={() => setAddOpen(true)} className="btn-secondary">
                <PlusIcon /> Add member
              </button>
              <button onClick={handleDeleteTeam} className="btn-danger">
                <TrashIcon className="h-4 w-4" /> Delete team
              </button>
            </>
          )}
          <button onClick={() => setTaskOpen(true)} className="btn-primary">
            <PlusIcon /> New task
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Members panel */}
        <div className="card lg:col-span-1">
          <div className="border-b border-gray-100 px-5 py-4">
            <h2 className="font-semibold text-gray-900">Members ({members.length})</h2>
          </div>
          <div className="divide-y divide-gray-50">
            {members.map((m) => (
              <div key={m.id} className="flex items-center justify-between px-5 py-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-brand-700 text-sm font-semibold">
                    {m.name[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{m.name} {m.id === user.id && <span className="text-gray-400">(you)</span>}</p>
                    <p className="text-xs text-gray-400">{m.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`badge ${m.role === 'owner' ? 'bg-brand-100 text-brand-700' : 'bg-gray-100 text-gray-500'}`}>
                    {m.role}
                  </span>
                  {isOwner && m.role !== 'owner' && (
                    <button
                      onClick={() => handleRemoveMember(m.id)}
                      disabled={removingId === m.id}
                      className="rounded p-0.5 text-gray-300 hover:text-red-500 transition-colors"
                      title="Remove member"
                    >
                      {removingId === m.id ? <Spinner size="sm" /> : <XIcon className="h-4 w-4" />}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tasks panel */}
        <div className="card lg:col-span-2">
          <div className="border-b border-gray-100 px-5 py-4">
            <h2 className="font-semibold text-gray-900">Tasks ({tasks.length})</h2>
          </div>
          {tasks.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-gray-400">No tasks in this team yet.</p>
              <button onClick={() => setTaskOpen(true)} className="btn-primary mt-3">Create first task</button>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {tasks.map((t) => (
                <div key={t.id} className="flex items-center justify-between px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">{t.title}</p>
                    {t.assignee_name && <p className="text-xs text-gray-400">👤 {t.assignee_name}</p>}
                  </div>
                  <span className={`badge ml-3 flex-shrink-0 ${
                    t.status === 'done' ? 'bg-green-100 text-green-700'
                    : t.status === 'in_progress' ? 'bg-blue-100 text-blue-700'
                    : 'bg-gray-100 text-gray-600'
                  }`}>
                    {t.status.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add Member Modal */}
      <Modal isOpen={addOpen} onClose={() => { setAddOpen(false); setAddError(''); }} title="Add Team Member">
        <form onSubmit={handleAddMember} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Member email</label>
            <input type="email" value={addEmail}
              onChange={(e) => { setAddEmail(e.target.value); setAddError(''); }}
              required className="input" placeholder="team@example.com" />
          </div>
          {addError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{addError}</p>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setAddOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={addSaving} className="btn-primary">
              {addSaving ? <Spinner size="sm" /> : 'Add Member'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Bonus: Invite via Email Modal (stubbed — no SMTP) */}
      <Modal isOpen={inviteOpen} onClose={() => { setInviteOpen(false); setInviteMsg(''); setInviteEmail(''); }} title="Invite via Email">
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
          <p className="text-xs text-amber-700">📬 Email delivery is stubbed — no actual email will be sent. This simulates the invite flow.</p>
        </div>
        {inviteMsg ? (
          <div className="space-y-4">
            <p className="rounded-lg bg-green-50 px-3 py-3 text-sm text-green-700">✅ {inviteMsg}</p>
            <button onClick={() => { setInviteOpen(false); setInviteMsg(''); setInviteEmail(''); }} className="btn-primary w-full">
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleInvite} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Email address to invite</label>
              <input type="email" value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                required className="input" placeholder="newmember@example.com" />
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setInviteOpen(false)} className="btn-secondary">Cancel</button>
              <button type="submit" className="btn-primary">Send Invite</button>
            </div>
          </form>
        )}
      </Modal>

      <TaskModal
        isOpen={taskOpen}
        onClose={() => setTaskOpen(false)}
        task={null}
        onSaved={handleTaskSaved}
        defaultTeamId={Number(id)}
      />
    </div>
  );
}

function PlusIcon()               { return <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>; }
function MailIcon({ className })   { return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"/></svg>; }
function TrashIcon({ className })  { return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/></svg>; }
function XIcon({ className })      { return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>; }
