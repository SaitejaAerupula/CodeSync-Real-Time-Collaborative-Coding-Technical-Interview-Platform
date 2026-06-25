require('dotenv').config();

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  jwt: {
    secret: process.env.JWT_SECRET || 'dev-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  codeExecution: {
    timeout: parseInt(process.env.CODE_EXECUTION_TIMEOUT || '10000', 10),
    maxSize: parseInt(process.env.MAX_CODE_SIZE || '50000', 10),
  },
};
