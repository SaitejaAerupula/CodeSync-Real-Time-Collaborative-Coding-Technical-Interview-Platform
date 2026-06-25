const pool = require('../config/database');

const AnalyticsService = {
  async getCandidateStats(userId) {
    const [interviews] = await pool.execute(
      `SELECT COUNT(*) as total,
              SUM(CASE WHEN r.status = 'completed' THEN 1 ELSE 0 END) as completed,
              SUM(CASE WHEN r.status = 'waiting' OR r.status = 'active' THEN 1 ELSE 0 END) as upcoming
       FROM rooms r
       JOIN participants p ON r.id = p.room_id
       WHERE p.user_id = ?`,
      [userId]
    );

    const [executions] = await pool.execute(
      `SELECT COUNT(*) as total,
              SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) as successful
       FROM code_executions WHERE user_id = ?`,
      [userId]
    );

    const [languages] = await pool.execute(
      `SELECT language, COUNT(*) as count
       FROM code_executions WHERE user_id = ?
       GROUP BY language`,
      [userId]
    );

    const [scores] = await pool.execute(
      `SELECT AVG(score) as avg_score, COUNT(*) as total_reports
       FROM interview_reports WHERE candidate_id = ?`,
      [userId]
    );

    const [recentReports] = await pool.execute(
      `SELECT ir.score, ir.created_at, r.title
       FROM interview_reports ir
       JOIN rooms r ON ir.room_id = r.id
       WHERE ir.candidate_id = ?
       ORDER BY ir.created_at DESC LIMIT 10`,
      [userId]
    );

    const totalExec = executions[0].total || 0;
    const successfulExec = executions[0].successful || 0;

    return {
      interviews: interviews[0],
      executions: {
        total: totalExec,
        successful: successfulExec,
        accuracy: totalExec > 0 ? Math.round((successfulExec / totalExec) * 100) : 0,
      },
      languages,
      performance: {
        avgScore: scores[0].avg_score ? parseFloat(scores[0].avg_score).toFixed(1) : null,
        totalReports: scores[0].total_reports || 0,
      },
      scoreTrend: recentReports.map((r) => ({
        date: r.created_at,
        score: parseFloat(r.score),
        title: r.title,
      })),
    };
  },

  async getInterviewerStats(userId) {
    const [rooms] = await pool.execute(
      `SELECT COUNT(*) as total,
              SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed
       FROM rooms WHERE created_by = ?`,
      [userId]
    );

    const [reports] = await pool.execute(
      `SELECT COUNT(*) as total, AVG(score) as avg_score
       FROM interview_reports WHERE interviewer_id = ?`,
      [userId]
    );

    const [candidates] = await pool.execute(
      `SELECT COUNT(DISTINCT candidate_id) as unique_candidates
       FROM interview_reports WHERE interviewer_id = ?`,
      [userId]
    );

    return {
      rooms: rooms[0],
      reports: {
        total: reports[0].total || 0,
        avgScore: reports[0].avg_score ? parseFloat(reports[0].avg_score).toFixed(1) : null,
      },
      uniqueCandidates: candidates[0].unique_candidates || 0,
    };
  },

  async getPlatformStats() {
    const [users] = await pool.execute('SELECT COUNT(*) as total FROM users');
    const [rooms] = await pool.execute(
      `SELECT COUNT(*) as total,
              SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
              SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed
       FROM rooms`
    );
    const [problems] = await pool.execute('SELECT COUNT(*) as total FROM problems');
    const [executions] = await pool.execute('SELECT COUNT(*) as total FROM code_executions');
    const [messages] = await pool.execute('SELECT COUNT(*) as total FROM messages');

    const [usersByRole] = await pool.execute(
      'SELECT role, COUNT(*) as count FROM users GROUP BY role'
    );

    const [problemsByCategory] = await pool.execute(
      'SELECT category, COUNT(*) as count FROM problems GROUP BY category'
    );

    const [problemsByDifficulty] = await pool.execute(
      'SELECT difficulty, COUNT(*) as count FROM problems GROUP BY difficulty'
    );

    const [roomsTrend] = await pool.execute(
      `SELECT DATE(created_at) as date, COUNT(*) as count
       FROM rooms
       WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
       GROUP BY DATE(created_at)
       ORDER BY date ASC`
    );

    return {
      users: users[0].total,
      rooms: rooms[0],
      problems: problems[0].total,
      executions: executions[0].total,
      messages: messages[0].total,
      usersByRole,
      problemsByCategory,
      problemsByDifficulty,
      roomsTrend,
    };
  },
};

module.exports = AnalyticsService;
