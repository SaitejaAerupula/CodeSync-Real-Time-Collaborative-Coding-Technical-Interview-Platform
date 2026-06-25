CREATE DATABASE IF NOT EXISTS codesync CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE codesync;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('candidate', 'interviewer', 'admin') NOT NULL DEFAULT 'candidate',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_email (email),
  INDEX idx_users_role (role)
);

CREATE TABLE IF NOT EXISTS problems (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  difficulty ENUM('easy', 'medium', 'hard') NOT NULL DEFAULT 'easy',
  category ENUM('arrays', 'strings', 'linked_lists', 'trees', 'graphs', 'dynamic_programming') NOT NULL,
  starter_code JSON,
  test_cases JSON,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_problems_difficulty (difficulty),
  INDEX idx_problems_category (category)
);

CREATE TABLE IF NOT EXISTS rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_code VARCHAR(12) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL DEFAULT 'Coding Session',
  created_by INT NOT NULL,
  problem_id INT,
  status ENUM('waiting', 'active', 'completed', 'closed') NOT NULL DEFAULT 'waiting',
  scheduled_at DATETIME,
  started_at DATETIME,
  ended_at DATETIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE SET NULL,
  INDEX idx_rooms_code (room_code),
  INDEX idx_rooms_status (status),
  INDEX idx_rooms_created_by (created_by)
);

CREATE TABLE IF NOT EXISTS participants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_id INT NOT NULL,
  user_id INT NOT NULL,
  role ENUM('host', 'interviewer', 'candidate', 'observer') NOT NULL DEFAULT 'candidate',
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  left_at DATETIME,
  UNIQUE KEY unique_room_user (room_id, user_id),
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_participants_room (room_id),
  INDEX idx_participants_user (user_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_id INT NOT NULL,
  sender_id INT,
  message TEXT NOT NULL,
  message_type ENUM('user', 'system') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_messages_room (room_id),
  INDEX idx_messages_created (created_at)
);

CREATE TABLE IF NOT EXISTS code_snapshots (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_id INT NOT NULL,
  user_id INT,
  code_content TEXT NOT NULL,
  language ENUM('javascript', 'python', 'java') NOT NULL DEFAULT 'javascript',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_snapshots_room (room_id)
);

CREATE TABLE IF NOT EXISTS code_executions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_id INT NOT NULL,
  user_id INT NOT NULL,
  code_content TEXT NOT NULL,
  language ENUM('javascript', 'python', 'java') NOT NULL,
  output TEXT,
  error TEXT,
  execution_time_ms INT,
  status ENUM('success', 'error', 'timeout') NOT NULL DEFAULT 'success',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_executions_room (room_id),
  INDEX idx_executions_user (user_id)
);

CREATE TABLE IF NOT EXISTS interview_reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_id INT NOT NULL,
  candidate_id INT,
  interviewer_id INT,
  score DECIMAL(3,1) CHECK (score >= 0 AND score <= 10),
  feedback TEXT,
  private_notes TEXT,
  duration_minutes INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
  FOREIGN KEY (candidate_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (interviewer_id) REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE KEY unique_room_report (room_id),
  INDEX idx_reports_candidate (candidate_id)
);

CREATE TABLE IF NOT EXISTS interview_recordings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_id INT NOT NULL,
  snapshot_data JSON NOT NULL,
  chat_history JSON,
  execution_history JSON,
  duration_seconds INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
  INDEX idx_recordings_room (room_id)
);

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
