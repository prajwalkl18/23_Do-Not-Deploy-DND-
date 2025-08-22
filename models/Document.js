const mongoose = require('mongoose');

const commitSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true
  },
  content: {
    type: String,
    required: true
  },
  author: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  parentCommit: {
    type: String,
    default: null
  },
  mergeCommit: {
    type: String,
    default: null
  }
});

const branchSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  content: {
    type: String,
    default: ''
  },
  parentCommit: {
    type: String,
    default: null
  },
  commits: [commitSchema]
});

const documentSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true
  },
  title: {
    type: String,
    default: 'Untitled Document'
  },
  content: {
    type: String,
    default: ''
  },
  branches: {
    type: Map,
    of: branchSchema,
    default: function() {
      return new Map([
        ['main', {
          name: 'main',
          content: '',
          parentCommit: null,
          commits: []
        }]
      ]);
    }
  },
  currentBranch: {
    type: String,
    default: 'main'
  },
  versions: [{
    type: commitSchema
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  lastModified: {
    type: Date,
    default: Date.now
  }
});

// Instance methods
documentSchema.methods.createBranch = function(branchName, fromBranch = 'main') {
  if (this.branches.has(branchName)) {
    throw new Error('Branch already exists');
  }
  
  const sourceBranch = this.branches.get(fromBranch);
  this.branches.set(branchName, {
    name: branchName,
    content: sourceBranch.content,
    parentCommit: sourceBranch.commits[sourceBranch.commits.length - 1]?.id || null,
    commits: []
  });
};

documentSchema.methods.commit = function(branchName, content, author, message) {
  const branch = this.branches.get(branchName);
  if (!branch) {
    throw new Error('Branch not found');
  }

  const { v4: uuidv4 } = require('uuid');
  const commit = {
    id: uuidv4(),
    content,
    author,
    message,
    timestamp: new Date(),
    parentCommit: branch.commits[branch.commits.length - 1]?.id || null
  };

  branch.commits.push(commit);
  branch.content = content;
  this.lastModified = new Date();
  
  return commit;
};

documentSchema.methods.mergeBranch = function(sourceBranch, targetBranch, author) {
  const source = this.branches.get(sourceBranch);
  const target = this.branches.get(targetBranch);
  
  if (!source || !target) {
    throw new Error('Branch not found');
  }

  const { v4: uuidv4 } = require('uuid');
  const mergeCommit = {
    id: uuidv4(),
    content: source.content,
    author,
    message: `Merge ${sourceBranch} into ${targetBranch}`,
    timestamp: new Date(),
    parentCommit: target.commits[target.commits.length - 1]?.id || null,
    mergeCommit: source.commits[source.commits.length - 1]?.id || null
  };

  target.commits.push(mergeCommit);
  target.content = source.content;
  
  return mergeCommit;
};

module.exports = mongoose.model('Document', documentSchema);
