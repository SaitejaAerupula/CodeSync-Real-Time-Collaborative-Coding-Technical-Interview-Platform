import { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { Trash2, Shield } from 'lucide-react';
import Layout from '../components/Layout';
import Badge from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import Alert from '../components/Alert';
import { adminAPI } from '../services/apiEndpoints';

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'];

const Admin = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('overview');

  useEffect(() => {
    loadData();
  }, [tab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (tab === 'overview') {
        const { data } = await adminAPI.getStats();
        setStats(data.data.stats);
      } else if (tab === 'users') {
        const { data } = await adminAPI.getUsers({ limit: 20 });
        setUsers(data.data.users);
      } else if (tab === 'rooms') {
        const { data } = await adminAPI.getRooms({ limit: 20 });
        setRooms(data.data.rooms);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (id) => {
    if (!confirm('Delete this user?')) return;
    try {
      await adminAPI.deleteUser(id);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete user');
    }
  };

  const handleModerateRoom = async (id, status) => {
    try {
      await adminAPI.moderateRoom(id, { status });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to moderate room');
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'users', label: 'Users' },
    { id: 'rooms', label: 'Rooms' },
  ];

  return (
    <Layout>
      <div className="mb-8 flex items-center gap-3">
        <Shield className="h-8 w-8 text-brand-600" />
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Admin Dashboard</h1>
          <p className="text-gray-600 dark:text-gray-400">Manage platform users, rooms, and statistics</p>
        </div>
      </div>

      {error && <div className="mb-4"><Alert type="error" message={error} onClose={() => setError('')} /></div>}

      <div className="mb-6 flex gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === t.id
                ? 'bg-brand-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
      ) : tab === 'overview' && stats ? (
        <>
          <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: 'Users', value: stats.users },
              { label: 'Rooms', value: stats.rooms?.total },
              { label: 'Active Rooms', value: stats.rooms?.active },
              { label: 'Problems', value: stats.problems },
              { label: 'Executions', value: stats.executions },
            ].map((s) => (
              <div key={s.label} className="card text-center">
                <p className="text-sm text-gray-500">{s.label}</p>
                <p className="text-2xl font-bold text-brand-600">{s.value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card">
              <h3 className="mb-4 font-semibold">Users by Role</h3>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={stats.usersByRole} dataKey="count" nameKey="role" cx="50%" cy="50%" outerRadius={70} label>
                    {stats.usersByRole?.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="card">
              <h3 className="mb-4 font-semibold">Problems by Category</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={stats.problemsByCategory}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="category" tickFormatter={(v) => v?.replace(/_/g, ' ')} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      ) : tab === 'users' ? (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="pb-3 text-left font-medium text-gray-500">Name</th>
                <th className="pb-3 text-left font-medium text-gray-500">Email</th>
                <th className="pb-3 text-left font-medium text-gray-500">Role</th>
                <th className="pb-3 text-left font-medium text-gray-500">Joined</th>
                <th className="pb-3"></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-3">{u.name}</td>
                  <td className="py-3">{u.email}</td>
                  <td className="py-3"><Badge variant="brand">{u.role}</Badge></td>
                  <td className="py-3 text-gray-400">{new Date(u.created_at).toLocaleDateString()}</td>
                  <td className="py-3">
                    <button onClick={() => handleDeleteUser(u.id)} className="text-red-500 hover:text-red-700">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="pb-3 text-left font-medium text-gray-500">Title</th>
                <th className="pb-3 text-left font-medium text-gray-500">Code</th>
                <th className="pb-3 text-left font-medium text-gray-500">Host</th>
                <th className="pb-3 text-left font-medium text-gray-500">Status</th>
                <th className="pb-3"></th>
              </tr>
            </thead>
            <tbody>
              {rooms.map((r) => (
                <tr key={r.id} className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-3">{r.title}</td>
                  <td className="py-3 font-mono text-xs">{r.room_code}</td>
                  <td className="py-3">{r.creator_name}</td>
                  <td className="py-3"><Badge variant={r.status}>{r.status}</Badge></td>
                  <td className="py-3">
                    {r.status === 'active' && (
                      <button onClick={() => handleModerateRoom(r.id, 'closed')} className="btn-danger text-xs">
                        Close
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  );
};

export default Admin;
