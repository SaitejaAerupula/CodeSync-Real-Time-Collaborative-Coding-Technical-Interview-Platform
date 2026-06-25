const pool = require('../config/database');

const Problem = {
  async create({ title, description, difficulty, category, starterCode, testCases, createdBy }) {
    const [result] = await pool.execute(
      `INSERT INTO problems (title, description, difficulty, category, starter_code, test_cases, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        title,
        description,
        difficulty,
        category,
        JSON.stringify(starterCode || {}),
        JSON.stringify(testCases || []),
        createdBy,
      ]
    );
    return this.findById(result.insertId);
  },

  async findById(id) {
    const [rows] = await pool.execute('SELECT * FROM problems WHERE id = ?', [id]);
    if (!rows[0]) return null;
    return this._parse(rows[0]);
  },

  _parse(row) {
    return {
      ...row,
      starter_code: typeof row.starter_code === 'string' ? JSON.parse(row.starter_code) : row.starter_code,
      test_cases: typeof row.test_cases === 'string' ? JSON.parse(row.test_cases) : row.test_cases,
    };
  },

  async findAll({ page = 1, limit = 10, difficulty, category, search } = {}) {
    const offset = (page - 1) * limit;
    let query = 'SELECT * FROM problems WHERE 1=1';
    const params = [];

    if (difficulty) { query += ' AND difficulty = ?'; params.push(difficulty); }
    if (category) { query += ' AND category = ?'; params.push(category); }
    if (search) {
      query += ' AND (title LIKE ? OR description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    const countParams = [...params];
    const [countRows] = await pool.execute(
      query.replace('SELECT *', 'SELECT COUNT(*) as total'),
      countParams
    );
    const total = countRows[0].total;

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    const [rows] = await pool.execute(query, params);

    return {
      problems: rows.map((r) => this._parse(r)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  },

  async update(id, data) {
    const fields = [];
    const params = [];
    const allowed = ['title', 'description', 'difficulty', 'category', 'starter_code', 'test_cases'];

    for (const key of allowed) {
      if (data[key] !== undefined) {
        fields.push(`${key} = ?`);
        params.push(
          key === 'starter_code' || key === 'test_cases' ? JSON.stringify(data[key]) : data[key]
        );
      }
    }

    if (fields.length === 0) return this.findById(id);

    params.push(id);
    await pool.execute(`UPDATE problems SET ${fields.join(', ')} WHERE id = ?`, params);
    return this.findById(id);
  },

  async delete(id) {
    const [result] = await pool.execute('DELETE FROM problems WHERE id = ?', [id]);
    return result.affectedRows > 0;
  },
};

module.exports = Problem;
