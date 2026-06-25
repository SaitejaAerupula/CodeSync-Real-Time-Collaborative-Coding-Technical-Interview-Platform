import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, XCircle, Star, Code2, Pencil, Video, Bot, History } from 'lucide-react';
import CodeEditor from '../components/CodeEditor';
import ChatPanel from '../components/ChatPanel';
import PresencePanel from '../components/PresencePanel';
import Whiteboard from '../components/Whiteboard';
import VideoCall from '../components/VideoCall';
import AIAssistant from '../components/AIAssistant';
import ProblemRunner from '../components/ProblemRunner';
import LoadingSpinner from '../components/LoadingSpinner';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import { useAuth } from '../contexts/AuthContext';
import { roomAPI } from '../services/apiEndpoints';
import { connectSocket, disconnectSocket, getSocket } from '../services/socket';

const TABS = [
  { id: 'code', label: 'Code', icon: Code2 },
  { id: 'whiteboard', label: 'Whiteboard', icon: Pencil },
  { id: 'video', label: 'Video', icon: Video },
  { id: 'ai', label: 'AI Assistant', icon: Bot },
];

const Room = () => {
  const { roomCode } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [room, setRoom] = useState(null);
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [messages, setMessages] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [whiteboardStrokes, setWhiteboardStrokes] = useState([]);
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState('');
  const [typingUsers, setTypingUsers] = useState([]);
  const [executions, setExecutions] = useState([]);
  const [showReport, setShowReport] = useState(false);
  const [activeTab, setActiveTab] = useState('code');
  const [report, setReport] = useState({ score: 7, feedback: '', privateNotes: '', candidateId: '' });

  const isRemoteChange = useRef(false);
  const codeChangeTimeout = useRef(null);

  const initRoom = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      const socket = connectSocket(token);

      socket.emit('joinRoom', { roomCode }, (response) => {
        if (!response?.success) {
          setAlert(response?.message || 'Failed to join room');
          setLoading(false);
          return;
        }

        setRoom(response.room);
        setMessages(response.messages || []);
        setParticipants(response.participants || []);
        setWhiteboardStrokes(response.whiteboardStrokes || []);
        if (response.code) setCode(response.code);
        if (response.language) setLanguage(response.language);

        if (response.room?.starter_code) {
          const starter = typeof response.room.starter_code === 'string'
            ? JSON.parse(response.room.starter_code)
            : response.room.starter_code;
          if (!response.code && starter) {
            setCode(starter.javascript || starter.python || starter.java || '');
          }
        }

        setLoading(false);
      });

      socket.on('codeChange', ({ code: newCode, language: lang }) => {
        isRemoteChange.current = true;
        setCode(newCode);
        if (lang) setLanguage(lang);
        isRemoteChange.current = false;
      });

      socket.on('chatMessage', ({ message }) => setMessages((prev) => [...prev, message]));
      socket.on('userJoined', ({ participants: p }) => setParticipants(p));
      socket.on('userLeft', ({ participants: p }) => setParticipants(p));
      socket.on('userTyping', ({ userName, isTyping }) => {
        setTypingUsers((prev) =>
          isTyping ? [...new Set([...prev, userName])] : prev.filter((n) => n !== userName)
        );
      });

      socket.on('codeRunResult', ({ execution }) => {
        setExecutions((prev) => [execution, ...prev]);
        if (execution.user_id === user?.id) {
          setOutput(execution.output || '');
          setError(execution.error || '');
          setRunning(false);
        }
      });

      socket.on('roomClosed', () => {
        setAlert('Room has been closed');
        setTimeout(() => navigate('/dashboard'), 2000);
      });

      const { data } = await roomAPI.get(roomCode);
      setExecutions(data.data.executions || []);
      const candidate = data.data.participants?.find((p) => p.role === 'candidate');
      if (candidate) setReport((r) => ({ ...r, candidateId: candidate.user_id }));
    } catch (err) {
      setAlert(err.response?.data?.message || 'Failed to load room');
      setLoading(false);
    }
  }, [roomCode, user?.id, navigate]);

  useEffect(() => {
    initRoom();
    return () => {
      getSocket()?.emit('leaveRoom', { roomCode });
      disconnectSocket();
    };
  }, [initRoom, roomCode]);

  const handleCodeChange = (newCode, lang) => {
    setCode(newCode);
    if (lang) setLanguage(lang);
    if (isRemoteChange.current) return;
    clearTimeout(codeChangeTimeout.current);
    codeChangeTimeout.current = setTimeout(() => {
      getSocket()?.emit('codeChange', { roomCode, code: newCode, language: lang, save: true });
    }, 300);
  };

  const handleRun = (runCode, lang) => {
    setRunning(true);
    setOutput('');
    setError('');
    getSocket()?.emit('codeRun', { roomCode, code: runCode, language: lang }, (response) => {
      if (!response?.success) {
        setError(response?.message || 'Execution failed');
        setRunning(false);
      }
    });
  };

  const handleCloseRoom = async () => {
    try {
      await roomAPI.close(roomCode);
      getSocket()?.emit('roomClosed', { roomCode });
      navigate('/dashboard');
    } catch (err) {
      setAlert(err.response?.data?.message || 'Failed to close room');
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    try {
      await roomAPI.submitReport(roomCode, {
        ...report,
        score: parseFloat(report.score),
        candidateId: parseInt(report.candidateId),
      });
      setShowReport(false);
      setAlert('Interview report submitted successfully');
    } catch (err) {
      setAlert(err.response?.data?.message || 'Failed to submit report');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const isInterviewer = user?.role === 'interviewer' || user?.role === 'admin';

  return (
    <div className="flex h-screen flex-col bg-gray-50 dark:bg-gray-950">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/dashboard')} className="btn-ghost p-2">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="font-semibold text-gray-900 dark:text-white">{room?.title || 'Coding Room'}</h1>
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <span className="font-mono">{roomCode}</span>
              {room?.status && <Badge variant={room.status}>{room.status}</Badge>}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Link to={`/replay/${roomCode}`} className="btn-ghost text-xs">
            <History className="h-4 w-4" /> Replay
          </Link>
          {isInterviewer && (
            <>
              <button onClick={() => setShowReport(true)} className="btn-secondary text-xs">
                <Star className="h-4 w-4" /> Rate
              </button>
              <button onClick={handleCloseRoom} className="btn-danger text-xs">
                <XCircle className="h-4 w-4" /> Close
              </button>
            </>
          )}
        </div>
      </header>

      {alert && (
        <div className="px-4 pt-4">
          <Alert type="info" message={alert} onClose={() => setAlert('')} />
        </div>
      )}

      <div className="flex border-b border-gray-200 bg-white px-4 dark:border-gray-800 dark:bg-gray-900">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === id
                ? 'border-brand-600 text-brand-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      <div className="flex flex-1 overflow-hidden">
        <div className="flex flex-1 flex-col overflow-hidden p-4 lg:w-2/3">
          {activeTab === 'code' && (
            <>
              {room?.problem_description && (
                <div className="mb-4 max-h-28 overflow-y-auto rounded-lg border border-gray-200 bg-white p-3 text-sm dark:border-gray-700 dark:bg-gray-900">
                  <h3 className="font-semibold">{room.problem_title}</h3>
                  <pre className="whitespace-pre-wrap text-gray-600 dark:text-gray-400">{room.problem_description}</pre>
                </div>
              )}
              <div className="mb-4 min-h-[280px] flex-1">
                <CodeEditor
                  code={code}
                  language={language}
                  onChange={handleCodeChange}
                  onRun={handleRun}
                  onSave={(c, l) => getSocket()?.emit('codeChange', { roomCode, code: c, language: l, save: true })}
                  running={running}
                  output={output}
                  error={error}
                />
              </div>
              <ProblemRunner
                roomCode={roomCode}
                code={code}
                language={language}
                problemId={room?.problem_id}
              />
            </>
          )}
          {activeTab === 'whiteboard' && (
            <Whiteboard roomCode={roomCode} initialStrokes={whiteboardStrokes} />
          )}
          {activeTab === 'video' && (
            <VideoCall roomId={room?.id} roomCode={roomCode} />
          )}
          {activeTab === 'ai' && (
            <AIAssistant
              code={code}
              language={language}
              problemId={room?.problem_id}
              problemCategory={room?.category}
              problemDifficulty={room?.difficulty}
              isInterviewer={isInterviewer}
            />
          )}
        </div>

        <div className="flex w-full flex-col gap-4 overflow-hidden border-l border-gray-200 p-4 dark:border-gray-800 lg:w-1/3">
          <PresencePanel participants={participants} />
          <div className="min-h-0 flex-1">
            <ChatPanel messages={messages} onSend={(msg) => getSocket()?.emit('chatMessage', { roomCode, message: msg })} typingUsers={typingUsers} />
          </div>
        </div>
      </div>

      {showReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card w-full max-w-md">
            <h3 className="mb-4 text-lg font-semibold">Submit Interview Report</h3>
            <form onSubmit={handleSubmitReport} className="space-y-3">
              <div>
                <label className="text-sm font-medium">Score (0-10)</label>
                <input type="number" min="0" max="10" step="0.5" value={report.score}
                  onChange={(e) => setReport({ ...report, score: e.target.value })} className="input" required />
              </div>
              <div>
                <label className="text-sm font-medium">Feedback</label>
                <textarea value={report.feedback} onChange={(e) => setReport({ ...report, feedback: e.target.value })}
                  className="input" rows={3} />
              </div>
              <div>
                <label className="text-sm font-medium">Private Notes</label>
                <textarea value={report.privateNotes} onChange={(e) => setReport({ ...report, privateNotes: e.target.value })}
                  className="input" rows={2} />
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowReport(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1">Submit</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Room;
