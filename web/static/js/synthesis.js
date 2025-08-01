// Text-to-Speech Synthesis JavaScript functionality.

class TextToSpeech {
    constructor() {
        this.synthesis = window.speechSynthesis;
        this.voices = [];
        this.currentUtterance = null;
        this.isPlaying = false;
        
        this.init();
    }

    // Initialize text-to-speech.
    init() {
        this.setupElements();
        this.setupEventListeners();
        this.loadVoices();
        this.updateCharCounter();
    }

    // Setup DOM elements.
    setupElements() {
        this.textInput = document.getElementById('textInput');
        this.charCount = document.getElementById('charCount');
        this.synthesizeBtn = document.getElementById('synthesizeBtn');
        this.previewBtn = document.getElementById('previewBtn');
        this.pasteBtn = document.getElementById('pasteBtn');
        this.clearTextBtn = document.getElementById('clearTextBtn');
        this.voiceTypeSelect = document.getElementById('voiceType');
        this.speechRateSlider = document.getElementById('speechRate');
        this.pitchSlider = document.getElementById('pitch');
        this.volumeSlider = document.getElementById('volume');
        this.audioPlayer = document.getElementById('audioPlayer');
        this.audioElement = document.getElementById('audioElement');
        this.downloadBtn = document.getElementById('downloadBtn');
        this.processingIndicator = document.getElementById('processingIndicator');
        this.audioDuration = document.getElementById('audioDuration');
    }

    // Setup event listeners.
    setupEventListeners() {
        if (this.textInput) {
            this.textInput.addEventListener('input', () => this.updateCharCounter());
            this.textInput.addEventListener('paste', () => {
                setTimeout(() => this.updateCharCounter(), 10);
            });
        }

        if (this.synthesizeBtn) {
            this.synthesizeBtn.addEventListener('click', () => this.synthesizeText());
        }

        if (this.previewBtn) {
            this.previewBtn.addEventListener('click', () => this.previewSpeech());
        }

        if (this.pasteBtn) {
            this.pasteBtn.addEventListener('click', () => this.pasteText());
        }

        if (this.clearTextBtn) {
            this.clearTextBtn.addEventListener('click', () => this.clearText());
        }

        if (this.downloadBtn) {
            this.downloadBtn.addEventListener('click', () => this.downloadAudio());
        }

        // Setup slider value updates.
        this.setupSliderUpdates();

        // Listen for voices changed event.
        if (this.synthesis) {
            this.synthesis.addEventListener('voiceschanged', () => this.loadVoices());
        }
    }

    // Setup slider value updates.
    setupSliderUpdates() {
        const sliders = [
            { element: this.speechRateSlider, suffix: 'x' },
            { element: this.pitchSlider, suffix: 'x' },
            { element: this.volumeSlider, suffix: '%', multiplier: 100 }
        ];

        sliders.forEach(({ element, suffix, multiplier = 1 }) => {
            if (element) {
                const updateValue = () => {
                    const value = (parseFloat(element.value) * multiplier).toFixed(multiplier === 100 ? 0 : 1);
                    const valueSpan = element.parentNode.querySelector('.slider-value');
                    if (valueSpan) {
                        valueSpan.textContent = `${value}${suffix}`;
                    }
                };

                element.addEventListener('input', updateValue);
                updateValue(); // Initialize.
            }
        });
    }

    // Load available voices.
    loadVoices() {
        if (!this.synthesis) return;

        this.voices = this.synthesis.getVoices();
        
        if (this.voices.length === 0) {
            // Voices might not be loaded yet, try again.
            setTimeout(() => this.loadVoices(), 100);
            return;
        }

        this.populateVoiceSelect();
    }

    // Populate voice selection dropdown.
    populateVoiceSelect() {
        if (!this.voiceTypeSelect || this.voices.length === 0) return;

        // Clear existing options.
        this.voiceTypeSelect.innerHTML = '';

        // Group voices by gender and language.
        const femaleVoices = this.voices.filter(voice => 
            voice.name.toLowerCase().includes('female') || 
            voice.name.toLowerCase().includes('woman') ||
            ['Samantha', 'Victoria', 'Susan', 'Alice', 'Fiona'].some(name => voice.name.includes(name))
        );

        const maleVoices = this.voices.filter(voice => 
            voice.name.toLowerCase().includes('male') || 
            voice.name.toLowerCase().includes('man') ||
            ['Daniel', 'Alex', 'Tom', 'David', 'Fred'].some(name => voice.name.includes(name))
        );

        const otherVoices = this.voices.filter(voice => 
            !femaleVoices.includes(voice) && !maleVoices.includes(voice)
        );

        // Add female voices.
        if (femaleVoices.length > 0) {
            const femaleGroup = document.createElement('optgroup');
            femaleGroup.label = 'Female Voices';
            femaleVoices.slice(0, 5).forEach((voice, index) => {
                const option = document.createElement('option');
                option.value = voice.name;
                option.textContent = `${voice.name} - ${voice.lang}`;
                femaleGroup.appendChild(option);
            });
            this.voiceTypeSelect.appendChild(femaleGroup);
        }

        // Add male voices.
        if (maleVoices.length > 0) {
            const maleGroup = document.createElement('optgroup');
            maleGroup.label = 'Male Voices';
            maleVoices.slice(0, 5).forEach((voice, index) => {
                const option = document.createElement('option');
                option.value = voice.name;
                option.textContent = `${voice.name} - ${voice.lang}`;
                if (index === 0) option.selected = true; // Select first male voice by default.
                maleGroup.appendChild(option);
            });
            this.voiceTypeSelect.appendChild(maleGroup);
        }

        // Add other voices.
        if (otherVoices.length > 0) {
            const otherGroup = document.createElement('optgroup');
            otherGroup.label = 'Other Voices';
            otherVoices.slice(0, 3).forEach(voice => {
                const option = document.createElement('option');
                option.value = voice.name;
                option.textContent = `${voice.name} - ${voice.lang}`;
                otherGroup.appendChild(option);
            });
            this.voiceTypeSelect.appendChild(otherGroup);
        }

        console.log('Loaded voices:', this.voices.length);
    }

    // Update character counter.
    updateCharCounter() {
        if (!this.textInput || !this.charCount) return;

        const currentLength = this.textInput.value.length;
        const maxLength = this.textInput.getAttribute('maxlength') || 5000;
        
        this.charCount.textContent = currentLength;
        
        // Change color based on usage.
        if (currentLength > maxLength * 0.9) {
            this.charCount.style.color = '#EF4444'; // Red.
        } else if (currentLength > maxLength * 0.7) {
            this.charCount.style.color = '#F59E0B'; // Orange.
        } else {
            this.charCount.style.color = '#6B7280'; // Gray.
        }
    }

    // Paste text from clipboard.
    async pasteText() {
        const text = await Utils.pasteFromClipboard();
        if (text && this.textInput) {
            this.textInput.value = text;
            this.updateCharCounter();
            Utils.showNotification('Text pasted successfully', 'success');
        }
    }

    // Clear text input.
    clearText() {
        if (this.textInput) {
            this.textInput.value = '';
            this.updateCharCounter();
            Utils.showNotification('Text cleared', 'success');
        }
    }

    // Get selected voice.
    getSelectedVoice() {
        if (!this.voiceTypeSelect) return null;
        
        const selectedVoiceName = this.voiceTypeSelect.value;
        return this.voices.find(voice => voice.name === selectedVoiceName) || this.voices[0];
    }

    // Create speech utterance.
    createUtterance(text) {
        const utterance = new SpeechSynthesisUtterance(text);
        
        // Apply settings.
        const selectedVoice = this.getSelectedVoice();
        if (selectedVoice) {
            utterance.voice = selectedVoice;
        }

        utterance.rate = this.speechRateSlider ? parseFloat(this.speechRateSlider.value) : 1;
        utterance.pitch = this.pitchSlider ? parseFloat(this.pitchSlider.value) : 1;
        utterance.volume = this.volumeSlider ? parseFloat(this.volumeSlider.value) : 0.8;

        return utterance;
    }

    // Preview speech using Web Speech API.
    previewSpeech() {
        const text = this.textInput?.value.trim();
        
        if (!text) {
            Utils.showNotification('Please enter some text to preview', 'error');
            return;
        }

        if (!this.synthesis) {
            Utils.showNotification('Speech synthesis not supported', 'error');
            return;
        }

        // Stop any current speech.
        this.synthesis.cancel();

        // Create and configure utterance.
        this.currentUtterance = this.createUtterance(text.substring(0, 200)); // Limit preview to 200 chars.

        this.currentUtterance.onstart = () => {
            this.isPlaying = true;
            Utils.setButtonLoading(this.previewBtn, true, 'Preview');
            this.previewBtn.textContent = 'Stop Preview';
        };

        this.currentUtterance.onend = () => {
            this.isPlaying = false;
            Utils.setButtonLoading(this.previewBtn, false, 'Preview');
        };

        this.currentUtterance.onerror = (event) => {
            console.error('Speech synthesis error:', event.error);
            Utils.showNotification(`Preview error: ${event.error}`, 'error');
            this.isPlaying = false;
            Utils.setButtonLoading(this.previewBtn, false, 'Preview');
        };

        // Start speaking.
        this.synthesis.speak(this.currentUtterance);
        Utils.showNotification('Preview started', 'success');
    }

    // Synthesize text (simulate API call).
    async synthesizeText() {
        const text = this.textInput?.value.trim();
        
        if (!text) {
            Utils.showNotification('Please enter some text to synthesize', 'error');
            return;
        }

        if (text.length > 5000) {
            Utils.showNotification('Text too long. Maximum 5000 characters allowed.', 'error');
            return;
        }

        // Show processing indicator.
        this.showProcessing(true);
        Utils.setButtonLoading(this.synthesizeBtn, true, 'Generate Speech');

        try {
            // Simulate API processing time.
            await new Promise(resolve => setTimeout(resolve, 3000));

            // Simulate successful synthesis.
            this.handleSynthesisSuccess();

        } catch (error) {
            console.error('Synthesis error:', error);
            Utils.showNotification('Failed to generate speech', 'error');
        } finally {
            this.showProcessing(false);
            Utils.setButtonLoading(this.synthesizeBtn, false, 'Generate Speech');
        }
    }

    // Handle successful synthesis.
    handleSynthesisSuccess() {
        // Create dummy audio data (in real app, this would come from API).
        const dummyAudioUrl = this.createDummyAudio();
        
        if (this.audioElement) {
            this.audioElement.src = dummyAudioUrl;
            this.audioElement.onloadedmetadata = () => {
                if (this.audioDuration) {
                    this.audioDuration.textContent = Utils.formatTime(this.audioElement.duration);
                }
            };
        }

        this.showAudioPlayer(true);
        Utils.showNotification('Speech generated successfully!', 'success');
    }

    // Create dummy audio for demonstration.
    createDummyAudio() {
        // Create a simple sine wave audio for demonstration.
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const sampleRate = audioContext.sampleRate;
        const duration = 5; // 5 seconds.
        const frameCount = sampleRate * duration;
        
        const arrayBuffer = audioContext.createBuffer(1, frameCount, sampleRate);
        const channelData = arrayBuffer.getChannelData(0);
        
        // Generate sine wave.
        for (let i = 0; i < frameCount; i++) {
            channelData[i] = Math.sin(2 * Math.PI * 440 * i / sampleRate) * 0.3;
        }

        // Convert to blob (simplified - in real app, use proper audio encoding).
        const blob = new Blob(['dummy audio data'], { type: 'audio/wav' });
        return URL.createObjectURL(blob);
    }

    // Show/hide processing indicator.
    showProcessing(show) {
        if (this.processingIndicator) {
            this.processingIndicator.style.display = show ? 'flex' : 'none';
        }
    }

    // Show/hide audio player.
    showAudioPlayer(show) {
        if (this.audioPlayer) {
            this.audioPlayer.style.display = show ? 'block' : 'none';
        }
    }

    // Download generated audio.
    downloadAudio() {
        if (!this.audioElement || !this.audioElement.src) {
            Utils.showNotification('No audio to download', 'error');
            return;
        }

        const link = document.createElement('a');
        link.href = this.audioElement.src;
        link.download = `synthesized-speech-${Date.now()}.mp3`;
        link.click();

        Utils.showNotification('Audio download started', 'success');
    }
}

// Initialize text-to-speech when DOM is loaded.
document.addEventListener('DOMContentLoaded', function() {
    const textToSpeech = new TextToSpeech();
    console.log('Text-to-Speech module initialized');
});