const pool = require('../config/database');

const Message = {
  async create({ roomId, senderId, message, messageType = 'user' }) {
    const [result] = await pool.execute(
      'INSERT INTO messages (room_id, sender_id, message, message_type) VALUES (?, ?, ?, ?)',
      [roomId, senderId, message, messageType]
    );
    return this.findById(result.insertId);
  },

  async findById(id) {
    const [rows] = await pool.execute(
      `SELECT m.*, u.name as sender_name
       FROM messages m
       LEFT JOIN users u ON m.sender_id = u.id
       WHERE m.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async getByRoom(roomId, { limit = 100, before } = {}) {
    let query = `
      SELECT m.*, u.name as sender_name
      FROM messages m
      LEFT JOIN users u ON m.sender_id = u.id
      WHERE m.room_id = ?
    `;
    const params = [roomId];

    if (before) {
      query += ' AND m.id < ?';
      params.push(before);
    }

    query += ' ORDER BY m.created_at ASC LIMIT ?';
    params.push(limit);

    const [rows] = await pool.execute(query, params);
    return rows;
  },
};

module.exports = Message;
