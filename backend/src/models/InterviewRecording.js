const pool = require('../config/database');

const InterviewRecording = {
  async create({ roomId, snapshotData, chatHistory, executionHistory, durationSeconds }) {
    const [result] = await pool.execute(
      `INSERT INTO interview_recordings
       (room_id, snapshot_data, chat_history, execution_history, duration_seconds)
       VALUES (?, ?, ?, ?, ?)`,
      [
        roomId,
        JSON.stringify(snapshotData),
        JSON.stringify(chatHistory),
        JSON.stringify(executionHistory),
        durationSeconds,
      ]
    );
    return { id: result.insertId, room_id: roomId };
  },

  async findByRoom(roomId) {
    const [rows] = await pool.execute(
      'SELECT * FROM interview_recordings WHERE room_id = ? ORDER BY created_at DESC LIMIT 1',
      [roomId]
    );
    if (!rows[0]) return null;
    const row = rows[0];
    return {
      ...row,
      snapshot_data: JSON.parse(row.snapshot_data),
      chat_history: row.chat_history ? JSON.parse(row.chat_history) : [],
      execution_history: row.execution_history ? JSON.parse(row.execution_history) : [],
    };
  },
};

module.exports = InterviewRecording;
