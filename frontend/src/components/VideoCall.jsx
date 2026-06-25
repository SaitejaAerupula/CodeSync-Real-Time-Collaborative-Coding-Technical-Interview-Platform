import { useEffect, useRef, useState } from 'react';
import { Video, VideoOff, Mic, MicOff, PhoneOff } from 'lucide-react';
import { getSocket } from '../services/socket';
import { useAuth } from '../contexts/AuthContext';

const ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }];

const VideoCall = ({ roomId, roomCode }) => {
  const { user } = useAuth();
  const localVideoRef = useRef(null);
  const peersRef = useRef(new Map());
  const localStreamRef = useRef(null);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [connected, setConnected] = useState(false);
  const [remoteStreams, setRemoteStreams] = useState([]);

  useEffect(() => {
    if (!roomId) return;

    let mounted = true;
    const socket = getSocket();

    const createPeerConnection = (remoteUserId) => {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('webrtcIceCandidate', {
            roomId,
            candidate: event.candidate,
            targetId: remoteUserId,
          });
        }
      };

      pc.ontrack = (event) => {
        setRemoteStreams((prev) => {
          const exists = prev.find((s) => s.userId === remoteUserId);
          if (exists) {
            return prev.map((s) =>
              s.userId === remoteUserId ? { ...s, stream: event.streams[0] } : s
            );
          }
          return [...prev, { userId: remoteUserId, stream: event.streams[0] }];
        });
      };

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current);
        });
      }

      peersRef.current.set(remoteUserId, pc);
      return pc;
    };

    const init = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (!mounted) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;
        setConnected(true);
      } catch {
        setConnected(false);
      }
    };

    init();

    const onOffer = async ({ offer, senderId }) => {
      if (senderId === user.id) return;
      let pc = peersRef.current.get(senderId);
      if (!pc) pc = createPeerConnection(senderId);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('webrtcAnswer', { roomId, answer, targetId: senderId });
    };

    const onAnswer = async ({ answer, senderId, targetId }) => {
      if (targetId !== user.id) return;
      const pc = peersRef.current.get(senderId);
      if (pc) await pc.setRemoteDescription(new RTCSessionDescription(answer));
    };

    const onIce = async ({ candidate, senderId, targetId }) => {
      if (targetId && targetId !== user.id) return;
      const pc = peersRef.current.get(senderId);
      if (pc && candidate) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {
          // ignore stale candidates
        }
      }
    };

    const onLeave = ({ userId }) => {
      const pc = peersRef.current.get(userId);
      pc?.close();
      peersRef.current.delete(userId);
      setRemoteStreams((prev) => prev.filter((s) => s.userId !== userId));
    };

    socket.on('webrtcOffer', onOffer);
    socket.on('webrtcAnswer', onAnswer);
    socket.on('webrtcIceCandidate', onIce);
    socket.on('webrtcLeave', onLeave);
    socket.on('userJoined', async ({ user: joinedUser }) => {
      if (joinedUser.id === user.id || !localStreamRef.current) return;
      const pc = createPeerConnection(joinedUser.id);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit('webrtcOffer', { roomId, offer });
    });

    return () => {
      mounted = false;
      socket.off('webrtcOffer', onOffer);
      socket.off('webrtcAnswer', onAnswer);
      socket.off('webrtcIceCandidate', onIce);
      socket.off('webrtcLeave', onLeave);
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      peersRef.current.forEach((pc) => pc.close());
      peersRef.current.clear();
      socket.emit('webrtcLeave', { roomId });
    };
  }, [roomId, user?.id]);

  const toggleVideo = () => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setVideoEnabled(track.enabled);
    }
  };

  const toggleAudio = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setAudioEnabled(track.enabled);
    }
  };

  const endCall = () => {
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    getSocket()?.emit('webrtcLeave', { roomId });
    setConnected(false);
  };

  return (
    <div className="flex h-full flex-col rounded-xl border border-gray-200 dark:border-gray-700">
      <div className="border-b border-gray-200 px-4 py-2 dark:border-gray-700">
        <h3 className="text-sm font-semibold">Video Interview</h3>
        {!connected && (
          <p className="text-xs text-yellow-600">Camera/mic access required for video call</p>
        )}
      </div>

      <div className="grid flex-1 grid-cols-2 gap-2 p-2">
        <div className="relative overflow-hidden rounded-lg bg-gray-900">
          <video ref={localVideoRef} autoPlay muted playsInline className="h-full w-full object-cover" />
          <span className="absolute bottom-1 left-1 rounded bg-black/60 px-2 py-0.5 text-xs text-white">You</span>
        </div>
        {remoteStreams.map(({ userId, stream }) => (
          <RemoteVideo key={userId} stream={stream} userId={userId} />
        ))}
        {remoteStreams.length === 0 && (
          <div className="flex items-center justify-center rounded-lg bg-gray-800 text-xs text-gray-400">
            Waiting for participants...
          </div>
        )}
      </div>

      <div className="flex justify-center gap-2 border-t border-gray-200 p-3 dark:border-gray-700">
        <button onClick={toggleVideo} className={`btn-ghost rounded-full p-3 ${!videoEnabled ? 'bg-red-100' : ''}`}>
          {videoEnabled ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5 text-red-500" />}
        </button>
        <button onClick={toggleAudio} className={`btn-ghost rounded-full p-3 ${!audioEnabled ? 'bg-red-100' : ''}`}>
          {audioEnabled ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5 text-red-500" />}
        </button>
        <button onClick={endCall} className="btn-danger rounded-full p-3">
          <PhoneOff className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};

const RemoteVideo = ({ stream, userId }) => {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && stream) ref.current.srcObject = stream;
  }, [stream]);
  return (
    <div className="relative overflow-hidden rounded-lg bg-gray-900">
      <video ref={ref} autoPlay playsInline className="h-full w-full object-cover" />
      <span className="absolute bottom-1 left-1 rounded bg-black/60 px-2 py-0.5 text-xs text-white">
        Participant {userId}
      </span>
    </div>
  );
};

export default VideoCall;
