const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const config = require('./config/env');
const routes = require('./routes');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const { socketAuth } = require('./middleware/auth');
const { setupSocketHandlers } = require('./socket');

const app = express();
const server = http.createServer(app);

const devOrigins = ['http://localhost:5173', 'http://localhost:5174'];
const corsOrigin = config.nodeEnv === 'development'
  ? (origin, cb) => cb(null, !origin || devOrigins.includes(origin))
  : config.clientUrl;

const io = new Server(server, {
  cors: {
    origin: config.nodeEnv === 'development' ? devOrigins : config.clientUrl,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

app.use(helmet());
app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(morgan(config.nodeEnv === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '1mb' }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { success: false, message: 'Too many requests, please try again later' },
});
app.use('/api', limiter);

app.use('/api', routes);

app.get('/', (req, res) => {
  res.json({ name: 'CodeSync API', version: '1.0.0', status: 'running' });
});

app.use(notFound);
app.use(errorHandler);

io.use(socketAuth);
setupSocketHandlers(io);

app.set('io', io);

const start = () => {
  server.listen(config.port, () => {
    console.log(`CodeSync server running on port ${config.port} [${config.nodeEnv}]`);
  });
};

start();

module.exports = { app, server, io };
