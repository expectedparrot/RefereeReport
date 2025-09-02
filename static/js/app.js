// Academic Review Simulator - Main JavaScript Application

// Global application state
const AcademicReview = {
    currentSession: null,
    statusCheckInterval: null,
    
    // Initialize the application
    init() {
        this.setupEventListeners();
        this.setupFileUpload();
        this.setupProgressTracking();
        console.log('Academic Review Simulator initialized');
    },
    
    // Setup global event listeners
    setupEventListeners() {
        // Global error handling
        window.addEventListener('error', this.handleError.bind(this));
        
        // Form validation
        document.addEventListener('submit', this.handleFormSubmission.bind(this));
        
        // Responsive navigation
        this.setupResponsiveNav();
    },
    
    // Setup file upload functionality
    setupFileUpload() {
        const fileInput = document.getElementById('file');
        if (!fileInput) return;
        
        fileInput.addEventListener('change', this.handleFileSelection.bind(this));
        
        // Drag and drop functionality
        const uploadForm = document.getElementById('uploadForm');
        if (uploadForm) {
            this.setupDragAndDrop(uploadForm);
        }
    },
    
    // Handle file selection validation
    handleFileSelection(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        // Validate file type
        if (file.type !== 'application/pdf') {
            this.showAlert('Please select a PDF file.', 'error');
            event.target.value = '';
            return;
        }
        
        // Validate file size (16MB limit)
        const maxSize = 16 * 1024 * 1024;
        if (file.size > maxSize) {
            this.showAlert('File size must be less than 16MB.', 'error');
            event.target.value = '';
            return;
        }
        
        // Show file info
        this.displayFileInfo(file);
    },
    
    // Display selected file information
    displayFileInfo(file) {
        const existingInfo = document.querySelector('.file-info');
        if (existingInfo) existingInfo.remove();
        
        const fileInput = document.getElementById('file');
        const infoDiv = document.createElement('div');
        infoDiv.className = 'file-info mt-2 p-2 bg-light rounded';
        infoDiv.innerHTML = `
            <small class="text-success">
                <i class="fas fa-check-circle me-1"></i>
                Selected: ${file.name} (${this.formatFileSize(file.size)})
            </small>
        `;
        
        fileInput.parentNode.appendChild(infoDiv);
    },
    
    // Setup drag and drop for file upload
    setupDragAndDrop(form) {
        const dropZone = form.querySelector('.upload-area') || form;
        
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, this.preventDefaults);
        });
        
        ['dragenter', 'dragover'].forEach(eventName => {
            dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'));
        });
        
        ['dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'));
        });
        
        dropZone.addEventListener('drop', this.handleDrop.bind(this));
    },
    
    // Handle file drop
    handleDrop(event) {
        const files = event.dataTransfer.files;
        const fileInput = document.getElementById('file');
        
        if (files.length > 0 && fileInput) {
            fileInput.files = files;
            this.handleFileSelection({ target: fileInput });
        }
    },
    
    // Setup progress tracking
    setupProgressTracking() {
        // Initialize any existing progress tracking
        const sessionId = this.getSessionIdFromUrl();
        if (sessionId && document.querySelector('.progress-step')) {
            this.currentSession = sessionId;
            this.checkReviewStatus();
        }
    },
    
    // Get session ID from current URL
    getSessionIdFromUrl() {
        const match = window.location.pathname.match(/\/review\/(\d+)/);
        return match ? match[1] : null;
    },
    
    // Start review process
    startReview(sessionId) {
        this.currentSession = sessionId;
        this.showLoadingState();
        
        fetch(`/start_review/${sessionId}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                this.handleError(data.error);
            } else {
                this.startStatusChecking();
            }
        })
        .catch(error => {
            this.handleError('Failed to start review process: ' + error.message);
        });
    },
    
    // Start periodic status checking
    startStatusChecking() {
        this.checkReviewStatus();
        this.statusCheckInterval = setInterval(() => {
            this.checkReviewStatus();
        }, 3000);
    },
    
    // Check review status
    checkReviewStatus() {
        if (!this.currentSession) return;
        
        fetch(`/review_status/${this.currentSession}`)
            .then(response => response.json())
            .then(data => {
                this.updateProgressDisplay(data);
                
                if (data.status === 'completed') {
                    this.handleReviewCompleted();
                } else if (data.status === 'error') {
                    this.handleReviewError(data.error_message);
                }
            })
            .catch(error => {
                console.error('Error checking status:', error);
            });
    },
    
    // Update progress display
    updateProgressDisplay(statusData) {
        const stage = statusData.processing_stage;
        const status = statusData.status;
        
        // Update live updates if present
        const updateContent = document.getElementById('updateContent');
        if (updateContent) {
            updateContent.innerHTML = this.getStatusMessage(stage, status);
        }
        
        // Update progress steps
        this.updateProgressSteps(stage);
    },
    
    // Get status message for display
    getStatusMessage(stage, status) {
        if (status === 'error') {
            return '<span class="text-danger"><i class="fas fa-exclamation-triangle me-1"></i>Processing error occurred</span>';
        }
        
        switch (stage) {
            case 'referee_reports':
                return '<i class="fas fa-comments me-1"></i>Generating referee reports...';
            case 'author_response':
                return '<i class="fas fa-reply me-1"></i>Generating author response...';
            case 'referee_rebuttals':
                return '<i class="fas fa-exchange-alt me-1"></i>Generating referee rebuttals...';
            case 'completed':
                return '<span class="text-success"><i class="fas fa-check-circle me-1"></i>Review process completed!</span>';
            default:
                return '<i class="fas fa-cog fa-spin me-1"></i>Processing...';
        }
    },
    
    // Update visual progress steps
    updateProgressSteps(stage) {
        const steps = [
            { id: 'step1', stage: 'referee_reports', icon: 'comments' },
            { id: 'step2', stage: 'author_response', icon: 'reply' },
            { id: 'step3', stage: 'referee_rebuttals', icon: 'exchange-alt' }
        ];
        
        steps.forEach((step, index) => {
            const stepElement = document.getElementById(step.id);
            if (!stepElement) return;
            
            const isActive = this.isStageActive(stage, step.stage);
            const isCompleted = this.isStageCompleted(stage, step.stage);
            
            this.updateStepVisual(stepElement, step.icon, isActive, isCompleted);
        });
    },
    
    // Check if stage is currently active
    isStageActive(currentStage, stepStage) {
        return currentStage === stepStage;
    },
    
    // Check if stage is completed
    isStageCompleted(currentStage, stepStage) {
        const stageOrder = ['referee_reports', 'author_response', 'referee_rebuttals', 'completed'];
        const currentIndex = stageOrder.indexOf(currentStage);
        const stepIndex = stageOrder.indexOf(stepStage);
        
        return currentIndex > stepIndex || currentStage === 'completed';
    },
    
    // Update step visual appearance
    updateStepVisual(stepElement, iconName, isActive, isCompleted) {
        const icon = stepElement.querySelector('i');
        const progress = stepElement.querySelector('.progress-bar');
        const status = stepElement.querySelector('small');
        
        // Update border
        stepElement.className = isCompleted ? 'card border-success' : 
                                isActive ? 'card border-primary' : 'card border-secondary';
        
        // Update icon
        if (isCompleted) {
            icon.className = 'fas fa-check-circle fa-2x text-success mb-2';
        } else if (isActive) {
            icon.className = `fas fa-${iconName} fa-2x text-primary mb-2`;
            stepElement.classList.add('processing');
        } else {
            icon.className = `fas fa-${iconName} fa-2x text-secondary mb-2`;
            stepElement.classList.remove('processing');
        }
        
        // Update progress bar
        if (progress) {
            progress.style.width = isCompleted ? '100%' : isActive ? '50%' : '0%';
        }
        
        // Update status text
        if (status) {
            status.textContent = isCompleted ? 'Completed' : isActive ? 'Processing...' : 'Waiting...';
            status.className = isCompleted ? 'text-success' : isActive ? 'text-primary' : 'text-muted';
        }
    },
    
    // Handle successful review completion
    handleReviewCompleted() {
        this.stopStatusChecking();
        this.hideLoadingState();
        
        // Update control buttons
        const controlButtons = document.getElementById('controlButtons');
        if (controlButtons) {
            controlButtons.innerHTML = `
                <a href="/results/${this.currentSession}" class="btn btn-success btn-lg">
                    <i class="fas fa-eye me-2"></i>View Results
                </a>
            `;
        }
        
        this.showAlert('Review process completed successfully!', 'success');
        
        // Auto-redirect after a delay
        setTimeout(() => {
            window.location.href = `/results/${this.currentSession}`;
        }, 2000);
    },
    
    // Handle review error
    handleReviewError(errorMessage) {
        this.stopStatusChecking();
        this.hideLoadingState();
        this.showAlert(`Review process failed: ${errorMessage}`, 'error');
    },
    
    // Stop status checking
    stopStatusChecking() {
        if (this.statusCheckInterval) {
            clearInterval(this.statusCheckInterval);
            this.statusCheckInterval = null;
        }
    },
    
    // Show loading state
    showLoadingState() {
        const liveUpdates = document.getElementById('liveUpdates');
        if (liveUpdates) {
            liveUpdates.style.display = 'block';
        }
    },
    
    // Hide loading state
    hideLoadingState() {
        // Implementation depends on specific loading indicators
    },
    
    // Handle form submissions
    handleFormSubmission(event) {
        const form = event.target;
        if (!form.matches('form')) return;
        
        // Add loading state to submit button
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
            const originalText = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Processing...';
            
            // Restore button after timeout to handle validation errors
            setTimeout(() => {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
            }, 5000);
        }
    },
    
    // Setup responsive navigation
    setupResponsiveNav() {
        // Add smooth scrolling for anchor links
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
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
    },
    
    // Show alert message
    showAlert(message, type = 'info') {
        const alertClass = {
            'error': 'danger',
            'warning': 'warning',
            'info': 'info',
            'success': 'success'
        }[type] || 'info';
        
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${alertClass} alert-dismissible fade show`;
        alertDiv.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        // Insert at top of main content
        const main = document.querySelector('main.container');
        if (main) {
            main.insertBefore(alertDiv, main.firstChild);
            
            // Auto-dismiss after 5 seconds for non-error messages
            if (type !== 'error') {
                setTimeout(() => {
                    if (alertDiv.parentNode) {
                        alertDiv.remove();
                    }
                }, 5000);
            }
        }
    },
    
    // Handle errors
    handleError(error) {
        console.error('Application error:', error);
        this.showAlert(typeof error === 'string' ? error : 'An unexpected error occurred.', 'error');
        this.stopStatusChecking();
    },
    
    // Utility functions
    preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    },
    
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
};

// Initialize application when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    AcademicReview.init();
});

// Global functions for template usage
window.startReview = function(sessionId) {
    AcademicReview.startReview(sessionId);
};

// Export for potential module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AcademicReview;
}
