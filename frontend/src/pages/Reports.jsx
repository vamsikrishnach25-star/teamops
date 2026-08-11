import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell, ResponsiveContainer,
} from 'recharts';
import Layout from '../components/Layout';
import { getOverview, getTaskSummary, getWorkload } from '../api/reports';

const STATUS_COLORS = {
  todo: '#64748b',
  'in-progress': '#f5a623',
  review: '#a78bfa',
  done: '#34d399',
};

function StatCard({ label, value, suffix = '' }) {
  return (
    <div className="border border-border bg-surface p-4">
      <p className="text-xs font-display uppercase tracking-wider text-text-dim mb-2">
        {label}
      </p>
      <p className="font-display text-3xl font-bold text-text">
        {value}
        <span className="text-accent text-lg">{suffix}</span>
      </p>
    </div>
  );
}

export default function Reports() {
  const [overview, setOverview] = useState(null);
  const [summary, setSummary] = useState(null);
  const [workload, setWorkload] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [ov, ts, wl] = await Promise.all([
          getOverview(),
          getTaskSummary(),
          getWorkload(),
        ]);
        setOverview(ov);
        setSummary(ts.summary);
        setWorkload(wl.workload);
      } catch (err) {
        setError('Could not load reports.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <Layout>
        <div className="h-6 w-32 bg-surface animate-pulse mb-2" />
        <div className="h-4 w-56 bg-surface animate-pulse mb-6" />
        <div className="grid grid-cols-4 gap-4 mb-6">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-surface border border-border animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="h-64 bg-surface border border-border animate-pulse" />
          <div className="h-64 bg-surface border border-border animate-pulse" />
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="px-3 py-2 bg-red-950/40 border border-red-800/50 text-red-400 text-sm">
          {error}
        </div>
      </Layout>
    );
  }

  const pieData = summary
    ? Object.entries(summary).map(([key, value]) => ({ name: key, value }))
      .filter((d) => d.value > 0)
    : [];

  const workloadData = workload.map((w) => ({
    name: w.name,
    total: w.totalTasks,
    done: w.done,
    inProgress: w.inProgress,
  }));

  return (
    <Layout>
      <div className="mb-6">
        <h1 className="font-display text-xl font-bold tracking-tight">Reports</h1>
        <p className="text-text-dim text-sm mt-1">Aggregated analytics across all projects</p>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatCard label="Projects" value={overview.totalProjects} />
        <StatCard label="Total Tasks" value={overview.totalTasks} />
        <StatCard label="Team Members" value={overview.totalUsers} />
        <StatCard label="Completion Rate" value={overview.completionRate} suffix="%" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="border border-border bg-surface p-4">
          <p className="text-xs font-display uppercase tracking-wider text-text-dim mb-4">
            Task Status Breakdown
          </p>
          {pieData.every((d) => d.value === 0) ? (
            <p className="text-text-dim text-sm py-12 text-center">No task data yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, value, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[entry.name]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#171d26', border: '1px solid #2a323d', fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="border border-border bg-surface p-4">
          <p className="text-xs font-display uppercase tracking-wider text-text-dim mb-4">
            Team Workload
          </p>
          {workloadData.length === 0 ? (
            <p className="text-text-dim text-sm py-12 text-center">No assigned tasks yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={workloadData}>
                <CartesianGrid stroke="#2a323d" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" stroke="#8b94a3" fontSize={11} />
                <YAxis stroke="#8b94a3" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: '#171d26', border: '1px solid #2a323d', fontSize: 12 }}
                />
                <Bar dataKey="total" fill="#f5a623" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </Layout>
  );
}