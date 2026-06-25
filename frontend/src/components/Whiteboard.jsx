import { useRef, useEffect, useState, useCallback } from 'react';
import { Eraser, Pencil } from 'lucide-react';
import { getSocket } from '../services/socket';

const COLORS = ['#6366f1', '#ef4444', '#22c55e', '#f59e0b', '#ffffff', '#000000'];

const Whiteboard = ({ roomCode, initialStrokes = [], readOnly = false }) => {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const lastPoint = useRef(null);
  const strokesRef = useRef(initialStrokes);
  const [color, setColor] = useState('#6366f1');
  const [lineWidth, setLineWidth] = useState(3);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#1e1e2e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    strokesRef.current.forEach((stroke) => {
      if (!stroke.points?.length) return;
      ctx.beginPath();
      ctx.strokeStyle = stroke.color || '#6366f1';
      ctx.lineWidth = stroke.width || 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      stroke.points.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
    });
  }, []);

  useEffect(() => {
    strokesRef.current = initialStrokes;
    redraw();
  }, [initialStrokes, redraw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const parent = canvas.parentElement;
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight || 400;
      redraw();
    };
    resize();
    window.addEventListener('resize', resize);

    const socket = getSocket();
    if (!socket) return () => window.removeEventListener('resize', resize);

    const onStroke = ({ stroke }) => {
      strokesRef.current = [...strokesRef.current, stroke];
      redraw();
    };
    const onClear = () => {
      strokesRef.current = [];
      redraw();
    };

    socket.on('whiteboardStroke', onStroke);
    socket.on('whiteboardClear', onClear);

    return () => {
      window.removeEventListener('resize', resize);
      socket.off('whiteboardStroke', onStroke);
      socket.off('whiteboardClear', onClear);
    };
  }, [redraw]);

  const getPoint = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const emitStroke = (stroke) => {
    const socket = getSocket();
    socket?.emit('whiteboardStroke', { roomCode, stroke });
    strokesRef.current = [...strokesRef.current, stroke];
    redraw();
  };

  const handleStart = (e) => {
    if (readOnly) return;
    e.preventDefault();
    drawing.current = true;
    lastPoint.current = getPoint(e);
  };

  const handleMove = (e) => {
    if (!drawing.current || readOnly) return;
    e.preventDefault();
    const point = getPoint(e);
    const stroke = {
      color,
      width: lineWidth,
      points: [lastPoint.current, point],
    };
    lastPoint.current = point;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
    ctx.lineTo(stroke.points[1].x, stroke.points[1].y);
    ctx.stroke();

    emitStroke(stroke);
  };

  const handleEnd = () => {
    drawing.current = false;
    lastPoint.current = null;
  };

  const handleClear = () => {
    if (readOnly) return;
    strokesRef.current = [];
    redraw();
    getSocket()?.emit('whiteboardClear', { roomCode });
  };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700">
      {!readOnly && (
        <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800">
          <Pencil className="h-4 w-4 text-gray-400" />
          {COLORS.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={`h-6 w-6 rounded-full border-2 ${color === c ? 'border-brand-500' : 'border-transparent'}`}
              style={{ backgroundColor: c }}
            />
          ))}
          <input
            type="range"
            min="1"
            max="12"
            value={lineWidth}
            onChange={(e) => setLineWidth(parseInt(e.target.value))}
            className="w-20"
          />
          <button onClick={handleClear} className="btn-secondary ml-auto text-xs">
            <Eraser className="h-3.5 w-3.5" /> Clear
          </button>
        </div>
      )}
      <div className="relative flex-1 min-h-[300px] bg-[#1e1e2e]">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 touch-none cursor-crosshair"
          onMouseDown={handleStart}
          onMouseMove={handleMove}
          onMouseUp={handleEnd}
          onMouseLeave={handleEnd}
          onTouchStart={handleStart}
          onTouchMove={handleMove}
          onTouchEnd={handleEnd}
        />
      </div>
    </div>
  );
};

export default Whiteboard;
