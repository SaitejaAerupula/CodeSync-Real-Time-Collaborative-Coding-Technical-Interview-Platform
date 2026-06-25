const pool = require('../config/database');
const { generateRoomCode } = require('../utils/helpers');

const Room = {
  async create({ title, createdBy, problemId, scheduledAt }) {
    let roomCode;
    let exists = true;
    while (exists) {
      roomCode = generateRoomCode();
      const [rows] = await pool.execute('SELECT id FROM rooms WHERE room_code = ?', [roomCode]);
      exists = rows.length > 0;
    }

    const [result] = await pool.execute(
      `INSERT INTO rooms (room_code, title, created_by, problem_id, scheduled_at, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [roomCode, title, createdBy, problemId || null, scheduledAt || null, scheduledAt ? 'waiting' : 'active']
    );

    await pool.execute(
      'INSERT INTO participants (room_id, user_id, role) VALUES (?, ?, ?)',
      [result.insertId, createdBy, 'host']
    );

    return this.findById(result.insertId);
  },

  async findById(id) {
    const [rows] = await pool.execute(
      `SELECT r.*, u.name as creator_name, p.title as problem_title
       FROM rooms r
       LEFT JOIN users u ON r.created_by = u.id
       LEFT JOIN problems p ON r.problem_id = p.id
       WHERE r.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async findByCode(roomCode) {
    const [rows] = await pool.execute(
      `SELECT r.*, u.name as creator_name, p.title as problem_title, p.description as problem_description,
              p.difficulty, p.category, p.starter_code, p.test_cases
       FROM rooms r
       LEFT JOIN users u ON r.created_by = u.id
       LEFT JOIN problems p ON r.problem_id = p.id
       WHERE r.room_code = ?`,
      [roomCode]
    );
    if (!rows[0]) return null;
    const room = rows[0];
    if (room.starter_code && typeof room.starter_code === 'string') {
      room.starter_code = JSON.parse(room.starter_code);
    }
    if (room.test_cases && typeof room.test_cases === 'string') {
      room.test_cases = JSON.parse(room.test_cases);
    }
    return room;
  },

  async updateStatus(id, status) {
    const updates = { status };
    if (status === 'active') {
      await pool.execute('UPDATE rooms SET status = ?, started_at = NOW() WHERE id = ?', [status, id]);
    } else if (status === 'completed' || status === 'closed') {
      await pool.execute('UPDATE rooms SET status = ?, ended_at = NOW() WHERE id = ?', [status, id]);
    } else {
      await pool.execute('UPDATE rooms SET status = ? WHERE id = ?', [status, id]);
    }
    return this.findById(id);
  },

  async getUserRooms(userId, { status, page = 1, limit = 10 } = {}) {
    const offset = (page - 1) * limit;
    let query = `
      SELECT r.*, p.title as problem_title, pt.role as participant_role
      FROM rooms r
      JOIN participants pt ON r.id = pt.room_id
      LEFT JOIN problems p ON r.problem_id = p.id
      WHERE pt.user_id = ?
    `;
    const params = [userId];

    if (status) {
      query += ' AND r.status = ?';
      params.push(status);
    }

    const countQuery = query.replace(
      /SELECT r\.\*, p\.title as problem_title, pt\.role as participant_role/,
      'SELECT COUNT(*) as total'
    );
    const [countRows] = await pool.execute(countQuery, params);
    const total = countRows[0].total;

    query += ' ORDER BY r.created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    const [rows] = await pool.execute(query, params);

    return { rooms: rows, total, page, limit, totalPages: Math.ceil(total / limit) };
  },

  async getParticipants(roomId) {
    const [rows] = await pool.execute(
      `SELECT pt.*, u.name, u.email, u.role as user_role
       FROM participants pt
       JOIN users u ON pt.user_id = u.id
       WHERE pt.room_id = ? AND pt.left_at IS NULL`,
      [roomId]
    );
    return rows;
  },

  async addParticipant(roomId, userId, role = 'candidate') {
    const [existing] = await pool.execute(
      'SELECT * FROM participants WHERE room_id = ? AND user_id = ?',
      [roomId, userId]
    );

    if (existing.length > 0) {
      if (existing[0].left_at) {
        await pool.execute(
          'UPDATE participants SET left_at = NULL, role = ?, joined_at = NOW() WHERE id = ?',
          [role, existing[0].id]
        );
      }
      return existing[0];
    }

    const [result] = await pool.execute(
      'INSERT INTO participants (room_id, user_id, role) VALUES (?, ?, ?)',
      [roomId, userId, role]
    );
    return { id: result.insertId, room_id: roomId, user_id: userId, role };
  },

  async removeParticipant(roomId, userId) {
    await pool.execute(
      'UPDATE participants SET left_at = NOW() WHERE room_id = ? AND user_id = ?',
      [roomId, userId]
    );
  },

  async getAll({ page = 1, limit = 10, status } = {}) {
    const offset = (page - 1) * limit;
    let query = `
      SELECT r.*, u.name as creator_name
      FROM rooms r
      JOIN users u ON r.created_by = u.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ' AND r.status = ?';
      params.push(status);
    }

    const [countRows] = await pool.execute(
      `SELECT COUNT(*) as total FROM rooms r WHERE 1=1${status ? ' AND r.status = ?' : ''}`,
      status ? [status] : []
    );
    const total = countRows[0].total;

    query += ' ORDER BY r.created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    const [rows] = await pool.execute(query, params);

    return { rooms: rows, total, page, limit, totalPages: Math.ceil(total / limit) };
  },
};

module.exports = Room;
