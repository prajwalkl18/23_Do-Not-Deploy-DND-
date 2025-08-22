# Docify - Real-Time Collaborative Document Platform

A powerful real-time collaborative document platform with Git-like version control, enabling teams to work together seamlessly on documents with full audit trails and conflict-free editing.

## Features

### 🚀 Real-Time Collaboration
- **Live Editing**: Multiple users can edit simultaneously with instant synchronization
- **User Presence**: See who's online and track active collaborators
- **Cursor Tracking**: View other users' cursor positions in real-time
- **Conflict Resolution**: Automatic handling of simultaneous edits

### 🌿 Version Control System
- **Git-like Branching**: Create, switch, and manage document branches
- **Commit History**: Full audit trail of all changes with commit messages
- **Merge Capabilities**: Merge branches with conflict resolution
- **Rollback Support**: Revert to any previous version instantly

### 💼 Professional Workflow
- **Room-based Collaboration**: Secure, private document rooms
- **Rich Text Editing**: Full-featured editor with formatting options
- **Document History**: Complete timeline of edits and decisions
- **User Authentication**: Simple name-based authentication system

## Quick Start

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation

1. **Clone or download the project**
   ```bash
   cd Docify
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the server**
   ```bash
   npm start
   ```

4. **Access the application**
   Open your browser and navigate to `http://localhost:3000`

### Development Mode
For development with auto-restart:
```bash
npm run dev
```

## How to Use

### Getting Started
1. **Enter Your Name**: Provide your username for identification
2. **Join or Create Room**: 
   - Enter an existing room ID to join a document
   - Click "Create New Room" to start a new collaborative session
3. **Start Collaborating**: Begin editing with real-time synchronization

### Version Control Workflow

#### Creating Branches
1. Click the "New Branch" button in the header
2. Enter a branch name (e.g., `feature/new-section`)
3. Select the source branch to branch from
4. Start editing in your new branch

#### Committing Changes
1. Click the "Commit" button when you want to save a version
2. Enter a descriptive commit message
3. Your changes are now permanently saved in the branch history

#### Merging Branches
1. Click the "Merge" button
2. Select the source branch to merge from
3. Select the target branch to merge into
4. The merge is automatically applied

#### Viewing History
- Use the **Version History** sidebar to see all commits
- Click any version to revert the document to that state
- View commit messages, authors, and timestamps

### Branch Management
- **Branch Selector**: Switch between branches using the dropdown
- **Branch List**: View all available branches in the sidebar
- **Active Branch**: Current branch is highlighted in the interface

## Technical Architecture

### Frontend Technologies
- **Quill.js**: Rich text editor with collaborative editing support
- **Socket.IO Client**: Real-time communication with the server
- **Vanilla JavaScript**: Clean, dependency-free client-side code
- **CSS3**: Modern, responsive design with animations

### Backend Technologies
- **Node.js**: Server runtime environment
- **Express.js**: Web application framework
- **Socket.IO**: Real-time bidirectional communication
- **In-Memory Storage**: Fast document and version storage

### Real-Time Features
- **WebSocket Communication**: Instant synchronization between clients
- **Operational Transformation**: Conflict-free collaborative editing
- **Event-Driven Architecture**: Efficient real-time updates

## API Events

### Client to Server Events
- `join-room`: Join a collaborative room
- `document-change`: Send document changes
- `cursor-change`: Update cursor position
- `create-branch`: Create a new branch
- `switch-branch`: Switch to a different branch
- `commit-changes`: Commit current changes
- `merge-branch`: Merge two branches
- `revert-to-version`: Revert to a specific version

### Server to Client Events
- `document-state`: Initial document state
- `document-update`: Real-time document changes
- `user-joined`/`user-left`: User presence updates
- `active-users`: List of active collaborators
- `branch-created`/`branch-switched`: Branch management updates
- `commit-created`: New commit notifications
- `branch-merged`: Merge completion
- `version-reverted`: Version rollback notifications

## Project Structure

```
Docify/
├── server.js              # Main server application
├── package.json           # Dependencies and scripts
├── README.md             # This file
└── public/               # Frontend assets
    ├── index.html        # Main HTML file
    ├── styles.css        # Application styles
    └── app.js           # Client-side JavaScript
```

## Use Cases

### Software Development Teams
- **Project Proposals**: Collaborate on technical specifications
- **Documentation**: Maintain up-to-date project documentation
- **Requirements Gathering**: Collect and refine project requirements

### Content Creation
- **Article Writing**: Multiple authors working on content
- **Report Generation**: Team-based report creation
- **Policy Documents**: Collaborative policy development

### Education
- **Group Projects**: Students collaborating on assignments
- **Lesson Planning**: Teachers developing curriculum together
- **Research Papers**: Academic collaboration with version tracking

## Security Considerations

- **Room-based Isolation**: Documents are isolated by room ID
- **No Persistent Authentication**: Simple name-based identification
- **In-Memory Storage**: Data is not persisted to disk by default
- **CORS Configuration**: Configurable cross-origin resource sharing

## Customization

### Styling
Modify `public/styles.css` to customize the appearance:
- Color schemes
- Layout adjustments
- Animation preferences

### Editor Configuration
Update the Quill.js configuration in `public/app.js`:
- Toolbar options
- Formatting capabilities
- Editor themes

### Server Configuration
Adjust server settings in `server.js`:
- Port configuration
- CORS settings
- Storage mechanisms

## Troubleshooting

### Common Issues

1. **Connection Problems**
   - Ensure the server is running on the correct port
   - Check firewall settings
   - Verify WebSocket support in your browser

2. **Synchronization Issues**
   - Refresh the page to reconnect
   - Check browser console for errors
   - Ensure stable internet connection

3. **Performance Issues**
   - Limit the number of simultaneous users
   - Consider implementing document size limits
   - Monitor server memory usage

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - feel free to use this project for personal or commercial purposes.

## Support

For issues, questions, or feature requests, please create an issue in the project repository or contact the development team.

---

**Docify** - Empowering teams to collaborate seamlessly with the power of real-time editing and version control.
