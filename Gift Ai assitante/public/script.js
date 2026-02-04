document.addEventListener('DOMContentLoaded', () => {
    // --- API Configuration ---
    function getApiBase() {
        // If running on localhost but not on port 5000, point to Flask server
        if ((window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && window.location.port !== '5000') {
            return 'http://localhost:5000';
        }
        // For production or when already on port 5000, use relative URLs
        return '';
    }

    // --- Server Health Check ---
    async function checkServerHealth() {
        try {
            const apiBase = getApiBase();
            const response = await fetch(`${apiBase}/get_emojis?count=1`, {
                method: 'GET',
                signal: AbortSignal.timeout(5000) // 5 second timeout
            });

            if (response.ok) {
                console.log('✅ Server is running and healthy');
                return true;
            } else {
                console.warn('⚠️ Server responded but with error:', response.status);
                return false;
            }
        } catch (error) {
            console.error('❌ Server health check failed:', error.message);
            showServerWarning();
            return false;
        }
    }

    function showServerWarning() {
        const existingWarning = document.getElementById('server-warning');
        if (existingWarning) return; // Don't show multiple warnings

        const warning = document.createElement('div');
        warning.id = 'server-warning';
        warning.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: linear-gradient(135deg, #ff6b6b, #ee5a6f);
            color: white;
            padding: 15px 25px;
            border-radius: 12px;
            box-shadow: 0 4px 20px rgba(255, 107, 107, 0.4);
            z-index: 10000;
            font-size: 14px;
            font-weight: 500;
            display: flex;
            align-items: center;
            gap: 10px;
            animation: slideDown 0.3s ease;
        `;
        warning.innerHTML = `
            <i class="fa-solid fa-triangle-exclamation"></i>
            <span>⚠️ Server not reachable. Make sure Flask is running on port 5000.</span>
            <button onclick="this.parentElement.remove()" style="background: rgba(255,255,255,0.2); border: none; color: white; padding: 5px 10px; border-radius: 6px; cursor: pointer; margin-left: 10px;">✕</button>
        `;
        document.body.appendChild(warning);

        // Add animation
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideDown {
                from { transform: translateX(-50%) translateY(-100%); opacity: 0; }
                to { transform: translateX(-50%) translateY(0); opacity: 1; }
            }
        `;
        document.head.appendChild(style);
    }


    // --- Elements ---
    const chatHistory = document.getElementById('chat-history');
    const chatContainer = document.getElementById('chat-container');
    const userInput = document.getElementById('user-input');
    const sendBtn = document.getElementById('send-btn');
    const voiceBtn = document.getElementById('voice-btn');
    const newChatBtn = document.getElementById('new-chat-btn');
    const welcomeContainer = document.getElementById('welcome-container');
    const modelDropdown = document.getElementById('model-dropdown');
    const modelTrigger = document.getElementById('model-toggle-trigger');
    const modelBtns = document.querySelectorAll('.model-btn');
    const welcomeName = document.getElementById('welcome-name');
    const displayName = document.getElementById('display-name');

    // Profile Elements
    const settingsBtn = document.getElementById('settings-btn');
    const profileModal = document.getElementById('profile-modal');
    const cancelProfile = document.getElementById('cancel-profile');
    const saveProfile = document.getElementById('save-profile');
    const nameInput = document.getElementById('name-input');
    const badgeAvatar = document.getElementById('badge-avatar');

    // Sidebar Toggle Logic
    const menuBtn = document.getElementById('menu-btn');
    const closeSidebarBtn = document.getElementById('close-sidebar-btn');
    const sidebar = document.getElementById('sidebar');
    const sidebarOverlay = document.getElementById('sidebar-overlay');

    function toggleSidebar() {
        const isMobile = window.innerWidth <= 768;
        if (isMobile) {
            const isOpen = sidebar.classList.toggle('open');
            if (sidebarOverlay) {
                if (isOpen) sidebarOverlay.classList.add('active');
                else sidebarOverlay.classList.remove('active');
            }
        } else {
            sidebar.classList.toggle('closed');
        }
    }

    if (menuBtn) {
        menuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleSidebar();
        });
    }

    if (sidebarOverlay) {
        sidebarOverlay.addEventListener('click', () => {
            if (sidebar && sidebar.classList.contains('open')) {
                sidebar.classList.remove('open');
                sidebarOverlay.classList.remove('active');
            }
        });
    }

    if (closeSidebarBtn) {
        closeSidebarBtn.addEventListener('click', () => {
            if (window.innerWidth <= 768) {
                sidebar.classList.remove('open');
                if (sidebarOverlay) sidebarOverlay.classList.remove('active');
            } else {
                sidebar.classList.toggle('closed');
            }
        });
    }

    // Close elements when clicking outside
    document.addEventListener('click', (e) => {
        // Close model dropdown when clicking outside
        if (modelDropdown && !modelDropdown.contains(e.target) && !modelTrigger.contains(e.target)) {
            modelDropdown.classList.add('hidden');
        }
    });

    // Model Dropdown Toggle
    if (modelTrigger && modelDropdown) {
        modelTrigger.addEventListener('click', (e) => {
            e.stopPropagation();
            modelDropdown.classList.toggle('hidden');
        });
    }

    // State
    let currentModel = 'groq';
    let currentConversationId = localStorage.getItem('currentConversationId') || null;
    let conversations = JSON.parse(localStorage.getItem('conversations')) || [];
    let userProfile = JSON.parse(localStorage.getItem('userProfile')) || {
        name: 'Dimple',
        avatar: null
    };

    // Legacy support for single chatHistoryData if it exists
    let chatHistoryData = JSON.parse(localStorage.getItem('chatHistory')) || [];
    if (chatHistoryData.length > 0 && conversations.length === 0) {
        const id = 'conv-' + Date.now();
        conversations.push({
            id: id,
            title: chatHistoryData[0].text.substring(0, 30) + '...',
            messages: chatHistoryData
        });
        currentConversationId = id;
        localStorage.setItem('conversations', JSON.stringify(conversations));
        localStorage.setItem('currentConversationId', id);
        localStorage.removeItem('chatHistory');
    }

    // --- Profile Logic ---
    const avatarInput = document.getElementById('avatar-input');
    const modalAvatarPreview = document.getElementById('modal-avatar-preview');

    const updateProfileUI = () => {
        if (displayName) displayName.textContent = userProfile.name;
        if (welcomeName) welcomeName.textContent = userProfile.name;
        if (nameInput) nameInput.value = userProfile.name;

        const avatarHTML = userProfile.avatar
            ? `<img src="${userProfile.avatar}" alt="User">`
            : `<i class="fa-solid fa-user"></i>`;

        if (badgeAvatar) badgeAvatar.innerHTML = avatarHTML;
        if (modalAvatarPreview) modalAvatarPreview.innerHTML = avatarHTML;
    };

    if (settingsBtn && profileModal) {
        settingsBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            updateProfileUI(); // Sync latest state to modal
            profileModal.classList.remove('hidden');
        });
    }

    // Handle avatar file selection
    if (avatarInput) {
        avatarInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    const base64Image = event.target.result;
                    // Preview in modal immediately
                    if (modalAvatarPreview) {
                        modalAvatarPreview.innerHTML = `<img src="${base64Image}" alt="Preview">`;
                    }
                    // We'll save it when "Save" is clicked
                    userProfile.tempAvatar = base64Image;
                };
                reader.readAsDataURL(file);
            }
        });
    }

    if (cancelProfile && profileModal) {
        cancelProfile.addEventListener('click', () => {
            delete userProfile.tempAvatar; // Clear temp change
            profileModal.classList.add('hidden');
        });
    }

    if (saveProfile && nameInput && profileModal) {
        saveProfile.addEventListener('click', () => {
            userProfile.name = nameInput.value || 'Dimple';
            if (userProfile.tempAvatar) {
                userProfile.avatar = userProfile.tempAvatar;
                delete userProfile.tempAvatar;
            }
            localStorage.setItem('userProfile', JSON.stringify(userProfile));
            updateProfileUI();
            profileModal.classList.add('hidden');

            // Show success effect
            if (window.showerEmojis) showerEmojis();
        });
    }

    function renderSidebarHistory() {
        const sidebarNav = document.getElementById('sidebar-nav');
        if (!sidebarNav) return;
        sidebarNav.innerHTML = '';

        conversations.slice().reverse().forEach(conv => {
            const container = document.createElement('div');
            container.className = `sidebar-history-item-wrapper ${conv.id === currentConversationId ? 'active' : ''}`;

            container.innerHTML = `
                <button class="sidebar-history-item">
                    <i class="fa-regular fa-message"></i>
                    <span>${conv.title}</span>
                </button>
                <button class="delete-chat-btn" title="Delete Chat">
                    <i class="fa-regular fa-trash-can"></i>
                </button>
            `;

            const mainBtn = container.querySelector('.sidebar-history-item');
            const deleteBtn = container.querySelector('.delete-chat-btn');

            mainBtn.onclick = () => loadConversation(conv.id);
            deleteBtn.onclick = (e) => {
                e.stopPropagation();
                deleteConversation(conv.id);
            };

            sidebarNav.appendChild(container);
        });
    }

    function deleteConversation(id) {
        if (confirm('Are you sure you want to delete this chat?')) {
            conversations = conversations.filter(c => c.id !== id);
            localStorage.setItem('conversations', JSON.stringify(conversations));

            if (currentConversationId === id) {
                createNewChat();
            } else {
                renderSidebarHistory();
            }
        }
    }

    function loadConversation(id) {
        currentConversationId = id;
        localStorage.setItem('currentConversationId', id);
        const conv = conversations.find(c => c.id === id);
        if (conv) {
            welcomeContainer.classList.add('hidden');
            chatHistory.innerHTML = '';
            conv.messages.forEach(item => {
                if (item.type === 'text') {
                    addMessage(item.text, item.sender, true);
                } else if (item.type === 'image') {
                    addImageMessage(item.url, item.sender, item.caption, true);
                }
            });
            renderSidebarHistory();
        }
    }

    function createNewChat() {
        currentConversationId = null;
        localStorage.removeItem('currentConversationId');
        welcomeContainer.classList.remove('hidden');
        chatHistory.innerHTML = '';
        renderSidebarHistory();
    }

    if (newChatBtn) {
        newChatBtn.addEventListener('click', createNewChat);
    }

    updateProfileUI();
    if (currentConversationId) {
        loadConversation(currentConversationId);
    } else {
        renderSidebarHistory();
    }

    // Check server health on page load
    checkServerHealth();


    // --- Global Helpers ---
    window.setInput = (text) => {
        if (!userInput) return;
        userInput.value = text;
        userInput.style.height = 'auto';
        userInput.style.height = (userInput.scrollHeight) + 'px';
        sendBtn.removeAttribute('disabled');
        sendMessage();
    };

    // --- Model Switcher ---
    modelBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            modelBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentModel = btn.dataset.model;

            // Update UI name if needed or just close
            const modelNameDisplay = document.querySelector('.model-name');
            if (modelNameDisplay && btn.textContent !== "DimpleAi") {
                // Keep DimpleAi or show current model? ChatGPT keeps name.
            }
            if (modelDropdown) modelDropdown.classList.add('hidden');
        });
    });

    // --- Voice Logic ---
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition;
    if (SpeechRecognition && voiceBtn) {
        recognition = new SpeechRecognition();
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            userInput.value = transcript;
            sendBtn.removeAttribute('disabled');
            sendMessage();
        };
        voiceBtn.addEventListener('click', () => recognition.start());
    }

    // --- Chat Logic ---
    if (userInput) {
        userInput.addEventListener('input', function () {
            this.style.height = 'auto';
            this.style.height = (this.scrollHeight) + 'px';
            sendBtn.disabled = this.value.trim().length === 0;
        });

        userInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });
    }

    if (sendBtn) sendBtn.addEventListener('click', sendMessage);


    async function sendMessage() {
        const text = userInput.value.trim();
        if (!text) return;

        welcomeContainer.classList.add('hidden');
        addMessage(text, 'user');
        userInput.value = '';
        userInput.style.height = 'auto';
        sendBtn.disabled = true;

        const isImage = /generate.*image|create.*image|draw|make.*picture|show.*image|image of|picture of|photo of|car|logo|design|illustration/i.test(text);
        const isVideo = /generate.*video|create.*video|make.*video|video of|animation/i.test(text);

        const loadingId = isImage || isVideo ? addMediaLoading(isImage ? 'image' : 'video') : addLoading();

        try {
            const apiBase = getApiBase();
            let endpoint = '/chat';
            let body = { message: text, model: currentModel };

            if (isImage) {
                endpoint = '/generate_image';
                body = { prompt: text };
            } else if (isVideo) {
                endpoint = '/generate_video';
                body = { prompt: text };
            }

            const response = await fetch(`${apiBase}${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });

            // Check if response is ok
            if (!response.ok) {
                throw new Error(`Server error: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            const loadingElement = document.getElementById(loadingId);
            if (loadingElement) loadingElement.remove();

            if (isImage && data.image_url) {
                addImageMessage(data.image_url, 'assistant', data.response);
            } else if (isVideo && data.video_url) {
                // Ensure we have a way to show video
                addVideoMessage(data.video_url, 'assistant', data.response);
            } else {
                addMessage(data.response || "No response.", 'assistant');
            }
        } catch (error) {
            const loadingElement = document.getElementById(loadingId);
            if (loadingElement) loadingElement.remove();

            // Detailed error message based on error type
            let errorMessage = "I'm having trouble connecting to my brain. Is the server running? 🧠\n\n";

            if (error.message.includes('Failed to fetch') || error.name === 'TypeError') {
                errorMessage += "**Connection Error:** Unable to reach the server.\n\n";
                errorMessage += "**Possible reasons:**\n";
                errorMessage += "1️⃣ The Flask server is not running (run `python app.py`)\n";
                errorMessage += "2️⃣ The server is running on a different port\n";
                errorMessage += "3️⃣ CORS is blocking the request\n";
                errorMessage += "4️⃣ Network connectivity issues\n\n";
                errorMessage += `**Technical Details:** ${error.message}`;
            } else if (error.message.includes('Server error')) {
                errorMessage += "**Server Error:** The server encountered an error.\n\n";
                errorMessage += `**Technical Details:** ${error.message}\n\n`;
                errorMessage += "Check the server console for more details.";
            } else {
                errorMessage += `**Error:** ${error.message}`;
            }

            addMessage(errorMessage, 'assistant');
        }
    }

    function addMessage(text, sender, isInitialLoad = false) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${sender}-message`;

        msgDiv.innerHTML = `
            <div class="message-content"></div>
        `;

        // Add action buttons for assistant
        if (sender === 'assistant') {
            const actionsDiv = document.createElement('div');
            actionsDiv.className = 'message-actions';
            actionsDiv.innerHTML = `
                <button class="action-btn" title="Listen"><i class="fa-solid fa-volume-high"></i></button>
                <button class="action-btn" title="Copy"><i class="fa-regular fa-copy"></i></button>
            `;

            // Add copy functionality
            const copyBtn = actionsDiv.querySelector('.fa-copy').parentElement;
            copyBtn.addEventListener('click', () => {
                navigator.clipboard.writeText(text);
                const originalHTML = copyBtn.innerHTML;
                copyBtn.innerHTML = '<i class="fa-solid fa-check"></i>';
                setTimeout(() => {
                    copyBtn.innerHTML = originalHTML;
                }, 2000);
            });

            // Add speak functionality
            const speakBtn = actionsDiv.querySelector('.fa-volume-high').parentElement;
            speakBtn.addEventListener('click', () => {
                const utterance = new SpeechSynthesisUtterance(text);
                window.speechSynthesis.speak(utterance);
            });

            msgDiv.appendChild(actionsDiv);
            if (!isInitialLoad) actionsDiv.style.opacity = '0'; // Hide during typing
        }

        chatHistory.appendChild(msgDiv);
        const contentDiv = msgDiv.querySelector('.message-content');

        if (sender === 'assistant' && !isInitialLoad) {
            typeWriterEffect(contentDiv, text, msgDiv.querySelector('.message-actions'));
        } else {
            contentDiv.innerHTML = marked.parse(text);
            if (window.renderMathInElement) {
                renderMathInElement(contentDiv, {
                    delimiters: [
                        { left: '$$', right: '$$', display: true },
                        { left: '$', right: '$', display: false }
                    ]
                });
            }
        }

        chatContainer.scrollTop = chatContainer.scrollHeight;

        chatContainer.scrollTop = chatContainer.scrollHeight;

        if (!isInitialLoad) {
            saveToConversation({ type: 'text', text, sender });
        }
    }

    function addImageMessage(url, sender, caption, isInitialLoad = false) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message assistant-message`;
        msgDiv.innerHTML = `
            <div class="message-content">
                <p>${caption}</p>
                <div class="media-container">
                    <img src="${url}" style="max-width:100%; border-radius:12px; margin-top:10px;">
                    <button class="download-media-btn" onclick="downloadMedia('${url}', 'image.png')" title="Download Image">
                        <i class="fa-solid fa-download"></i> Download
                    </button>
                </div>
            </div>
        `;
        chatHistory.appendChild(msgDiv);
        chatContainer.scrollTop = chatContainer.scrollHeight;

        if (!isInitialLoad) {
            saveToConversation({ type: 'image', url, sender, caption });
        }
    }

    function saveToConversation(message) {
        if (!currentConversationId) {
            currentConversationId = 'conv-' + Date.now();
            localStorage.setItem('currentConversationId', currentConversationId);
            conversations.push({
                id: currentConversationId,
                title: message.text ? message.text.substring(0, 30) + '...' : 'Image Request',
                messages: []
            });
        }

        const conv = conversations.find(c => c.id === currentConversationId);
        if (conv) {
            conv.messages.push(message);
            localStorage.setItem('conversations', JSON.stringify(conversations));
            renderSidebarHistory();
        }
    }

    function typeWriterEffect(element, text, actionsElement = null) {
        const lines = text.split('\n');
        let i = 0;
        let cumulativeText = "";
        element.innerHTML = '<span class="typing-cursor"></span>';

        const interval = setInterval(() => {
            if (i < lines.length) {
                cumulativeText += (i > 0 ? '\n' : '') + lines[i];
                // Parse markdown and add cursor
                element.innerHTML = marked.parse(cumulativeText) + '<span class="typing-cursor"></span>';

                // Render Math formulas if present
                if (window.renderMathInElement) {
                    renderMathInElement(element, {
                        delimiters: [
                            { left: '$$', right: '$$', display: true },
                            { left: '$', right: '$', display: false }
                        ],
                        throwOnError: false
                    });
                }

                i++;
                chatContainer.scrollTop = chatContainer.scrollHeight;
            } else {
                clearInterval(interval);
                element.innerHTML = marked.parse(cumulativeText);
                if (window.renderMathInElement) {
                    renderMathInElement(element, {
                        delimiters: [
                            { left: '$$', right: '$$', display: true },
                            { left: '$', right: '$', display: false }
                        ],
                        throwOnError: false
                    });
                }

                // Add copy buttons to code blocks
                addCopyButtonsToCodeBlocks(element);

                if (actionsElement) {
                    actionsElement.style.transition = 'opacity 0.2s ease';
                    actionsElement.style.opacity = '1';
                }
            }
        }, 60);
    }

    function addCopyButtonsToCodeBlocks(container) {
        const codeBlocks = container.querySelectorAll('pre code');
        codeBlocks.forEach(codeBlock => {
            const pre = codeBlock.parentElement;
            if (!pre.querySelector('.code-copy-btn')) {
                const copyBtn = document.createElement('button');
                copyBtn.className = 'code-copy-btn';
                copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy';
                copyBtn.onclick = () => {
                    navigator.clipboard.writeText(codeBlock.textContent);
                    copyBtn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
                    setTimeout(() => {
                        copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy';
                    }, 2000);
                };
                pre.style.position = 'relative';
                pre.insertBefore(copyBtn, pre.firstChild);
            }
        });
    }

    window.downloadMedia = function (url, filename) {
        fetch(url)
            .then(response => response.blob())
            .then(blob => {
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = filename;
                link.click();
                URL.revokeObjectURL(link.href);
            })
            .catch(err => console.error('Download failed:', err));
    };

    async function showerEmojis() {
        try {
            const apiBase = getApiBase();
            const response = await fetch(`${apiBase}/get_emojis?count=20`);
            const data = await response.json();

            const fallback = ['🌟', '✨', '🚀', '🌈', '💎', '🔥', '💖', '🎉', '🍎', '🍕', '🐱', '🐶', '🌍', '⚡', '💡', '🎨', '🏆', '🎮', '🛸', '🛰️'];
            const emojis = data.emojis && data.emojis.length >= 20 ? data.emojis : fallback;

            for (let i = 0; i < 20; i++) {
                setTimeout(() => {
                    const emoji = document.createElement('div');
                    emoji.textContent = emojis[i % emojis.length];
                    emoji.style.position = 'fixed';
                    emoji.style.left = Math.random() * 100 + 'vw';
                    emoji.style.top = '-50px';
                    emoji.style.fontSize = Math.random() * 20 + 20 + 'px';
                    emoji.style.zIndex = '9999';
                    emoji.style.transition = 'transform 2s linear, opacity 2s ease-out';
                    emoji.style.pointerEvents = 'none';
                    document.body.appendChild(emoji);

                    requestAnimationFrame(() => {
                        emoji.style.transform = `translateY(${window.innerHeight + 100}px) rotate(${Math.random() * 360}deg)`;
                        emoji.style.opacity = '0';
                    });

                    setTimeout(() => emoji.remove(), 2000);
                }, i * 50);
            }
        } catch (e) {
            console.error("Emoji rain failed", e);
        }
    }


    function addLoading() {
        const id = 'loading-' + Date.now();
        const msgDiv = document.createElement('div');
        msgDiv.className = 'message assistant-message';
        msgDiv.id = id;
        msgDiv.innerHTML = `
            <div class="message-content"><i class="fa-solid fa-circle-notch fa-spin"></i></div>
        `;
        chatHistory.appendChild(msgDiv);
        chatContainer.scrollTop = chatContainer.scrollHeight;
        return id;
    }

    function addMediaLoading(type) {
        const id = 'loading-' + Date.now();
        const msgDiv = document.createElement('div');
        msgDiv.className = 'message assistant-message';
        msgDiv.id = id;
        const icon = type === 'image' ? 'fa-image' : 'fa-video';
        msgDiv.innerHTML = `
            <div class="message-content">
                <div class="media-loader">
                    <i class="fa-solid ${icon} media-loader-icon"></i>
                    <div style="font-size: 0.9rem; font-weight: 500;">Generating Your ${type.toUpperCase()}...</div>
                    <div class="media-loader-bar">
                        <div class="media-loader-progress"></div>
                    </div>
                </div>
            </div>
        `;
        chatHistory.appendChild(msgDiv);
        chatContainer.scrollTop = chatContainer.scrollHeight;
        return id;
    }

    function addVideoMessage(url, sender, caption) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message assistant-message`;
        msgDiv.innerHTML = `
            <div class="message-content">
                <p>${caption}</p>
                <div class="media-container">
                    <video src="${url}" controls style="max-width:100%; border-radius:12px; margin-top:10px;"></video>
                    <button class="download-media-btn" onclick="downloadMedia('${url}', 'video.mp4')" title="Download Video">
                        <i class="fa-solid fa-download"></i> Download
                    </button>
                </div>
            </div>
        `;
        chatHistory.appendChild(msgDiv);
        chatContainer.scrollTop = chatContainer.scrollHeight;
        saveToConversation({ type: 'video', url, sender, caption });
    }
});
