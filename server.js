const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { Server } = require('socket.io');
const http = require('http');
require('dotenv').config();

const app = express();

// Create HTTP server
const server = http.createServer(app);

// Create Socket.IO server
const io = new Server(server, {
  cors: {
    origin: 'http://localhost:4200',
    credentials: true
  }
});


// Middleware
app.use(cookieParser());
app.use(cors({
  origin: 'http://localhost:4200', 
  credentials: true
}));
app.use(express.json());

// Test route
app.get('/', (req, res) => {
  res.send('Backend is running 🚀');
});

// Routes
const authRoutes = require('./routes/auth');
const employeeRoutes = require('./routes/employees/employees.route');


app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes(io));

// --------------------
// SOCKET CONNECTION
// --------------------
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

 

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

// Start server
const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});