const pool = require('../config/database');

const CodeExecution = {
  async create({
    roomId, userId, codeContent, language, output, error,
    executionTimeMs, status, memoryKb, testsPassed, testsTotal, testResults,
  }) {
    const [result] = await pool.execute(
      `INSERT INTO code_executions
       (room_id, user_id, code_content, language, output, error, execution_time_ms, status,
        memory_kb, tests_passed, tests_total, test_results)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        roomId, userId, codeContent, language, output, error, executionTimeMs, status,
        memoryKb ?? null, testsPassed ?? null, testsTotal ?? null,
        testResults ? JSON.stringify(testResults) : null,
      ]
    );
    return {
      id: result.insertId, output, error, status,
      execution_time_ms: executionTimeMs,
      memory_kb: memoryKb,
      tests_passed: testsPassed,
      tests_total: testsTotal,
      test_results: testResults,
    };
  },

  async getByRoom(roomId, { limit = 50 } = {}) {
    const [rows] = await pool.execute(
      `SELECT ce.*, u.name as user_name
       FROM code_executions ce
       JOIN users u ON ce.user_id = u.id
       WHERE ce.room_id = ?
       ORDER BY ce.created_at DESC
       LIMIT ?`,
      [roomId, limit]
    );
    return rows;
  },

  async getByUser(userId, { limit = 50 } = {}) {
    const [rows] = await pool.execute(
      `SELECT ce.*, r.room_code, r.title as room_title
       FROM code_executions ce
       JOIN rooms r ON ce.room_id = r.id
       WHERE ce.user_id = ?
       ORDER BY ce.created_at DESC
       LIMIT ?`,
      [userId, limit]
    );
    return rows;
  },
};

module.exports = CodeExecution;
