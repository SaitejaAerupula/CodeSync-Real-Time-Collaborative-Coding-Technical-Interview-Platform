-- Run after initial schema if upgrading an existing database
USE codesync;

CREATE TABLE IF NOT EXISTS room_timeline_events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_id INT NOT NULL,
  user_id INT,
  event_type ENUM('code_change', 'chat', 'execution', 'whiteboard', 'join', 'leave', 'ai_feedback') NOT NULL,
  event_data JSON NOT NULL,
  created_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3),
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_timeline_room (room_id),
  INDEX idx_timeline_created (created_at)
);

CREATE TABLE IF NOT EXISTS whiteboard_snapshots (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_id INT NOT NULL,
  strokes JSON NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
  INDEX idx_whiteboard_room (room_id)
);

-- Add columns to code_executions (ignore errors if already exist)
ALTER TABLE code_executions ADD COLUMN memory_kb INT DEFAULT NULL;
ALTER TABLE code_executions ADD COLUMN tests_passed INT DEFAULT NULL;
ALTER TABLE code_executions ADD COLUMN tests_total INT DEFAULT NULL;
ALTER TABLE code_executions ADD COLUMN test_results JSON DEFAULT NULL;
