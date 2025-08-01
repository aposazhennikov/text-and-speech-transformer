// Speech Recognition JavaScript functionality.

class SpeechRecognition {
    constructor() {
        this.isRecording = false;
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.recognition = null;
        this.stream = null;
        
        this.init();
    }

    // Initialize speech recognition.
    init() {
        this.setupElements();
        this.setupEventListeners();
        this.setupWebSpeechAPI();
        this.updateUI();
    }

    // Setup DOM elements.
    setupElements() {
        this.recordBtn = document.getElementById('recordBtn');
        this.statusText = document.querySelector('.status-text');
        this.audioWave = document.querySelector('.audio-wave');
        this.transcriptionResult = document.getElementById('transcriptionResult');
        this.copyBtn = document.getElementById('copyBtn');
        this.clearBtn = document.getElementById('clearBtn');
        this.audioFileInput = document.getElementById('audioFile');
        this.languageSelect = document.getElementById('language');
        this.qualitySelect = document.getElementById('quality');
        this.realtimeCheckbox = document.getElementById('realtime');
    }

    // Setup event listeners.
    setupEventListeners() {
        if (this.recordBtn) {
            this.recordBtn.addEventListener('click', () => this.toggleRecording());
        }

        if (this.copyBtn) {
            this.copyBtn.addEventListener('click', () => this.copyTranscription());
        }

        if (this.clearBtn) {
            this.clearBtn.addEventListener('click', () => this.clearTranscription());
        }

        if (this.audioFileInput) {
            this.audioFileInput.addEventListener('change', (e) => this.handleFileUpload(e));
        }

        if (this.languageSelect) {
            this.languageSelect.addEventListener('change', () => this.updateRecognitionSettings());
        }

        if (this.realtimeCheckbox) {
            this.realtimeCheckbox.addEventListener('change', () => this.updateRecognitionSettings());
        }
    }

    // Setup Web Speech API.
    setupWebSpeechAPI() {
        if ('webkitSpeechRecognition' in window) {
            this.recognition = new webkitSpeechRecognition();
        } else if ('SpeechRecognition' in window) {
            this.recognition = new SpeechRecognition();
        }

        if (this.recognition) {
            this.recognition.continuous = true;
            this.recognition.interimResults = true;
            this.recognition.lang = this.languageSelect?.value || 'en-US';

            this.recognition.onstart = () => {
                console.log('Speech recognition started');
                this.updateStatus('Listening...');
            };

            this.recognition.onresult = (event) => {
                this.handleRecognitionResult(event);
            };

            this.recognition.onerror = (event) => {
                console.error('Speech recognition error:', event.error);
                this.updateStatus('Recognition error occurred');
                Utils.showNotification(`Speech recognition error: ${event.error}`, 'error');
                this.stopRecording();
            };

            this.recognition.onend = () => {
                console.log('Speech recognition ended');
                if (this.isRecording) {
                    this.updateStatus('Recognition stopped');
                    this.stopRecording();
                }
            };
        } else {
            console.warn('Speech recognition not supported');
            Utils.showNotification('Speech recognition not supported in this browser', 'error');
        }
    }

    // Toggle recording state.
    async toggleRecording() {
        if (this.isRecording) {
            this.stopRecording();
        } else {
            await this.startRecording();
        }
    }

    // Start recording.
    async startRecording() {
        try {
            // Request microphone permission.
            this.stream = await navigator.mediaDevices.getUserMedia({ 
                audio: { 
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                } 
            });

            // Setup MediaRecorder for audio recording.
            this.mediaRecorder = new MediaRecorder(this.stream);
            this.audioChunks = [];

            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.audioChunks.push(event.data);
                }
            };

            this.mediaRecorder.onstop = () => {
                this.processRecordedAudio();
            };

            // Start recording.
            this.mediaRecorder.start(1000); // Collect data every second.
            this.isRecording = true;

            // Start speech recognition if enabled and available.
            if (this.recognition && this.realtimeCheckbox?.checked) {
                this.recognition.start();
            }

            this.updateUI();
            this.startWaveAnimation();
            this.updateStatus('Recording... Click to stop');

            Utils.showNotification('Recording started', 'success');

        } catch (error) {
            console.error('Error starting recording:', error);
            Utils.showNotification('Failed to access microphone', 'error');
            this.updateStatus('Failed to start recording');
        }
    }

    // Stop recording.
    stopRecording() {
        this.isRecording = false;

        if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
            this.mediaRecorder.stop();
        }

        if (this.recognition) {
            this.recognition.stop();
        }

        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
        }

        this.updateUI();
        this.stopWaveAnimation();
        this.updateStatus('Processing...');

        Utils.showNotification('Recording stopped', 'success');
    }

    // Process recorded audio.
    processRecordedAudio() {
        if (this.audioChunks.length === 0) {
            this.updateStatus('No audio recorded');
            return;
        }

        const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(audioBlob);

        // Create audio element for playback (optional).
        console.log('Recorded audio blob:', audioBlob);
        console.log('Audio URL:', audioUrl);

        // Here you would typically send the audio to your backend for processing.
        this.simulateTranscription();
    }

    // Handle speech recognition results.
    handleRecognitionResult(event) {
        let finalTranscript = '';
        let interimTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            
            if (event.results[i].isFinal) {
                finalTranscript += transcript;
            } else {
                interimTranscript += transcript;
            }
        }

        // Update transcription display.
        const existingText = this.getExistingTranscription();
        const newText = existingText + finalTranscript;
        
        this.updateTranscription(newText + (interimTranscript ? ` <span style="color: #6B7280; font-style: italic;">${interimTranscript}</span>` : ''));

        if (finalTranscript) {
            console.log('Final transcript:', finalTranscript);
        }
    }

    // Get existing transcription text (without interim results).
    getExistingTranscription() {
        const element = this.transcriptionResult.querySelector('.transcription-text') || this.transcriptionResult;
        const text = element.textContent || '';
        return text.replace(/\s+/g, ' ').trim();
    }

    // Update transcription display.
    updateTranscription(text) {
        if (!text || text.trim() === '') {
            this.showEmptyState();
            return;
        }

        // Remove empty state if exists.
        const emptyState = this.transcriptionResult.querySelector('.empty-state');
        if (emptyState) {
            emptyState.remove();
        }

        // Update or create transcription text element.
        let textElement = this.transcriptionResult.querySelector('.transcription-text');
        if (!textElement) {
            textElement = document.createElement('div');
            textElement.className = 'transcription-text';
            this.transcriptionResult.appendChild(textElement);
        }

        textElement.innerHTML = text;
        
        // Scroll to bottom.
        textElement.scrollTop = textElement.scrollHeight;
    }

    // Show empty state.
    showEmptyState() {
        this.transcriptionResult.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                    <line x1="12" y1="19" x2="12" y2="23"></line>
                    <line x1="8" y1="23" x2="16" y2="23"></line>
                </svg>
                <p>Your transcribed text will appear here</p>
            </div>
        `;
    }

    // Copy transcription to clipboard.
    async copyTranscription() {
        const text = this.getExistingTranscription();
        if (!text) {
            Utils.showNotification('No text to copy', 'error');
            return;
        }

        await Utils.copyToClipboard(text);
    }

    // Clear transcription.
    clearTranscription() {
        this.showEmptyState();
        Utils.showNotification('Transcription cleared', 'success');
    }

    // Handle file upload.
    handleFileUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        // Validate file type.
        const allowedTypes = ['audio/mp3', 'audio/wav', 'audio/m4a', 'audio/webm', 'audio/ogg'];
        if (!Utils.validateFileType(file, allowedTypes)) {
            return;
        }

        // Validate file size (max 10MB).
        if (!Utils.validateFileSize(file, 10)) {
            return;
        }

        this.updateStatus('Processing uploaded file...');
        Utils.showNotification('File uploaded successfully', 'success');

        // Simulate processing uploaded file.
        setTimeout(() => {
            this.simulateTranscription();
        }, 2000);
    }

    // Simulate transcription (replace with actual API call).
    simulateTranscription() {
        const sampleTexts = [
            "Hello, this is a sample transcription of your audio. The speech recognition system has successfully converted your spoken words into text.",
            "Welcome to the AI Voice platform. Your audio has been processed and transcribed with high accuracy using advanced machine learning algorithms.",
            "This is a demonstration of our speech-to-text capabilities. The system can handle various accents and languages with excellent precision."
        ];

        const randomText = sampleTexts[Math.floor(Math.random() * sampleTexts.length)];
        
        // Simulate typing effect.
        this.typeText(randomText);
        this.updateStatus('Transcription complete');
    }

    // Type text with animation effect.
    typeText(text, speed = 50) {
        this.updateTranscription('');
        let index = 0;
        
        const typeInterval = setInterval(() => {
            this.updateTranscription(text.substring(0, index + 1));
            index++;
            
            if (index >= text.length) {
                clearInterval(typeInterval);
            }
        }, speed);
    }

    // Update UI based on recording state.
    updateUI() {
        if (this.recordBtn) {
            if (this.isRecording) {
                this.recordBtn.classList.add('recording');
                this.recordBtn.setAttribute('aria-label', 'Stop Recording');
            } else {
                this.recordBtn.classList.remove('recording');
                this.recordBtn.setAttribute('aria-label', 'Start Recording');
            }
        }

        if (this.audioWave) {
            if (this.isRecording) {
                this.audioWave.classList.add('recording');
            } else {
                this.audioWave.classList.remove('recording');
            }
        }
    }

    // Update status text.
    updateStatus(message) {
        if (this.statusText) {
            this.statusText.textContent = message;
        }
    }

    // Start wave animation.
    startWaveAnimation() {
        if (this.audioWave) {
            this.audioWave.classList.add('recording');
        }
    }

    // Stop wave animation.
    stopWaveAnimation() {
        if (this.audioWave) {
            this.audioWave.classList.remove('recording');
        }
    }

    // Update recognition settings.
    updateRecognitionSettings() {
        if (this.recognition) {
            this.recognition.lang = this.languageSelect?.value || 'en-US';
            console.log('Recognition language updated to:', this.recognition.lang);
        }
    }
}

// Initialize speech recognition when DOM is loaded.
document.addEventListener('DOMContentLoaded', function() {
    const speechRecognition = new SpeechRecognition();
    console.log('Speech Recognition module initialized');
});