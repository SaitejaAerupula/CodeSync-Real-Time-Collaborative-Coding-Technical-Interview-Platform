import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, DoorOpen, Calendar, Trophy, Users, Clock } from 'lucide-react';
import Layout from '../components/Layout';
import Badge from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import Alert from '../components/Alert';
import { useAuth } from '../contexts/AuthContext';
import { roomAPI, analyticsAPI } from '../services/apiEndpoints';

const StatCard = ({ icon: Icon, label, value, color }) => (
  <div className="card flex items-center gap-4">
    <div className={`rounded-lg p-3 ${color}`}>
      <Icon className="h-6 w-6" />
    </div>
    <div>
      <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">{value ?? '—'}</p>
    </div>
  </div>
);

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [rooms, setRooms] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newRoom, setNewRoom] = useState({ title: '', problemId: '' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [roomsRes, statsRes] = await Promise.all([
        roomAPI.getMy({ limit: 10 }),
        analyticsAPI.getMy().catch(() => null),
      ]);
      setRooms(roomsRes.data.data.rooms || []);
      if (statsRes) setStats(statsRes.data.data.stats);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const payload = { title: newRoom.title || 'Coding Session' };
      if (newRoom.problemId) payload.problemId = parseInt(newRoom.problemId);
      const { data } = await roomAPI.create(payload);
      navigate(`/room/${data.data.room.room_code}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create room');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinRoom = (e) => {
    e.preventDefault();
    if (joinCode.trim()) {
      navigate(`/room/${joinCode.trim().toUpperCase()}`);
    }
  };

  const upcoming = rooms.filter((r) => r.status === 'waiting' || r.status === 'active');
  const completed = rooms.filter((r) => r.status === 'completed' || r.status === 'closed');

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Welcome back, {user?.name}
        </h1>
        <p className="text-gray-600 dark:text-gray-400 capitalize">
          {user?.role} Dashboard
        </p>
      </div>

      {error && <div className="mb-4"><Alert type="error" message={error} onClose={() => setError('')} /></div>}

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {user?.role === 'candidate' ? (
          <>
            <StatCard icon={Calendar} label="Upcoming" value={stats?.interviews?.upcoming ?? upcoming.length} color="bg-blue-100 text-blue-600 dark:bg-blue-900/30" />
            <StatCard icon={Trophy} label="Completed" value={stats?.interviews?.completed ?? completed.length} color="bg-green-100 text-green-600 dark:bg-green-900/30" />
            <StatCard icon={Clock} label="Avg Score" value={stats?.performance?.avgScore ?? 'N/A'} color="bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30" />
            <StatCard icon={Users} label="Accuracy" value={stats?.executions?.accuracy ? `${stats.executions.accuracy}%` : 'N/A'} color="bg-purple-100 text-purple-600 dark:bg-purple-900/30" />
          </>
        ) : (
          <>
            <StatCard icon={DoorOpen} label="Total Rooms" value={stats?.rooms?.total ?? rooms.length} color="bg-blue-100 text-blue-600 dark:bg-blue-900/30" />
            <StatCard icon={Trophy} label="Completed" value={stats?.rooms?.completed ?? completed.length} color="bg-green-100 text-green-600 dark:bg-green-900/30" />
            <StatCard icon={Users} label="Candidates" value={stats?.uniqueCandidates ?? '—'} color="bg-purple-100 text-purple-600 dark:bg-purple-900/30" />
            <StatCard icon={Clock} label="Avg Score Given" value={stats?.reports?.avgScore ?? 'N/A'} color="bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30" />
          </>
        )}
      </div>

      <div className="mb-8 grid gap-4 md:grid-cols-2">
        <div className="card">
          <h2 className="mb-4 text-lg font-semibold">Quick Actions</h2>
          <div className="space-y-3">
            {(user?.role === 'interviewer' || user?.role === 'admin') && (
              <button onClick={() => setShowCreate(!showCreate)} className="btn-primary w-full">
                <Plus className="h-4 w-4" /> Create Coding Room
              </button>
            )}
            <form onSubmit={handleJoinRoom} className="flex gap-2">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Enter room code"
                className="input flex-1"
                maxLength={8}
              />
              <button type="submit" className="btn-secondary">
                <DoorOpen className="h-4 w-4" /> Join
              </button>
            </form>
          </div>

          {showCreate && (
            <form onSubmit={handleCreateRoom} className="mt-4 space-y-3 border-t border-gray-200 pt-4 dark:border-gray-700">
              <input
                value={newRoom.title}
                onChange={(e) => setNewRoom({ ...newRoom, title: e.target.value })}
                placeholder="Room title"
                className="input"
              />
              <input
                value={newRoom.problemId}
                onChange={(e) => setNewRoom({ ...newRoom, problemId: e.target.value })}
                placeholder="Problem ID (optional)"
                className="input"
                type="number"
              />
              <button type="submit" className="btn-primary w-full" disabled={creating}>
                {creating ? <LoadingSpinner size="sm" /> : 'Create Room'}
              </button>
            </form>
          )}
        </div>

        <div className="card">
          <h2 className="mb-4 text-lg font-semibold">Upcoming Sessions</h2>
          {upcoming.length === 0 ? (
            <p className="text-sm text-gray-400">No upcoming sessions</p>
          ) : (
            <ul className="space-y-3">
              {upcoming.slice(0, 5).map((room) => (
                <li key={room.id} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">{room.title}</p>
                    <p className="text-xs text-gray-400">{room.room_code}</p>
                  </div>
                  <Link to={`/room/${room.room_code}`} className="btn-primary text-xs">
                    Enter
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card">
        <h2 className="mb-4 text-lg font-semibold">Recent Sessions</h2>
        {rooms.length === 0 ? (
          <p className="text-sm text-gray-400">No sessions yet. Create or join a room to get started.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left dark:border-gray-700">
                  <th className="pb-3 font-medium text-gray-500">Title</th>
                  <th className="pb-3 font-medium text-gray-500">Code</th>
                  <th className="pb-3 font-medium text-gray-500">Status</th>
                  <th className="pb-3 font-medium text-gray-500">Date</th>
                  <th className="pb-3 font-medium text-gray-500"></th>
                </tr>
              </thead>
              <tbody>
                {rooms.map((room) => (
                  <tr key={room.id} className="border-b border-gray-100 dark:border-gray-800">
                    <td className="py-3">{room.title}</td>
                    <td className="py-3 font-mono text-xs">{room.room_code}</td>
                    <td className="py-3"><Badge variant={room.status}>{room.status}</Badge></td>
                    <td className="py-3 text-gray-400">{new Date(room.created_at).toLocaleDateString()}</td>
                    <td className="py-3">
                      <Link to={`/room/${room.room_code}`} className="text-brand-600 hover:underline text-xs mr-2">
                        Open
                      </Link>
                      {(room.status === 'completed' || room.status === 'closed') && (
                        <Link to={`/replay/${room.room_code}`} className="text-purple-600 hover:underline text-xs">
                          Replay
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Dashboard;
