// Intake-focused chatbot: collects day, name, age, meal photo, and description

class MealIntakeChatbot {
    constructor() {
        this.messagesContainer = document.getElementById('messages-container');
        this.chatForm = document.getElementById('chat-input-form');
        this.chatInput = document.getElementById('chat-input');
        this.imageInput = document.getElementById('image-input');
        this.restartBtn = document.getElementById('restart-btn');
        this.uploadBtn = document.getElementById('upload-btn');
        this.profilesList = document.getElementById('profiles-list');
        this.clearProfilesBtn = document.getElementById('clear-profiles-btn');

        this.steps = [
            {
                id: 'day',
                type: 'choice',
                prompt: 'Which day are you logging?',
                options: [
                    { label: 'Day1', value: 'day1' },
                    { label: 'Day2', value: 'day2' },
                    { label: 'Day3', value: 'day3' }
                ]
            },
            { id: 'name', type: 'text', prompt: 'What is your name?' },
            { id: 'age', type: 'number', prompt: 'How old are you? (years)' },
            { id: 'image', type: 'file', prompt: 'Please upload a photo of your meal.' },
            { id: 'description', type: 'text', prompt: 'Briefly describe the meal in the photo. For example apple, 100g; egg, 2; steak, 10cm*10cm; rice, a fist' }
        ];

        this.answers = {};
        this.imageFile = null;
        this.currentStep = 0;
        this.isSubmitting = false;
        this.profiles = []; 
        // Clarification state for description parsing
        this.pendingClarifications = [];
        this.clarifyIndex = -1;
        this.partialDescriptionItems = [];
        this.inClarificationMode = false;

        this.attachEvents();
        this.loadProfiles();
        this.startConversation();
    }

    attachEvents() {
        this.chatForm.addEventListener('submit', (e) => this.handleSubmit(e));
        this.imageInput.addEventListener('change', (e) => this.handleFileSelected(e));
        this.restartBtn.addEventListener('click', () => this.resetFlow());
        if (this.uploadBtn) this.uploadBtn.addEventListener('click', () => this.imageInput.click());
        if (this.profilesList) this.profilesList.addEventListener('click', (e) => this.handleProfileAction(e));
        if (this.clearProfilesBtn) this.clearProfilesBtn.addEventListener('click', () => this.clearProfiles());
    }

    startConversation() {
        this.messagesContainer.innerHTML = '';
        this.answers = {};
        this.imageFile = null;
        this.currentStep = 0;
        this.isSubmitting = false;

        this.addMessage("Hello! I'll guide you through five quick questions: day, name, age, a meal photo, and a short description. Let's start.");
        this.askCurrentStep();
        this.renderProfiles();
    }

    askCurrentStep() {
        const step = this.steps[this.currentStep];
        if (!step) {
            // All steps complete
            this.submitEntry();
            return;
        }

        if (step.type === 'choice') {
            this.renderChoiceStep(step);
        } else if (step.type === 'file') {
            this.renderFileStep(step);
        } else {
            this.renderTextStep(step);
        }
    }

    renderChoiceStep(step) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message bot-message';

        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';

        const choiceContent = document.createElement('div');
        choiceContent.className = 'choice-content';

        const prompt = document.createElement('p');
        prompt.className = 'choice-prompt';
        prompt.textContent = step.prompt;

        const buttonsDiv = document.createElement('div');
        buttonsDiv.className = 'choice-buttons';

        step.options.forEach(option => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'choice-chip';
            btn.textContent = option.label;
            btn.onclick = () => {
                // Remove active class from all buttons in this group
                buttonsDiv.querySelectorAll('.choice-chip').forEach(b => {
                    b.classList.remove('active');
                });
                // Add active class to clicked button
                btn.classList.add('active');
                
                this.answers[step.id] = option.value;
                // Show the Next button
                nextBtn.style.display = 'inline-block';
            };
            buttonsDiv.appendChild(btn);
        });

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'btn-primary choice-next-btn';
        nextBtn.textContent = 'Next';
        nextBtn.style.display = 'none';
        nextBtn.onclick = () => {
            this.currentStep++;
            this.askCurrentStep();
        };
        buttonsDiv.appendChild(nextBtn);

        choiceContent.appendChild(prompt);
        choiceContent.appendChild(buttonsDiv);
        contentDiv.appendChild(choiceContent);
        messageDiv.appendChild(contentDiv);
        this.messagesContainer.appendChild(messageDiv);
        this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    }

    renderFileStep(step) {
        this.addMessage(step.prompt);
        this.uploadBtn.style.display = 'block';
        this.chatInput.style.display = 'none';
        this.chatInput.value = '';
    }

    renderTextStep(step) {
        this.addMessage(step.prompt);
        this.uploadBtn.style.display = 'none';
        this.chatInput.style.display = 'block';
        this.chatInput.focus();
        this.chatInput.placeholder = 'Type your answer here';
    }

    handleFileSelected(e) {
        const file = e.target.files[0];
        if (!file) return;

        this.imageFile = file;
        const url = URL.createObjectURL(file);

        // Show preview in chat
        const previewDiv = document.createElement('div');
        previewDiv.className = 'image-preview';
        const img = document.createElement('img');
        img.src = url;
        previewDiv.appendChild(img);

        const caption = document.createElement('div');
        caption.className = 'caption';
        caption.textContent = '✓ Image selected';
        previewDiv.appendChild(caption);

        const msgDiv = this.addMessage('', 'user');
        msgDiv.querySelector('.message-content').appendChild(previewDiv);
        this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;

        // Move to next step
        this.answers['image'] = file.name;
        this.currentStep++;
        this.askCurrentStep();
    }

    handleSubmit(e) {
        e.preventDefault();
        const input = this.chatInput.value.trim();
        
        if (!input) return;

        // Handle clarification mode
        if (this.inClarificationMode) {
            this.handleClarificationInput(input);
            return;
        }

        const step = this.steps[this.currentStep];
        if (!step) return;

        // Validate input based on step type
        if (step.type === 'number') {
            const age = parseInt(input);
            if (isNaN(age) || age < 1 || age > 120) {
                this.addMessage('⚠️ Please enter a valid age between 1 and 120.', 'bot');
                this.chatInput.value = '';
                return;
            }
            this.answers[step.id] = age;
        } else {
            this.answers[step.id] = input;
        }

        // Show user answer
        this.addMessage(input, 'user');
        this.chatInput.value = '';

        // If description step and needs clarification
        if (step.id === 'description') {
            this.processDescription(input);
        } else {
            this.currentStep++;
            this.askCurrentStep();
        }
    }

    processDescription(desc) {
        const items = desc.split(';').map(s => s.trim()).filter(s => s);
        this.pendingClarifications = [];
        this.partialDescriptionItems = [];

        items.forEach(item => {
            if (!item.includes(',') && !item.match(/\d+/)) {
                // No quantity found
                this.pendingClarifications.push(item);
            } else {
                this.partialDescriptionItems.push(item);
            }
        });

        if (this.pendingClarifications.length > 0) {
            this.clarifyIndex = 0;
            this.inClarificationMode = true;
            this.askClarification();
        } else {
            this.answers['description'] = this.partialDescriptionItems.join('; ');
            this.currentStep++;
            this.submitEntry();
        }
    }

    askClarification() {
        if (this.clarifyIndex >= this.pendingClarifications.length) {
            this.answers['description'] = this.partialDescriptionItems.join('; ');
            this.currentStep++;
            this.submitEntry();
            return;
        }

        const item = this.pendingClarifications[this.clarifyIndex];
        this.addMessage(`How many ${item}? (e.g., "100g" or "2" or "10cm*10cm")`);
    }

    handleClarificationInput(input) {
        const item = this.pendingClarifications[this.clarifyIndex];
        const normalized = this.normalizeClarificationAnswer(item, input);
        this.partialDescriptionItems.push(normalized);
        this.addMessage(input, 'user');

        this.clarifyIndex++;
        if (this.clarifyIndex >= this.pendingClarifications.length) {
            this.inClarificationMode = false;
            this.answers['description'] = this.partialDescriptionItems.join('; ');
            this.currentStep++;
            this.submitEntry();
        } else {
            this.askClarification();
        }
        this.chatInput.value = '';
    }

    normalizeClarificationAnswer(item, input) {
        const qty = input.trim();
        if (qty.includes(item) || item.includes(qty)) {
            return `${item}, ${qty}`;
        }
        if (qty.startsWith(item) || qty.endsWith(item)) {
            return `${item}, ${qty.replace(item, '').trim()}`;
        }
        return `${item}, ${qty}`;
    }

    async submitEntry() {
        if (this.isSubmitting) return;
        this.isSubmitting = true;

        if (!this.imageFile) {
            this.addMessage('⚠️ Image is required. Please restart and upload a meal photo.', 'bot');
            this.isSubmitting = false;
            return;
        }

        const formData = new FormData();
        formData.append('day', this.answers.day);
        formData.append('name', this.answers.name);
        formData.append('age', this.answers.age);
        formData.append('description', this.answers.description);
        formData.append('image', this.imageFile);

        const loadingMsg = this.addMessage('📤 Saving your meal entry...', 'bot', true);

        try {
            const response = await fetch('/api/meal-entry', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();

            if (!response.ok) {
                this.updateMessage(loadingMsg, `❌ ${result.error || 'Failed to save entry'}`);
                this.isSubmitting = false;
                return;
            }

            this.updateMessage(loadingMsg, '✅ Entry saved successfully!');
            this.addProfile(result);
            this.resetFlow();

        } catch (error) {
            console.error('Error:', error);
            this.updateMessage(loadingMsg, '❌ Error saving entry. Please try again.');
            this.isSubmitting = false;
        }
    }

    addMessage(text, sender = 'bot', isLoading = false) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}-message`;
        if (isLoading) messageDiv.classList.add('loading');

        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        
        if (isLoading) {
            contentDiv.innerHTML = `<div class="loading-spinner"></div> ${text}`;
        } else {
            contentDiv.innerHTML = text;
        }

        messageDiv.appendChild(contentDiv);
        this.messagesContainer.appendChild(messageDiv);
        this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;

        return messageDiv;
    }

    updateMessage(messageElement, newText) {
        const contentDiv = messageElement.querySelector('.message-content');
        contentDiv.innerHTML = newText;
        messageElement.classList.remove('loading');
    }

    resetFlow() {
        this.currentStep = 0;
        this.answers = {};
        this.imageFile = null;
        this.pendingClarifications = [];
        this.clarifyIndex = -1;
        this.partialDescriptionItems = [];
        this.inClarificationMode = false;
        this.isSubmitting = false;
        this.chatInput.value = '';
        this.imageInput.value = '';
        this.uploadBtn.style.display = 'none';
        this.chatInput.style.display = 'block';
        this.startConversation();
    }

    addProfile(entry) {
        const day = entry.day.replace('day', 'Day');
        const dayNum = parseInt(day.replace('Day', ''));
        
        // Count entries for this day
        const dayEntries = this.profiles.filter(p => p.day === day);
        const entryNum = dayEntries.length + 1;
        
        const timestamp = new Date().toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit', 
            second: '2-digit',
            hour12: false 
        });
        
        const profile = {
            day: day,
            name: entry.name,
            age: entry.age,
            description: entry.description,
            image_path: entry.image_path,
            title: `${day.toLowerCase()}-${entryNum}, ${timestamp}`,
            timestamp: Date.now()
        };

        this.profiles.push(profile);
        this.saveProfiles();
        this.renderProfiles();
    }

    loadProfiles() {
        const saved = localStorage.getItem('mealProfiles');
        this.profiles = saved ? JSON.parse(saved) : [];
    }

    saveProfiles() {
        localStorage.setItem('mealProfiles', JSON.stringify(this.profiles));
    }

    renderProfiles() {
        if (!this.profilesList) return;

        if (this.profiles.length === 0) {
            this.profilesList.innerHTML = '<div class="empty-state">No entries yet. Complete a round to see it here.</div>';
            return;
        }

        // Group profiles by day
        const groupedByDay = {
            'Day3': [],
            'Day2': [],
            'Day1': []
        };

        this.profiles.forEach((profile, originalIndex) => {
            groupedByDay[profile.day].push({ profile, originalIndex });
        });

        // Sort within each day by entry number descending
        Object.keys(groupedByDay).forEach(day => {
            groupedByDay[day].sort((a, b) => {
                const aMatch = a.profile.title.match(/day\d+-(\d+)/);
                const bMatch = b.profile.title.match(/day\d+-(\d+)/);
                if (aMatch && bMatch) {
                    return parseInt(bMatch[1]) - parseInt(aMatch[1]);
                }
                return 0;
            });
        });

        this.profilesList.innerHTML = '';
        
        // Render Day 3, Day 2, Day 1 in order
        ['Day3', 'Day2', 'Day1'].forEach(dayKey => {
            const dayProfiles = groupedByDay[dayKey];
            if (dayProfiles.length === 0) return;

            const dayGroup = document.createElement('div');
            dayGroup.className = 'day-group';

            const dayHeader = document.createElement('div');
            dayHeader.className = 'day-group-header';
            dayHeader.textContent = dayKey.replace('Day', 'Day ');
            dayGroup.appendChild(dayHeader);

            const cardsContainer = document.createElement('div');
            cardsContainer.className = 'day-group-cards';

            dayProfiles.forEach(({ profile, originalIndex }) => {
                const card = document.createElement('div');
            card.className = 'profile-card';

            const content = document.createElement('div');
            content.className = 'profile-content';

            const title = document.createElement('div');
            title.className = 'profile-title';
            title.textContent = profile.title;

            const meta = document.createElement('div');
            meta.className = 'profile-meta';
            meta.textContent = `${profile.name}, ${profile.age} years`;

            const body = document.createElement('div');
            body.className = 'profile-body';

            if (profile.image_path) {
                const thumb = document.createElement('img');
                thumb.className = 'profile-thumb';
                thumb.src = profile.image_path;
                thumb.alt = 'Meal photo';
                body.appendChild(thumb);
            }

            const desc = document.createElement('div');
            desc.style.marginTop = '6px';
            desc.innerHTML = profile.description.split(';').map(s => s.trim()).join('<br>');
            body.appendChild(desc);

            content.appendChild(title);
            content.appendChild(meta);
            content.appendChild(body);
            card.appendChild(content);

            const actions = document.createElement('div');
            actions.className = 'profile-actions';

            const editBtn = document.createElement('button');
            editBtn.className = 'btn-secondary';
            editBtn.textContent = 'Edit';
            editBtn.onclick = () => this.editProfile(originalIndex);

            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'btn-secondary';
            deleteBtn.textContent = 'Delete';
            deleteBtn.onclick = () => this.deleteProfile(originalIndex);

            actions.appendChild(editBtn);
            actions.appendChild(deleteBtn);
            card.appendChild(actions);

            cardsContainer.appendChild(card);
        });

        dayGroup.appendChild(cardsContainer);
        this.profilesList.appendChild(dayGroup);
        });
    }

    handleProfileAction(e) {
        // Handled via onclick in renderProfiles
    }

    editProfile(index) {
        const profile = this.profiles[index];
        if (!profile) return;
        
        const newDescription = prompt(`Edit meal description for "${profile.title}":`, profile.description);
        if (newDescription !== null && newDescription.trim() !== '') {
            profile.description = newDescription.trim();
            this.saveProfiles();
            this.renderProfiles();
            this.addMessage('✓ Profile updated.', 'bot');
        }
    }

    deleteProfile(index) {
        if (confirm('Are you sure you want to delete this entry?')) {
            this.profiles.splice(index, 1);
            this.saveProfiles();
            this.renderProfiles();
            this.addMessage('✓ Entry deleted.', 'bot');
        }
    }

    clearProfiles() {
        if (confirm('Are you sure you want to clear all entries? This cannot be undone.')) {
            this.profiles = [];
            this.saveProfiles();
            this.renderProfiles();
            this.addMessage('✓ All entries cleared.', 'bot');
        }
    }
}

// Initialize chatbot when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.mealChatbot = new MealIntakeChatbot();
});
