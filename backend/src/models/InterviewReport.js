const pool = require('../config/database');

const InterviewReport = {
  async create({ roomId, candidateId, interviewerId, score, feedback, privateNotes, durationMinutes }) {
    const [result] = await pool.execute(
      `INSERT INTO interview_reports
       (room_id, candidate_id, interviewer_id, score, feedback, private_notes, duration_minutes)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
       score = VALUES(score), feedback = VALUES(feedback),
       private_notes = VALUES(private_notes), duration_minutes = VALUES(duration_minutes)`,
      [roomId, candidateId, interviewerId, score, feedback, privateNotes, durationMinutes]
    );
    return this.findByRoom(roomId);
  },

  async findByRoom(roomId) {
    const [rows] = await pool.execute(
      `SELECT ir.*, c.name as candidate_name, i.name as interviewer_name
       FROM interview_reports ir
       LEFT JOIN users c ON ir.candidate_id = c.id
       LEFT JOIN users i ON ir.interviewer_id = i.id
       WHERE ir.room_id = ?`,
      [roomId]
    );
    return rows[0] || null;
  },

  async getByCandidate(candidateId, { page = 1, limit = 10 } = {}) {
    const offset = (page - 1) * limit;
    const [countRows] = await pool.execute(
      'SELECT COUNT(*) as total FROM interview_reports WHERE candidate_id = ?',
      [candidateId]
    );
    const total = countRows[0].total;

    const [rows] = await pool.execute(
      `SELECT ir.*, r.title, r.room_code, r.created_at as interview_date
       FROM interview_reports ir
       JOIN rooms r ON ir.room_id = r.id
       WHERE ir.candidate_id = ?
       ORDER BY ir.created_at DESC
       LIMIT ? OFFSET ?`,
      [candidateId, limit, offset]
    );

    return { reports: rows, total, page, limit, totalPages: Math.ceil(total / limit) };
  },

  async getByInterviewer(interviewerId, { page = 1, limit = 10 } = {}) {
    const offset = (page - 1) * limit;
    const [rows] = await pool.execute(
      `SELECT ir.*, r.title, r.room_code, c.name as candidate_name
       FROM interview_reports ir
       JOIN rooms r ON ir.room_id = r.id
       LEFT JOIN users c ON ir.candidate_id = c.id
       WHERE ir.interviewer_id = ?
       ORDER BY ir.created_at DESC
       LIMIT ? OFFSET ?`,
      [interviewerId, limit, offset]
    );
    return { reports: rows };
  },
};

module.exports = InterviewReport;
