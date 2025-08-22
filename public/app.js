// Global variables
let socket;
let quill;
let currentUser = null;
let currentRoom = null;
let currentBranch = 'main';
let branches = ['main'];
let versions = [];
let activeUsers = [];
let isRawView = false;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeEventListeners();
    showPage('home-page');
});

// Event Listeners Setup
function initializeEventListeners() {
    // Home page events
    document.getElementById('join-form').addEventListener('submit', handleJoinRoom);
    document.getElementById('create-room').addEventListener('click', handleCreateRoom);
    
    // Editor page events
    document.getElementById('leave-room').addEventListener('click', handleLeaveRoom);
    document.getElementById('create-branch-btn').addEventListener('click', showCreateBranchModal);
    document.getElementById('commit-btn').addEventListener('click', showCommitModal);
    document.getElementById('merge-btn').addEventListener('click', showMergeModal);
    document.getElementById('branch-selector').addEventListener('change', handleBranchSwitch);
    document.getElementById('raw-view-btn').addEventListener('click', toggleRawView);
    document.getElementById('download-btn').addEventListener('click', downloadDocument);
    
    // Modal events
    setupModalEvents();
}

function setupModalEvents() {
    // Create Branch Modal
    document.getElementById('confirm-create-branch').addEventListener('click', handleCreateBranch);
    
    // Commit Modal
    document.getElementById('confirm-commit').addEventListener('click', handleCommit);
    
    // Merge Modal
    document.getElementById('confirm-merge').addEventListener('click', handleMerge);
    
    // Modal close events
    document.querySelectorAll('.modal-close, .modal-cancel').forEach(btn => {
        btn.addEventListener('click', closeAllModals);
    });
    
    // Close modal when clicking outside
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeAllModals();
            }
        });
    });
}

// Page Management
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(pageId).classList.add('active');
}

// Room Management
function handleJoinRoom(e) {
    e.preventDefault();
    const username = document.getElementById('username').value.trim();
    const roomId = document.getElementById('room-id').value.trim();
    
    if (!username) {
        alert('Please enter your name');
        return;
    }
    
    if (!roomId) {
        alert('Please enter a room ID');
        return;
    }
    
    joinRoom(username, roomId);
}

function handleCreateRoom() {
    const username = document.getElementById('username').value.trim();
    
    if (!username) {
        alert('Please enter your name');
        return;
    }
    
    const roomId = generateRoomId();
    document.getElementById('room-id').value = roomId;
    joinRoom(username, roomId);
}

function joinRoom(username, roomId) {
    currentUser = username;
    currentRoom = roomId;
    
    // Initialize Socket.IO connection
    socket = io();
    setupSocketListeners();
    
    // Join the room
    socket.emit('join-room', { roomId, username });
    
    // Initialize editor
    initializeEditor();
    
    // Update UI
    document.getElementById('room-info').textContent = `Room: ${roomId}`;
    showPage('editor-page');
}

function handleLeaveRoom() {
    if (socket) {
        socket.disconnect();
    }
    
    // Reset state
    currentUser = null;
    currentRoom = null;
    currentBranch = 'main';
    branches = ['main'];
    versions = [];
    activeUsers = [];
    
    // Reset form
    document.getElementById('username').value = '';
    document.getElementById('room-id').value = '';
    
    showPage('home-page');
}

// Socket.IO Event Handlers
function setupSocketListeners() {
    socket.on('document-state', handleDocumentState);
    socket.on('document-update', handleDocumentUpdate);
    socket.on('user-joined', handleUserJoined);
    socket.on('user-left', handleUserLeft);
    socket.on('active-users', handleActiveUsers);
    socket.on('cursor-update', handleCursorUpdate);
    socket.on('branch-created', handleBranchCreated);
    socket.on('branch-switched', handleBranchSwitched);
    socket.on('commit-created', handleCommitCreated);
    socket.on('branch-merged', handleBranchMerged);
    socket.on('version-reverted', handleVersionReverted);
    socket.on('error', handleError);
    
    socket.on('connect', () => {
        updateConnectionStatus('connected');
    });
    
    socket.on('disconnect', () => {
        updateConnectionStatus('disconnected');
    });
}

function handleDocumentState(data) {
    const { content, branches: serverBranches, currentBranch: serverCurrentBranch, versions: serverVersions } = data;
    
    // Update editor content
    if (content) {
        try {
            const parsedContent = JSON.parse(content);
            quill.setContents(parsedContent);
        } catch (e) {
            // If content is plain text, set it as text
            quill.setText(content);
        }
    }
    
    // Update branches
    branches = serverBranches;
    currentBranch = serverCurrentBranch;
    versions = serverVersions;
    
    updateBranchSelector();
    updateBranchList();
    updateVersionList();
    
    // Update raw view if active
    if (isRawView) {
        updateRawView();
    }
}

function handleDocumentUpdate(data) {
    const { content, delta, author } = data;
    
    if (delta) {
        // Apply delta changes
        quill.updateContents(delta, 'api');
    } else {
        // Full content update
        try {
            const parsedContent = JSON.parse(content);
            quill.setContents(parsedContent, 'api');
        } catch (e) {
            quill.setText(content, 'api');
        }
    }
    
    // Update raw view if active
    if (isRawView) {
        updateRawView();
    }
    
    showNotification(`${author} made changes`, 'info');
}

function handleUserJoined(data) {
    const { username } = data;
    showNotification(`${username} joined the room`, 'success');
}

function handleUserLeft(data) {
    const { username } = data;
    showNotification(`${username} left the room`, 'warning');
}

function handleActiveUsers(users) {
    activeUsers = users;
    updateActiveUsersDisplay();
}

function handleCursorUpdate(data) {
    // Handle cursor position updates from other users
    // This would require more complex implementation with cursor tracking
    console.log('Cursor update:', data);
}

function handleBranchCreated(data) {
    const { branchName, branches: serverBranches, author } = data;
    branches = serverBranches;
    updateBranchSelector();
    updateBranchList();
    showNotification(`${author} created branch: ${branchName}`, 'success');
}

function handleBranchSwitched(data) {
    const { branchName, content, versions: serverVersions, author } = data;
    currentBranch = branchName;
    versions = serverVersions;
    
    quill.setContents(quill.clipboard.convert(content), 'api');
    updateBranchSelector();
    updateVersionList();
    showNotification(`${author} switched to branch: ${branchName}`, 'info');
}

function handleCommitCreated(data) {
    const { commit, versions: serverVersions } = data;
    versions = serverVersions;
    updateVersionList();
    showNotification(`Commit created: ${commit.message}`, 'success');
}

function handleBranchMerged(data) {
    const { sourceBranch, targetBranch, content, commit, versions: serverVersions, author } = data;
    currentBranch = targetBranch;
    versions = serverVersions;
    
    quill.setContents(quill.clipboard.convert(content), 'api');
    updateBranchSelector();
    updateVersionList();
    showNotification(`${author} merged ${sourceBranch} into ${targetBranch}`, 'success');
}

function handleVersionReverted(data) {
    const { content, commit, author } = data;
    quill.setContents(quill.clipboard.convert(content), 'api');
    showNotification(`${author} reverted to version: ${commit.message}`, 'warning');
}

function handleError(data) {
    showNotification(data.message, 'error');
}

// Editor Initialization
function initializeEditor() {
    const toolbarOptions = [
        ['bold', 'italic', 'underline', 'strike'],
        [{ 'header': [1, 2, 3, false] }],
        [{ 'list': 'ordered'}, { 'list': 'bullet' }],
        [{ 'indent': '-1'}, { 'indent': '+1' }],
        ['link', 'blockquote', 'code-block'],
        [{ 'color': [] }, { 'background': [] }],
        [{ 'align': [] }],
        ['clean']
    ];
    
    quill = new Quill('#editor', {
        theme: 'snow',
        modules: {
            toolbar: toolbarOptions
        },
        placeholder: 'Start typing your document here...',
        bounds: '#editor'
    });
    
    // Handle text changes
    quill.on('text-change', function(delta, oldDelta, source) {
        if (source === 'user' && socket) {
            const content = quill.getContents();
            socket.emit('document-change', {
                roomId: currentRoom,
                content: JSON.stringify(content),
                delta: delta
            });
            
            updateSaveStatus('saving');
            setTimeout(() => updateSaveStatus('saved'), 1000);
        }
        
        // Update raw view if active and change came from rich editor
        if (isRawView && source === 'user') {
            updateRawView();
        }
    });
    
    // Handle cursor changes
    quill.on('selection-change', function(range, oldRange, source) {
        if (range && socket) {
            socket.emit('cursor-change', {
                roomId: currentRoom,
                cursor: range
            });
        }
    });
}

// Branch Management
function showCreateBranchModal() {
    updateBranchSourceSelector();
    document.getElementById('create-branch-modal').classList.add('active');
}

function handleCreateBranch() {
    const branchName = document.getElementById('new-branch-name').value.trim();
    const fromBranch = document.getElementById('branch-source').value;
    
    if (!branchName) {
        alert('Please enter a branch name');
        return;
    }
    
    socket.emit('create-branch', {
        roomId: currentRoom,
        branchName,
        fromBranch
    });
    
    closeAllModals();
    document.getElementById('new-branch-name').value = '';
}

function handleBranchSwitch() {
    const selectedBranch = document.getElementById('branch-selector').value;
    if (selectedBranch !== currentBranch) {
        socket.emit('switch-branch', {
            roomId: currentRoom,
            branchName: selectedBranch
        });
    }
}

// Version Control
function showCommitModal() {
    document.getElementById('commit-modal').classList.add('active');
}

function handleCommit() {
    const message = document.getElementById('commit-message').value.trim();
    
    if (!message) {
        alert('Please enter a commit message');
        return;
    }
    
    socket.emit('commit-changes', {
        roomId: currentRoom,
        message
    });
    
    closeAllModals();
    document.getElementById('commit-message').value = '';
}

function showMergeModal() {
    updateMergeSelectors();
    document.getElementById('merge-modal').classList.add('active');
}

function handleMerge() {
    const sourceBranch = document.getElementById('merge-source').value;
    const targetBranch = document.getElementById('merge-target').value;
    
    if (!sourceBranch) {
        alert('Please select a source branch');
        return;
    }
    
    socket.emit('merge-branch', {
        roomId: currentRoom,
        sourceBranch,
        targetBranch
    });
    
    closeAllModals();
}

function revertToVersion(commitId) {
    if (confirm('Are you sure you want to revert to this version? This will overwrite current changes.')) {
        socket.emit('revert-to-version', {
            roomId: currentRoom,
            commitId
        });
    }
}

function showVersionPreview(commitId) {
    const version = versions.find(v => v.id === commitId);
    if (!version) {
        showNotification('Version not found', 'error');
        return;
    }
    
    // Create or get preview modal
    let modal = document.getElementById('version-preview-modal');
    if (!modal) {
        modal = createVersionPreviewModal();
        document.body.appendChild(modal);
    }
    
    // Update modal content
    updateVersionPreviewModal(modal, version);
    
    // Show modal
    modal.classList.add('active');
}

function createVersionPreviewModal() {
    const modal = document.createElement('div');
    modal.id = 'version-preview-modal';
    modal.className = 'modal version-preview-modal';
    modal.innerHTML = `
        <div class="modal-content large-modal">
            <div class="modal-header">
                <h3 id="preview-title">Document Preview</h3>
                <button class="modal-close">&times;</button>
            </div>
            <div class="modal-body">
                <div class="preview-meta" id="preview-meta"></div>
                <div class="preview-tabs">
                    <button class="tab-btn active" onclick="switchPreviewTab('rich')">
                        <i class="fas fa-edit"></i> Rich View
                    </button>
                    <button class="tab-btn" onclick="switchPreviewTab('raw')">
                        <i class="fas fa-code"></i> Raw View
                    </button>
                </div>
                <div class="preview-content">
                    <div id="preview-rich" class="preview-panel active"></div>
                    <div id="preview-raw" class="preview-panel">
                        <textarea id="preview-raw-content" readonly></textarea>
                    </div>
                </div>
            </div>
            <div class="modal-footer">
                <button class="btn btn-primary" id="revert-from-preview">
                    <i class="fas fa-undo"></i> Revert to this Version
                </button>
                <button class="btn btn-secondary modal-cancel">Close</button>
            </div>
        </div>
    `;
    
    // Add event listeners
    modal.querySelector('.modal-close').addEventListener('click', () => modal.classList.remove('active'));
    modal.querySelector('.modal-cancel').addEventListener('click', () => modal.classList.remove('active'));
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('active');
    });
    
    return modal;
}

function updateVersionPreviewModal(modal, version) {
    // Update title and meta
    modal.querySelector('#preview-title').textContent = `Preview: ${version.message}`;
    modal.querySelector('#preview-meta').innerHTML = `
        <div class="meta-item"><strong>Author:</strong> ${version.author}</div>
        <div class="meta-item"><strong>Date:</strong> ${formatDate(version.timestamp)}</div>
        <div class="meta-item"><strong>Commit ID:</strong> ${version.id.substring(0, 8)}</div>
    `;
    
    // Update content
    const richPanel = modal.querySelector('#preview-rich');
    const rawPanel = modal.querySelector('#preview-raw-content');
    
    try {
        // Try to parse as Quill Delta format
        const parsedContent = JSON.parse(version.content);
        
        // Create a temporary Quill instance for rendering
        richPanel.innerHTML = '<div id="temp-preview-editor"></div>';
        const tempQuill = new Quill('#temp-preview-editor', {
            theme: 'snow',
            readOnly: true,
            modules: { toolbar: false }
        });
        tempQuill.setContents(parsedContent);
        
        // Set raw content
        rawPanel.value = tempQuill.getText();
        
    } catch (e) {
        // If not JSON, treat as plain text
        richPanel.innerHTML = `<div class="plain-text-preview">${version.content.replace(/\n/g, '<br>')}</div>`;
        rawPanel.value = version.content;
    }
    
    // Update revert button
    const revertBtn = modal.querySelector('#revert-from-preview');
    revertBtn.onclick = () => {
        modal.classList.remove('active');
        revertToVersion(version.id);
    };
}

function switchPreviewTab(tabType) {
    const modal = document.getElementById('version-preview-modal');
    const tabs = modal.querySelectorAll('.tab-btn');
    const panels = modal.querySelectorAll('.preview-panel');
    
    // Update tab buttons
    tabs.forEach(tab => tab.classList.remove('active'));
    modal.querySelector(`[onclick="switchPreviewTab('${tabType}')"]`).classList.add('active');
    
    // Update panels
    panels.forEach(panel => panel.classList.remove('active'));
    modal.querySelector(`#preview-${tabType}`).classList.add('active');
}

// UI Updates
function updateBranchSelector() {
    const selector = document.getElementById('branch-selector');
    selector.innerHTML = '';
    
    branches.forEach(branch => {
        const option = document.createElement('option');
        option.value = branch;
        option.textContent = branch;
        option.selected = branch === currentBranch;
        selector.appendChild(option);
    });
}

function updateBranchSourceSelector() {
    const selector = document.getElementById('branch-source');
    selector.innerHTML = '';
    
    branches.forEach(branch => {
        const option = document.createElement('option');
        option.value = branch;
        option.textContent = branch;
        option.selected = branch === currentBranch;
        selector.appendChild(option);
    });
}

function updateMergeSelectors() {
    const sourceSelector = document.getElementById('merge-source');
    const targetSelector = document.getElementById('merge-target');
    
    sourceSelector.innerHTML = '<option value="">Select branch to merge</option>';
    targetSelector.innerHTML = '';
    
    branches.forEach(branch => {
        if (branch !== currentBranch) {
            const option = document.createElement('option');
            option.value = branch;
            option.textContent = branch;
            sourceSelector.appendChild(option);
        }
        
        const targetOption = document.createElement('option');
        targetOption.value = branch;
        targetOption.textContent = branch;
        targetOption.selected = branch === currentBranch;
        targetSelector.appendChild(targetOption);
    });
}

function updateBranchList() {
    const branchList = document.getElementById('branch-list');
    branchList.innerHTML = '';
    
    branches.forEach(branch => {
        const branchItem = document.createElement('div');
        branchItem.className = `branch-item ${branch === currentBranch ? 'active' : ''}`;
        branchItem.innerHTML = `
            <div><i class="fas fa-code-branch"></i> ${branch}</div>
        `;
        branchItem.addEventListener('click', () => {
            if (branch !== currentBranch) {
                document.getElementById('branch-selector').value = branch;
                handleBranchSwitch();
            }
        });
        branchList.appendChild(branchItem);
    });
}

function updateVersionList() {
    const versionList = document.getElementById('version-list');
    versionList.innerHTML = '';
    
    if (versions.length === 0) {
        versionList.innerHTML = '<div class="version-item">No commits yet</div>';
        return;
    }
    
    versions.slice().reverse().forEach((version, index) => {
        const versionItem = document.createElement('div');
        versionItem.className = 'version-item';
        versionItem.innerHTML = `
            <div class="version-header">
                <div class="version-title">${version.message}</div>
                <div class="version-actions">
                    <button class="btn-preview" onclick="showVersionPreview('${version.id}')" title="Preview Document">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn-revert" onclick="revertToVersion('${version.id}')" title="Revert to this Version">
                        <i class="fas fa-undo"></i>
                    </button>
                </div>
            </div>
            <div class="version-meta">
                ${version.author} • ${formatDate(version.timestamp)}
            </div>
        `;
        versionList.appendChild(versionItem);
    });
}

function updateActiveUsersDisplay() {
    const activeUsersContainer = document.getElementById('active-users');
    const usersLabel = activeUsersContainer.querySelector('.users-label');
    
    // Remove existing user avatars
    activeUsersContainer.querySelectorAll('.user-avatar').forEach(avatar => {
        avatar.remove();
    });
    
    activeUsers.forEach(user => {
        const avatar = document.createElement('div');
        avatar.className = 'user-avatar';
        avatar.textContent = user.username.charAt(0).toUpperCase();
        avatar.title = user.username;
        activeUsersContainer.appendChild(avatar);
    });
}

function updateConnectionStatus(status) {
    const statusElement = document.getElementById('connection-status');
    const icon = statusElement.querySelector('i');
    
    if (status === 'connected') {
        icon.className = 'fas fa-circle text-success';
        statusElement.innerHTML = '<i class="fas fa-circle text-success"></i> Connected';
    } else {
        icon.className = 'fas fa-circle text-danger';
        statusElement.innerHTML = '<i class="fas fa-circle text-danger"></i> Disconnected';
    }
}

function updateSaveStatus(status) {
    const statusElement = document.getElementById('save-status');
    
    switch (status) {
        case 'saving':
            statusElement.textContent = 'Saving...';
            break;
        case 'saved':
            statusElement.textContent = 'All changes saved';
            break;
        case 'error':
            statusElement.textContent = 'Error saving changes';
            break;
    }
}

// Modal Management
function closeAllModals() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.classList.remove('active');
    });
}

// Utility Functions
function generateRoomId() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString();
}

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas fa-${getNotificationIcon(type)}"></i>
        <span>${message}</span>
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Add styles if not already present
    if (!document.querySelector('#notification-styles')) {
        const styles = document.createElement('style');
        styles.id = 'notification-styles';
        styles.textContent = `
            .notification {
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 12px 20px;
                border-radius: 6px;
                color: white;
                font-weight: 500;
                z-index: 10000;
                display: flex;
                align-items: center;
                gap: 8px;
                animation: slideInRight 0.3s ease-out;
                max-width: 400px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            }
            
            .notification-success { background: #28a745; }
            .notification-error { background: #dc3545; }
            .notification-warning { background: #ffc107; color: #333; }
            .notification-info { background: #17a2b8; }
            
            @keyframes slideInRight {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            
            @keyframes slideOutRight {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(styles);
    }
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease-in';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

function getNotificationIcon(type) {
    switch (type) {
        case 'success': return 'check-circle';
        case 'error': return 'exclamation-circle';
        case 'warning': return 'exclamation-triangle';
        case 'info': return 'info-circle';
        default: return 'info-circle';
    }
}

// Raw View and Download Functions
function toggleRawView() {
    const editor = document.getElementById('editor');
    const rawEditor = document.getElementById('raw-editor');
    const rawContent = document.getElementById('raw-content');
    const rawViewBtn = document.getElementById('raw-view-btn');
    
    isRawView = !isRawView;
    
    if (isRawView) {
        // Switch to raw view
        editor.style.display = 'none';
        rawEditor.style.display = 'block';
        
        // Get plain text content from Quill (without formatting)
        updateRawView();
        
        // Update button
        rawViewBtn.innerHTML = '<i class="fas fa-edit"></i> Rich View';
        rawViewBtn.classList.add('active');
        
        // Make raw content editable and sync changes
        rawContent.addEventListener('input', syncRawToQuill);
        
    } else {
        // Switch to rich view
        editor.style.display = 'block';
        rawEditor.style.display = 'none';
        
        // Update button
        rawViewBtn.innerHTML = '<i class="fas fa-code"></i> Raw View';
        rawViewBtn.classList.remove('active');
        
        // Remove event listener
        rawContent.removeEventListener('input', syncRawToQuill);
    }
}

function updateRawView() {
    const rawContent = document.getElementById('raw-content');
    if (rawContent && quill) {
        // Get only the plain text content, no formatting
        const plainText = quill.getText();
        rawContent.value = plainText;
    }
}

function syncRawToQuill() {
    const rawContent = document.getElementById('raw-content');
    const plainText = rawContent.value;
    
    // Update Quill with plain text (this will trigger text-change event)
    quill.setText(plainText, 'user');
}

function downloadDocument() {
    if (!quill) {
        showNotification('No document to download', 'error');
        return;
    }
    
    // Generate PDF directly
    generatePDF();
}

function generatePDF() {
    // Use jsPDF library for PDF generation
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Get document content as plain text
    const content = quill.getText();
    
    // Add document header
    doc.setFontSize(20);
    doc.text(`Document: ${currentRoom || 'Untitled'}`, 20, 30);
    
    doc.setFontSize(12);
    doc.text(`Branch: ${currentBranch}`, 20, 45);
    doc.text(`Author: ${currentUser || 'Unknown'}`, 20, 55);
    doc.text(`Downloaded: ${new Date().toLocaleString()}`, 20, 65);
    
    // Add a line separator
    doc.line(20, 75, 190, 75);
    
    // Add document content
    doc.setFontSize(11);
    const splitText = doc.splitTextToSize(content, 170);
    doc.text(splitText, 20, 90);
    
    // Generate filename and download
    const filename = `${currentRoom || 'document'}_${currentBranch}_${new Date().toISOString().slice(0, 10)}.pdf`;
    doc.save(filename);
    
    showNotification(`Downloaded ${filename}`, 'success');
}


