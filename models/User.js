const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  socketId: {
    type: String,
    required: true
  },
  username: {
    type: String,
    required: true
  },
  roomId: {
    type: String,
    required: true
  },
  cursor: {
    type: Object,
    default: null
  },
  joinedAt: {
    type: Date,
    default: Date.now
  },
  lastActive: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('User', userSchema);
