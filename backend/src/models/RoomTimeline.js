const pool = require('../config/database');

const RoomTimeline = {
  async create({ roomId, userId, eventType, eventData }) {
    const [result] = await pool.execute(
      `INSERT INTO room_timeline_events (room_id, user_id, event_type, event_data)
       VALUES (?, ?, ?, ?)`,
      [roomId, userId, eventType, JSON.stringify(eventData)]
    );
    return { id: result.insertId, event_type: eventType, event_data: eventData };
  },

  async getByRoom(roomId, { limit = 5000 } = {}) {
    const [rows] = await pool.execute(
      `SELECT rte.*, u.name as user_name
       FROM room_timeline_events rte
       LEFT JOIN users u ON rte.user_id = u.id
       WHERE rte.room_id = ?
       ORDER BY rte.created_at ASC
       LIMIT ?`,
      [roomId, limit]
    );
    return rows.map((r) => ({
      ...r,
      event_data: typeof r.event_data === 'string' ? JSON.parse(r.event_data) : r.event_data,
    }));
  },

  async buildReplayTimeline(roomId) {
    const events = await this.getByRoom(roomId);

    const [snapshots] = await pool.execute(
      `SELECT cs.*, u.name as user_name FROM code_snapshots cs
       LEFT JOIN users u ON cs.user_id = u.id
       WHERE cs.room_id = ? ORDER BY cs.created_at ASC`,
      [roomId]
    );

    const [messages] = await pool.execute(
      `SELECT m.*, u.name as sender_name FROM messages m
       LEFT JOIN users u ON m.sender_id = u.id
       WHERE m.room_id = ? ORDER BY m.created_at ASC`,
      [roomId]
    );

    const codeEvents = snapshots.map((s) => ({
      type: 'code_change',
      timestamp: s.created_at,
      userId: s.user_id,
      userName: s.user_name,
      data: { code: s.code_content, language: s.language },
    }));

    const chatEvents = messages.map((m) => ({
      type: 'chat',
      timestamp: m.created_at,
      userId: m.sender_id,
      userName: m.sender_name || 'System',
      data: { message: m.message, messageType: m.message_type },
    }));

    const otherEvents = events.map((e) => ({
      type: e.event_type,
      timestamp: e.created_at,
      userId: e.user_id,
      userName: e.user_name,
      data: e.event_data,
    }));

    const timeline = [...codeEvents, ...chatEvents, ...otherEvents].sort(
      (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
    );

    const startedAt = timeline[0]?.timestamp || new Date().toISOString();
    const durationMs = timeline.length
      ? new Date(timeline[timeline.length - 1].timestamp) - new Date(startedAt)
      : 0;

    return { timeline, startedAt, durationMs, totalEvents: timeline.length };
  },
};

module.exports = RoomTimeline;
