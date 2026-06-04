import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { tasksApi } from '../api/tasks';
import { teamsApi } from '../api/teams';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/ui/Spinner';
import { isAfter, isBefore, addDays, format, parseISO } from 'date-fns';

const STATUS_COLORS = {
  todo:        'bg-gray-100 text-gray-700',
  in_progress: 'bg-blue-100 text-blue-700',
  done:        'bg-green-100 text-green-700',
};

const PRIORITY_COLORS = {
  low:    'bg-slate-100 text-slate-600',
  medium: 'bg-amber-100 text-amber-700',
  high:   'bg-red-100 text-red-700',
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [teams, setTeams]               = useState([]);
  const [tasks, setTasks]               = useState([]);
  const [loading, setLoading]           = useState(true);
  const [dueSoonTasks, setDueSoonTasks] = useState([]);

  useEffect(() => {
    Promise.all([teamsApi.list(), tasksApi.list({})])
      .then(([tr, tkr]) => {
        setTeams(tr.data.teams);
        setTasks(tkr.data.tasks);

        // Bonus: due date reminders — tasks due within 2 days, not done
        const now = new Date();
        const soon = tkr.data.tasks.filter((t) => {
          if (!t.due_date || t.status === 'done') return false;
          const due = parseISO(t.due_date);
          return isBefore(due, addDays(now, 2)) && isAfter(due, now);
        });
        setDueSoonTasks(soon);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><Spinner size="lg" /></div>;
  }

  const myTasks    = tasks.filter((t) => t.assignee_id === user.id);
  const doneTasks  = tasks.filter((t) => t.status === 'done').length;
  const openTasks  = tasks.filter((t) => t.status !== 'done').length;

  const stats = [
    { label: 'My Teams',       value: teams.length },
    { label: 'Open Tasks',     value: openTasks },
    { label: 'Completed',      value: doneTasks },
    { label: 'Assigned to Me', value: myTasks.length },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Good to see you, {user.name.split(' ')[0]} 👋</h1>
        <p className="mt-1 text-sm text-gray-500">Here's what's happening across your teams.</p>
      </div>

      {/* Bonus: Due-date reminder banner */}
      {dueSoonTasks.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 text-lg">⏰</span>
            <div>
              <p className="text-sm font-semibold text-amber-800">
                {dueSoonTasks.length} task{dueSoonTasks.length > 1 ? 's' : ''} due within 48 hours
              </p>
              <ul className="mt-1 space-y-0.5">
                {dueSoonTasks.map((t) => (
                  <li key={t.id} className="text-sm text-amber-700">
                    • <strong>{t.title}</strong> — due {format(parseISO(t.due_date), 'MMM d')} ({t.team_name})
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map(({ label, value }) => (
          <div key={label} className="card p-5">
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            <p className="mt-0.5 text-sm text-gray-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Teams */}
        <div className="card">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
            <h2 className="font-semibold text-gray-900">Your Teams</h2>
            <Link to="/teams" className="text-sm font-medium text-brand-600 hover:text-brand-700">
              View all
            </Link>
          </div>
          <div className="divide-y divide-gray-50">
            {teams.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-gray-400">No teams yet.</p>
            ) : (
              teams.slice(0, 5).map((team) => (
                <Link
                  key={team.id}
                  to={`/teams/${team.id}`}
                  className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-100 text-brand-700 text-sm font-semibold">
                      {team.name[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{team.name}</p>
                      <p className="text-xs text-gray-400">{team.member_count} member{team.member_count !== 1 ? 's' : ''}</p>
                    </div>
                  </div>
                  <span className={`badge ${team.my_role === 'owner' ? 'bg-brand-100 text-brand-700' : 'bg-gray-100 text-gray-600'}`}>
                    {team.my_role}
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Recent Tasks */}
        <div className="card">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
            <h2 className="font-semibold text-gray-900">Recent Tasks</h2>
            <Link to="/tasks" className="text-sm font-medium text-brand-600 hover:text-brand-700">
              View all
            </Link>
          </div>
          <div className="divide-y divide-gray-50">
            {tasks.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-gray-400">No tasks yet.</p>
            ) : (
              tasks.slice(0, 5).map((task) => (
                <div key={task.id} className="flex items-start justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">{task.title}</p>
                    <p className="text-xs text-gray-400">{task.team_name}</p>
                  </div>
                  <div className="flex flex-shrink-0 flex-col items-end gap-1">
                    <span className={`badge ${STATUS_COLORS[task.status]}`}>
                      {task.status.replace('_', ' ')}
                    </span>
                    <span className={`badge ${PRIORITY_COLORS[task.priority]}`}>
                      {task.priority}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
