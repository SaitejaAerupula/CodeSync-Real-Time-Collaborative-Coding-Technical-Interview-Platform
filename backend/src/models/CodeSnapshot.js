const pool = require('../config/database');

const CodeSnapshot = {
  async create({ roomId, userId, codeContent, language }) {
    const [result] = await pool.execute(
      'INSERT INTO code_snapshots (room_id, user_id, code_content, language) VALUES (?, ?, ?, ?)',
      [roomId, userId, codeContent, language]
    );
    return { id: result.insertId, room_id: roomId, code_content: codeContent, language };
  },

  async getByRoom(roomId, { limit = 50 } = {}) {
    const [rows] = await pool.execute(
      `SELECT cs.*, u.name as user_name
       FROM code_snapshots cs
       LEFT JOIN users u ON cs.user_id = u.id
       WHERE cs.room_id = ?
       ORDER BY cs.created_at DESC
       LIMIT ?`,
      [roomId, limit]
    );
    return rows;
  },

  async getLatest(roomId) {
    const [rows] = await pool.execute(
      'SELECT * FROM code_snapshots WHERE room_id = ? ORDER BY created_at DESC LIMIT 1',
      [roomId]
    );
    return rows[0] || null;
  },
};

module.exports = CodeSnapshot;
