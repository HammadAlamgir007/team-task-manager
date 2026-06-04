import { useEffect, useState, useCallback } from 'react';
import { tasksApi } from '../api/tasks';
import { teamsApi } from '../api/teams';
import { useAuth } from '../context/AuthContext';
import TaskModal from '../components/tasks/TaskModal';
import Spinner from '../components/ui/Spinner';
import { format, parseISO, isPast } from 'date-fns';

const STATUS_STYLES = {
  todo:        { cls: 'bg-gray-100 text-gray-700',   label: 'To Do' },
  in_progress: { cls: 'bg-blue-100 text-blue-700',   label: 'In Progress' },
  done:        { cls: 'bg-green-100 text-green-700',  label: 'Done' },
};

const PRIORITY_STYLES = {
  low:    { cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' },
  medium: { cls: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500' },
  high:   { cls: 'bg-red-100 text-red-700',     dot: 'bg-red-500'   },
};

export default function TasksPage() {
  const { user } = useAuth();
  const [tasks, setTasks]           = useState([]);
  const [teams, setTeams]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [modalOpen, setModalOpen]   = useState(false);
  const [editTask, setEditTask]     = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Filters
  const [search, setSearch]         = useState('');
  const [filterTeam, setFilterTeam] = useState('');
  const [filterStatus, setFilterStatus]   = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterAssignee, setFilterAssignee] = useState('');

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    const params = {};
    if (filterTeam)     params.team_id     = filterTeam;
    if (filterStatus)   params.status      = filterStatus;
    if (filterPriority) params.priority    = filterPriority;
    if (filterAssignee) params.assigned_to = filterAssignee;
    if (search.trim())  params.search      = search.trim();
    try {
      const r = await tasksApi.list(params);
      setTasks(r.data.tasks);
    } finally {
      setLoading(false);
    }
  }, [filterTeam, filterStatus, filterPriority, filterAssignee, search]);

  useEffect(() => { teamsApi.list().then((r) => setTeams(r.data.teams)); }, []);
  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const openCreate = () => { setEditTask(null); setModalOpen(true); };
  const openEdit   = (task) => { setEditTask(task); setModalOpen(true); };

  const handleSaved = (saved) => {
    setTasks((prev) => {
      const idx = prev.findIndex((t) => t.id === saved.id);
      if (idx >= 0) { const next = [...prev]; next[idx] = saved; return next; }
      return [saved, ...prev];
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this task?')) return;
    setDeletingId(id);
    try {
      await tasksApi.remove(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
    } catch {
      alert('Could not delete task.');
    } finally {
      setDeletingId(null);
    }
  };

  // All unique assignees from current task list for filter dropdown
  const assignees = [...new Map(
    tasks.filter((t) => t.assignee_id).map((t) => [t.assignee_id, { id: t.assignee_id, name: t.assignee_name }])
  ).values()];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
          <p className="text-sm text-gray-500">{tasks.length} task{tasks.length !== 1 ? 's' : ''} found</p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <PlusIcon /> New Task
        </button>
      </div>

      {/* Search + Filters */}
      <div className="card p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <div className="relative">
              <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tasks..."
                className="input pl-9"
              />
            </div>
          </div>
          <select value={filterTeam} onChange={(e) => setFilterTeam(e.target.value)} className="input">
            <option value="">All teams</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="input">
            <option value="">All statuses</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Done</option>
          </select>
          <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} className="input">
            <option value="">All priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>

        {/* Assignee filter */}
        {assignees.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500">Assignee:</span>
            <button
              onClick={() => setFilterAssignee('')}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${!filterAssignee ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
              All
            </button>
            {assignees.map((a) => (
              <button
                key={a.id}
                onClick={() => setFilterAssignee(String(a.id))}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${filterAssignee === String(a.id) ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                {a.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Task list */}
      {loading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : tasks.length === 0 ? (
        <div className="card py-16 text-center">
          <p className="text-gray-400">No tasks match your filters.</p>
          <button onClick={openCreate} className="btn-primary mt-4">Create your first task</button>
        </div>
      ) : (
        <div className="card divide-y divide-gray-100">
          {tasks.map((task) => {
            const isOverdue = task.due_date && task.status !== 'done' && isPast(parseISO(task.due_date));
            return (
              <div key={task.id} className="flex items-start gap-4 px-5 py-4 hover:bg-gray-50 transition-colors">
                {/* Priority dot */}
                <div className={`mt-1.5 h-2.5 w-2.5 flex-shrink-0 rounded-full ${PRIORITY_STYLES[task.priority].dot}`} />

                {/* Main content */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-gray-900">{task.title}</p>
                    <span className={`badge ${STATUS_STYLES[task.status].cls}`}>
                      {STATUS_STYLES[task.status].label}
                    </span>
                    <span className={`badge ${PRIORITY_STYLES[task.priority].cls}`}>
                      {task.priority}
                    </span>
                    {isOverdue && (
                      <span className="badge bg-red-100 text-red-700">⚠ Overdue</span>
                    )}
                  </div>
                  {task.description && (
                    <p className="mt-0.5 line-clamp-1 text-sm text-gray-500">{task.description}</p>
                  )}
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-400">
                    <span>📂 {task.team_name}</span>
                    {task.assignee_name && <span>👤 {task.assignee_name}</span>}
                    {task.due_date && (
                      <span className={isOverdue ? 'text-red-500 font-medium' : ''}>
                        📅 {format(parseISO(task.due_date), 'MMM d, yyyy')}
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-shrink-0 items-center gap-1">
                  <button
                    onClick={() => openEdit(task)}
                    className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors"
                    title="Edit task"
                  >
                    <EditIcon className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(task.id)}
                    disabled={deletingId === task.id}
                    className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                    title="Delete task"
                  >
                    {deletingId === task.id ? <Spinner size="sm" /> : <TrashIcon className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TaskModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        task={editTask}
        onSaved={handleSaved}
      />
    </div>
  );
}

function PlusIcon()               { return <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>; }
function SearchIcon({ className }) { return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.803 7.5 7.5 0 0015.803 15.803z"/></svg>; }
function EditIcon({ className })   { return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z"/></svg>; }
function TrashIcon({ className })  { return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/></svg>; }
