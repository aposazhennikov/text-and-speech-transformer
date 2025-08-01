// Main JavaScript functionality for AI Voice application.

// Navigation function.
function navigateTo(path) {
    window.location.href = path;
}

// Utility functions.
const Utils = {
    // Format time duration in MM:SS format.
    formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);
        return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    },

    // Show notification message.
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        // Apply styles.
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'error' ? '#EF4444' : type === 'success' ? '#10B981' : '#3B82F6'};
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            z-index: 1000;
            opacity: 0;
            transform: translateX(100%);
            transition: all 0.3s ease-in-out;
            font-family: 'Inter', sans-serif;
            font-weight: 500;
            max-width: 300px;
            word-wrap: break-word;
        `;

        document.body.appendChild(notification);

        // Animate in.
        setTimeout(() => {
            notification.style.opacity = '1';
            notification.style.transform = 'translateX(0)';
        }, 100);

        // Remove after 5 seconds.
        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 5000);
    },

    // Copy text to clipboard.
    async copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            this.showNotification('Copied to clipboard!', 'success');
            return true;
        } catch (err) {
            console.error('Failed to copy text: ', err);
            this.showNotification('Failed to copy text', 'error');
            return false;
        }
    },

    // Paste text from clipboard.
    async pasteFromClipboard() {
        try {
            const text = await navigator.clipboard.readText();
            return text;
        } catch (err) {
            console.error('Failed to paste text: ', err);
            this.showNotification('Failed to paste text', 'error');
            return '';
        }
    },

    // Validate file type.
    validateFileType(file, allowedTypes) {
        const fileType = file.type;
        const isValid = allowedTypes.some(type => fileType.includes(type));
        
        if (!isValid) {
            this.showNotification(`Invalid file type. Allowed: ${allowedTypes.join(', ')}`, 'error');
        }
        
        return isValid;
    },

    // Validate file size (in MB).
    validateFileSize(file, maxSizeMB = 10) {
        const fileSizeMB = file.size / (1024 * 1024);
        const isValid = fileSizeMB <= maxSizeMB;
        
        if (!isValid) {
            this.showNotification(`File too large. Maximum size: ${maxSizeMB}MB`, 'error');
        }
        
        return isValid;
    },

    // Create loading state for buttons.
    setButtonLoading(button, isLoading, originalText) {
        if (isLoading) {
            button.disabled = true;
            button.setAttribute('data-original-text', originalText || button.textContent);
            button.innerHTML = `
                <div style="display: flex; align-items: center; gap: 8px;">
                    <div style="width: 16px; height: 16px; border: 2px solid currentColor; border-top: 2px solid transparent; border-radius: 50%; animation: spin 1s linear infinite;"></div>
                    Loading...
                </div>
            `;
            
            // Add spin animation if not exists.
            if (!document.querySelector('#spin-animation')) {
                const style = document.createElement('style');
                style.id = 'spin-animation';
                style.textContent = `
                    @keyframes spin {
                        0% { transform: rotate(0deg); }
                        100% { transform: rotate(360deg); }
                    }
                `;
                document.head.appendChild(style);
            }
        } else {
            button.disabled = false;
            button.textContent = button.getAttribute('data-original-text') || originalText || 'Submit';
        }
    },

    // Debounce function for input events.
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    // Check if browser supports required features.
    checkBrowserSupport() {
        const features = {
            mediaRecorder: 'MediaRecorder' in window,
            getUserMedia: navigator.mediaDevices && navigator.mediaDevices.getUserMedia,
            clipboard: navigator.clipboard,
            webAudio: 'AudioContext' in window || 'webkitAudioContext' in window
        };

        const unsupported = Object.entries(features)
            .filter(([key, supported]) => !supported)
            .map(([key]) => key);

        if (unsupported.length > 0) {
            this.showNotification(
                `Your browser doesn't support: ${unsupported.join(', ')}. Please use a modern browser.`,
                'error'
            );
            return false;
        }

        return true;
    }
};

// Initialize app when DOM is loaded.
document.addEventListener('DOMContentLoaded', function() {
    // Check browser support.
    Utils.checkBrowserSupport();
    
    // Add click event listeners for navigation.
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const href = this.getAttribute('href');
            navigateTo(href);
        });
    });

    // Add hover effects for service cards.
    const serviceCards = document.querySelectorAll('.service-card');
    serviceCards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-10px)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
        });
    });

    // Add smooth scrolling for anchor links.
    const anchorLinks = document.querySelectorAll('a[href^="#"]');
    anchorLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // Add keyboard navigation support.
    document.addEventListener('keydown', function(e) {
        // Navigate back with Escape key.
        if (e.key === 'Escape') {
            const isHomePage = window.location.pathname === '/' || window.location.pathname === '';
            if (!isHomePage) {
                navigateTo('/');
            }
        }
    });

    // Initialize animations for feature items.
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);

    // Observe feature items for animation.
    const featureItems = document.querySelectorAll('.feature-item');
    featureItems.forEach(item => {
        item.style.opacity = '0';
        item.style.transform = 'translateY(20px)';
        item.style.transition = 'opacity 0.6s ease-out, transform 0.6s ease-out';
        observer.observe(item);
    });

    // Add logo click handler to navigate home.
    const logo = document.querySelector('.logo h1');
    if (logo) {
        logo.addEventListener('click', function() {
            navigateTo('/');
        });
        logo.style.cursor = 'pointer';
    }

    console.log('AI Voice application initialized successfully');
});

// Global error handler.
window.addEventListener('error', function(e) {
    console.error('Global error:', e.error);
    Utils.showNotification('An unexpected error occurred', 'error');
});

// Global unhandled promise rejection handler.
window.addEventListener('unhandledrejection', function(e) {
    console.error('Unhandled promise rejection:', e.reason);
    Utils.showNotification('An unexpected error occurred', 'error');
});

// Export utilities for use in other scripts.
window.Utils = Utils;