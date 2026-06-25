const pool = require('../config/database');

const User = {
  async create({ name, email, password, role = 'candidate' }) {
    const [result] = await pool.execute(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name, email, password, role]
    );
    return this.findById(result.insertId);
  },

  async findById(id) {
    const [rows] = await pool.execute(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
      [id]
    );
    return rows[0] || null;
  },

  async findByEmail(email) {
    const [rows] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
    return rows[0] || null;
  },

  async findAll({ page = 1, limit = 10, role, search } = {}) {
    const offset = (page - 1) * limit;
    let query = 'SELECT id, name, email, role, created_at FROM users WHERE 1=1';
    const params = [];

    if (role) {
      query += ' AND role = ?';
      params.push(role);
    }
    if (search) {
      query += ' AND (name LIKE ? OR email LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    const countQuery = query.replace(
      'SELECT id, name, email, role, created_at',
      'SELECT COUNT(*) as total'
    );
    const [countRows] = await pool.execute(countQuery, params);
    const total = countRows[0].total;

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    const [rows] = await pool.execute(query, params);

    return { users: rows, total, page, limit, totalPages: Math.ceil(total / limit) };
  },

  async update(id, { name, email, role }) {
    const fields = [];
    const params = [];

    if (name) { fields.push('name = ?'); params.push(name); }
    if (email) { fields.push('email = ?'); params.push(email); }
    if (role) { fields.push('role = ?'); params.push(role); }

    if (fields.length === 0) return this.findById(id);

    params.push(id);
    await pool.execute(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, params);
    return this.findById(id);
  },

  async delete(id) {
    const [result] = await pool.execute('DELETE FROM users WHERE id = ?', [id]);
    return result.affectedRows > 0;
  },

  async getStats() {
    const [rows] = await pool.execute(
      `SELECT role, COUNT(*) as count FROM users GROUP BY role`
    );
    const [total] = await pool.execute('SELECT COUNT(*) as total FROM users');
    return { byRole: rows, total: total[0].total };
  },
};

module.exports = User;
