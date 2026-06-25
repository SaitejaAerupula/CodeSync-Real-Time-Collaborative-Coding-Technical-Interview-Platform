import { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend,
} from 'recharts';
import Layout from '../components/Layout';
import LoadingSpinner from '../components/LoadingSpinner';
import Alert from '../components/Alert';
import { useAuth } from '../contexts/AuthContext';
import { analyticsAPI } from '../services/apiEndpoints';

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6'];

const Analytics = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [performance, setPerformance] = useState([]);
  const [executions, setExecutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      const [statsRes, perfRes, execRes] = await Promise.all([
        analyticsAPI.getMy(),
        user?.role === 'candidate' ? analyticsAPI.getPerformance({ limit: 10 }) : Promise.resolve(null),
        analyticsAPI.getExecutions({ limit: 20 }),
      ]);
      setStats(statsRes.data.data.stats);
      if (perfRes) setPerformance(perfRes.data.data.reports || []);
      setExecutions(execRes.data.data.executions || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
      </Layout>
    );
  }

  const languageData = stats?.languages?.map((l) => ({
    name: l.language,
    count: l.count,
  })) || [];

  const scoreTrend = stats?.scoreTrend?.map((s) => ({
    date: new Date(s.date).toLocaleDateString(),
    score: s.score,
  })) || [];

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Analytics Dashboard</h1>
        <p className="text-gray-600 dark:text-gray-400">Track your coding performance and progress</p>
      </div>

      {error && <div className="mb-4"><Alert type="error" message={error} /></div>}

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card text-center">
          <p className="text-sm text-gray-500">Interviews</p>
          <p className="text-3xl font-bold text-brand-600">
            {stats?.interviews?.completed ?? stats?.rooms?.completed ?? 0}
          </p>
        </div>
        <div className="card text-center">
          <p className="text-sm text-gray-500">Code Runs</p>
          <p className="text-3xl font-bold text-brand-600">{stats?.executions?.total ?? 0}</p>
        </div>
        <div className="card text-center">
          <p className="text-sm text-gray-500">Accuracy</p>
          <p className="text-3xl font-bold text-brand-600">
            {stats?.executions?.accuracy != null ? `${stats.executions.accuracy}%` : 'N/A'}
          </p>
        </div>
        <div className="card text-center">
          <p className="text-sm text-gray-500">Avg Score</p>
          <p className="text-3xl font-bold text-brand-600">
            {stats?.performance?.avgScore ?? stats?.reports?.avgScore ?? 'N/A'}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {languageData.length > 0 && (
          <div className="card">
            <h3 className="mb-4 font-semibold">Languages Used</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={languageData} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {languageData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {languageData.length > 0 && (
          <div className="card">
            <h3 className="mb-4 font-semibold">Language Usage (Bar)</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={languageData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {scoreTrend.length > 0 && (
          <div className="card lg:col-span-2">
            <h3 className="mb-4 font-semibold">Performance Score Trend</h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={scoreTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis domain={[0, 10]} />
                <Tooltip />
                <Line type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {performance.length > 0 && (
        <div className="card mt-6">
          <h3 className="mb-4 font-semibold">Performance History</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="pb-2 text-left font-medium text-gray-500">Interview</th>
                  <th className="pb-2 text-left font-medium text-gray-500">Score</th>
                  <th className="pb-2 text-left font-medium text-gray-500">Date</th>
                </tr>
              </thead>
              <tbody>
                {performance.map((r) => (
                  <tr key={r.id} className="border-b border-gray-100 dark:border-gray-800">
                    <td className="py-2">{r.title}</td>
                    <td className="py-2 font-semibold text-brand-600">{r.score}/10</td>
                    <td className="py-2 text-gray-400">{new Date(r.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {executions.length > 0 && (
        <div className="card mt-6">
          <h3 className="mb-4 font-semibold">Recent Executions</h3>
          <div className="space-y-2">
            {executions.slice(0, 10).map((ex) => (
              <div key={ex.id} className="flex items-center justify-between rounded-lg bg-gray-50 p-3 text-sm dark:bg-gray-800">
                <span className="capitalize">{ex.language}</span>
                <span className={ex.status === 'success' ? 'text-green-600' : 'text-red-500'}>{ex.status}</span>
                <span className="text-gray-400">{ex.execution_time_ms}ms</span>
                <span className="text-gray-400">{new Date(ex.created_at).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Layout>
  );
};

export default Analytics;
