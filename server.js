require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const connectDB = require('./config/database');
const Document = require('./models/Document');
const User = require('./models/User');

// Connect to MongoDB
connectDB();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Store active users in memory (temporary sessions)
const activeUsers = new Map();

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-room', async (data) => {
    const { roomId, username } = data;
    socket.join(roomId);
    
    // Add user to active users
    activeUsers.set(socket.id, { username, roomId, cursor: null });
    
    try {
      // Find or create document
      let document = await Document.findOne({ id: roomId });
      if (!document) {
        document = new Document({ id: roomId });
        await document.save();
      }
      
      // Send current document state to the new user
      socket.emit('document-state', {
        content: document.branches.get(document.currentBranch).content,
        branches: Array.from(document.branches.keys()),
        currentBranch: document.currentBranch,
        versions: document.branches.get(document.currentBranch).commits
      });
      
      // Notify other users about the new user
      socket.to(roomId).emit('user-joined', { username, userId: socket.id });
      
      // Send list of active users
      const roomUsers = Array.from(activeUsers.values()).filter(user => user.roomId === roomId);
      io.to(roomId).emit('active-users', roomUsers);
    } catch (error) {
      console.error('Error in join-room:', error);
      socket.emit('error', { message: 'Failed to join room' });
    }
  });

  socket.on('document-change', async (data) => {
    const { roomId, content, delta } = data;
    const user = activeUsers.get(socket.id);
    
    if (user) {
      try {
        const document = await Document.findOne({ id: roomId });
        if (document) {
          const currentBranch = document.branches.get(document.currentBranch);
          currentBranch.content = content;
          document.lastModified = new Date();
          await document.save();
          
          // Broadcast changes to other users in the room
          socket.to(roomId).emit('document-update', { content, delta, author: user.username });
        }
      } catch (error) {
        console.error('Error in document-change:', error);
      }
    }
  });

  socket.on('cursor-change', (data) => {
    const { roomId, cursor } = data;
    const user = activeUsers.get(socket.id);
    
    if (user) {
      user.cursor = cursor;
      socket.to(roomId).emit('cursor-update', { 
        userId: socket.id, 
        username: user.username, 
        cursor 
      });
    }
  });

  socket.on('create-branch', async (data) => {
    const { roomId, branchName, fromBranch } = data;
    const user = activeUsers.get(socket.id);
    
    if (user) {
      try {
        const document = await Document.findOne({ id: roomId });
        if (document) {
          document.createBranch(branchName, fromBranch);
          await document.save();
          
          io.to(roomId).emit('branch-created', { 
            branchName, 
            branches: Array.from(document.branches.keys()),
            author: user.username 
          });
        }
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    }
  });

  socket.on('switch-branch', async (data) => {
    const { roomId, branchName } = data;
    const user = activeUsers.get(socket.id);
    
    if (user) {
      try {
        const document = await Document.findOne({ id: roomId });
        if (document && document.branches.has(branchName)) {
          document.currentBranch = branchName;
          await document.save();
          
          const branch = document.branches.get(branchName);
          
          io.to(roomId).emit('branch-switched', {
            branchName,
            content: branch.content,
            versions: branch.commits,
            author: user.username
          });
        }
      } catch (error) {
        console.error('Error in switch-branch:', error);
      }
    }
  });

  socket.on('commit-changes', async (data) => {
    const { roomId, message } = data;
    const user = activeUsers.get(socket.id);
    
    if (user) {
      try {
        const document = await Document.findOne({ id: roomId });
        if (document) {
          const currentBranch = document.branches.get(document.currentBranch);
          
          const commit = document.commit(
            document.currentBranch,
            currentBranch.content,
            user.username,
            message
          );
          
          await document.save();
          
          io.to(roomId).emit('commit-created', {
            commit,
            versions: document.branches.get(document.currentBranch).commits
          });
        }
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    }
  });

  socket.on('merge-branch', async (data) => {
    const { roomId, sourceBranch, targetBranch } = data;
    const user = activeUsers.get(socket.id);
    
    if (user) {
      try {
        const document = await Document.findOne({ id: roomId });
        if (document) {
          const mergeCommit = document.mergeBranch(sourceBranch, targetBranch, user.username);
          
          // Switch to target branch after merge
          document.currentBranch = targetBranch;
          await document.save();
          
          const branch = document.branches.get(targetBranch);
          
          io.to(roomId).emit('branch-merged', {
            sourceBranch,
            targetBranch,
            content: branch.content,
            commit: mergeCommit,
            versions: branch.commits,
            author: user.username
          });
        }
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    }
  });

  socket.on('revert-to-version', async (data) => {
    const { roomId, commitId } = data;
    const user = activeUsers.get(socket.id);
    
    if (user) {
      try {
        const document = await Document.findOne({ id: roomId });
        if (document) {
          const currentBranch = document.branches.get(document.currentBranch);
          const commit = currentBranch.commits.find(c => c.id === commitId);
          
          if (commit) {
            currentBranch.content = commit.content;
            document.lastModified = new Date();
            await document.save();
            
            io.to(roomId).emit('version-reverted', {
              content: commit.content,
              commit,
              author: user.username
            });
          }
        }
      } catch (error) {
        console.error('Error in revert-to-version:', error);
      }
    }
  });

  socket.on('disconnect', () => {
    const user = activeUsers.get(socket.id);
    if (user) {
      socket.to(user.roomId).emit('user-left', { 
        username: user.username, 
        userId: socket.id 
      });
      
      activeUsers.delete(socket.id);
      
      // Update active users list
      if (user.roomId) {
        const roomUsers = Array.from(activeUsers.values()).filter(u => u.roomId === user.roomId);
        io.to(user.roomId).emit('active-users', roomUsers);
      }
    }
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

server.listen(PORT, HOST, () => {
  console.log(`Server running on http://${HOST}:${PORT}`);
  console.log(`Network access: http://[YOUR_IP_ADDRESS]:${PORT}`);
  console.log('To find your IP address:');
  console.log('  Windows: ipconfig');
  console.log('  Mac/Linux: ifconfig or ip addr show');
});
