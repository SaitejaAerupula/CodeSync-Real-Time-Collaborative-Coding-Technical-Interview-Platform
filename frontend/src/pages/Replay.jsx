import { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Play, Pause, SkipBack, SkipForward, ArrowLeft, Code2, MessageCircle } from 'lucide-react';
import Layout from '../components/Layout';
import LoadingSpinner from '../components/LoadingSpinner';
import Alert from '../components/Alert';
import { roomAPI } from '../services/apiEndpoints';

const Replay = () => {
  const { roomCode } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    roomAPI.getReplay(roomCode)
      .then(({ data: res }) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load replay'))
      .finally(() => setLoading(false));
  }, [roomCode]);

  const timeline = data?.replay?.timeline || [];

  const currentState = useMemo(() => {
    const events = timeline.slice(0, currentIndex + 1);
    let code = '';
    let language = 'javascript';
    const chat = [];

    events.forEach((ev) => {
      if (ev.type === 'code_change') {
        code = ev.data?.code || code;
        language = ev.data?.language || language;
      }
      if (ev.type === 'chat') {
        chat.push(ev);
      }
    });

    return { code, language, chat, event: timeline[currentIndex] };
  }, [timeline, currentIndex]);

  useEffect(() => {
    if (!playing || timeline.length === 0) return;
    const interval = setInterval(() => {
      setCurrentIndex((i) => {
        if (i >= timeline.length - 1) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, 1500);
    return () => clearInterval(interval);
  }, [playing, timeline.length]);

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <Alert type="error" message={error} />
        <Link to="/dashboard" className="btn-primary mt-4 inline-flex">Back to Dashboard</Link>
      </Layout>
    );
  }

  const progress = timeline.length ? ((currentIndex + 1) / timeline.length) * 100 : 0;

  return (
    <Layout>
      <div className="mb-6 flex items-center gap-4">
        <Link to="/dashboard" className="btn-ghost p-2"><ArrowLeft className="h-5 w-5" /></Link>
        <div>
          <h1 className="text-xl font-bold">Interview Replay</h1>
          <p className="text-sm text-gray-500">
            {data?.room?.title} · {data?.room?.room_code} · {timeline.length} events
          </p>
        </div>
      </div>

      <div className="card mb-4">
        <div className="mb-3 flex items-center gap-3">
          <button onClick={() => setCurrentIndex(0)} className="btn-ghost p-2"><SkipBack className="h-4 w-4" /></button>
          <button
            onClick={() => setPlaying(!playing)}
            className="btn-primary rounded-full p-3"
            disabled={timeline.length === 0}
          >
            {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
          </button>
          <button
            onClick={() => setCurrentIndex(Math.min(currentIndex + 1, timeline.length - 1))}
            className="btn-ghost p-2"
            disabled={currentIndex >= timeline.length - 1}
          >
            <SkipForward className="h-4 w-4" />
          </button>
          <span className="text-sm text-gray-500">
            {currentIndex + 1} / {timeline.length}
          </span>
          {currentState.event && (
            <span className="badge bg-brand-100 text-brand-700 capitalize">
              {currentState.event.type.replace('_', ' ')} · {currentState.event.userName}
            </span>
          )}
        </div>
        <input
          type="range"
          min={0}
          max={Math.max(0, timeline.length - 1)}
          value={currentIndex}
          onChange={(e) => { setCurrentIndex(parseInt(e.target.value)); setPlaying(false); }}
          className="w-full"
        />
        <div className="mt-1 h-1 rounded-full bg-gray-200 dark:bg-gray-700">
          <div className="h-1 rounded-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <Code2 className="h-4 w-4" /> Code at this moment
          </div>
          <pre className="max-h-96 overflow-auto rounded-lg bg-gray-900 p-4 font-mono text-sm text-green-400">
            {currentState.code || '// No code yet at this point in the session'}
          </pre>
          <p className="mt-2 text-xs text-gray-400">Language: {currentState.language}</p>
        </div>

        <div className="card">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <MessageCircle className="h-4 w-4" /> Chat timeline
          </div>
          <div className="max-h-96 space-y-2 overflow-y-auto">
            {currentState.chat.length === 0 ? (
              <p className="text-sm text-gray-400">No chat messages yet</p>
            ) : (
              currentState.chat.map((ev, i) => (
                <div key={i} className="text-sm">
                  <span className="font-medium text-brand-600">{ev.userName}: </span>
                  <span className="text-gray-600 dark:text-gray-400">{ev.data?.message}</span>
                  <span className="ml-2 text-xs text-gray-400">
                    {new Date(ev.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="card mt-4">
        <h3 className="mb-3 text-sm font-semibold">Full Event Timeline</h3>
        <div className="max-h-48 space-y-1 overflow-y-auto">
          {timeline.map((ev, i) => (
            <button
              key={i}
              onClick={() => { setCurrentIndex(i); setPlaying(false); }}
              className={`flex w-full items-center gap-2 rounded px-2 py-1 text-left text-xs ${
                i === currentIndex ? 'bg-brand-100 dark:bg-brand-900/30' : 'hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}
            >
              <span className="w-16 shrink-0 text-gray-400">{new Date(ev.timestamp).toLocaleTimeString()}</span>
              <span className="badge capitalize">{ev.type.replace('_', ' ')}</span>
              <span className="truncate text-gray-600 dark:text-gray-400">{ev.userName}</span>
            </button>
          ))}
        </div>
      </div>
    </Layout>
  );
};

export default Replay;
