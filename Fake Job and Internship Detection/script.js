/**
 * InternShield X - Enhanced JavaScript
 * Ultra-responsive, performance-focused, feature-rich
 */

// ========================================
// Configuration
// ========================================
const CONFIG = {
    // API Configuration
    apiBaseUrl: 'http://localhost:3000/api',
    apiTimeout: 10000,
    apiEndpoints: {
        login: '/auth/login',
        register: '/auth/register',
        me: '/auth/me',
        analyze: '/scan/analyze',
        analyzeFree: '/scan/analyze-free',
        history: '/scan/history',
        stats: '/scan/stats/global'
    },
    
    animationDuration: 300,
    debounceDelay: 150,
    particleCount: 20,
    scanSteps: [
        { id: 1, text: 'Scanning text...', duration: 500 },
        { id: 2, text: 'Checking domain...', duration: 600 },
        { id: 3, text: 'Detecting keywords...', duration: 700 },
        { id: 4, text: 'Generating report...', duration: 500 }
    ],
    riskKeywords: {
        urgency: ['act now', 'urgent', 'immediate', 'hurry', 'deadline', 'today only', 'last chance', 'limited time', 'asap'],
        upfront: ['pay first', 'registration fee', 'deposit required', 'advance payment', 'processing fee', 'training fee', 'pay to join'],
        tooGood: ['guaranteed', 'earn $', 'make money fast', 'work from home', 'no experience needed', 'unlimited income', 'get rich'],
        vague: ['easy work', 'simple task', 'flexible hours', 'anyone can do', 'no skills required'],
        contact: ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'protonmail.com']
    }
};

// ========================================
// State Management
// ========================================
const state = {
    theme: localStorage.getItem('theme') || 'dark',
    accent: localStorage.getItem('accent') || 'cyan',
    detectionMode: localStorage.getItem('detectionMode') || 'basic',
    sidebarOpen: false,
    scanHistory: JSON.parse(localStorage.getItem('scanHistory') || '[]'),
    isAnalyzing: false,
    // Authentication state
    auth: {
        token: localStorage.getItem('authToken') || null,
        user: JSON.parse(localStorage.getItem('authUser') || 'null'),
        isAuthenticated: !!localStorage.getItem('authToken')
    },
    // API status
    apiStatus: {
        isOnline: true,
        lastChecked: null
    },
    // Scan usage (for authenticated users)
    usage: {
        limit: 100,
        used: 0,
        remaining: 100
    }
};

// ========================================
// DOM Elements Cache
// ========================================
const elements = {};

// ========================================
// Utility Functions
// ========================================
const utils = {
    // Debounce function
    debounce: (fn, delay) => {
        let timeout;
        return (...args) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => fn.apply(null, args), delay);
        };
    },

    // Throttle function
    throttle: (fn, limit) => {
        let inThrottle;
        return (...args) => {
            if (!inThrottle) {
                fn.apply(null, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    },

    // Format number with commas
    formatNumber: (num) => {
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(0) + 'K';
        return num.toString();
    },

    // Animate counter
    animateCounter: (element, target, duration = 2000, suffix = '') => {
        const start = performance.now();
        const startValue = 0;
        
        const update = (currentTime) => {
            const elapsed = currentTime - start;
            const progress = Math.min(elapsed / duration, 1);
            const easeProgress = 1 - Math.pow(1 - progress, 3);
            const current = Math.floor(startValue + (target - startValue) * easeProgress);
            
            element.textContent = utils.formatNumber(current) + suffix;
            
            if (progress < 1) {
                requestAnimationFrame(update);
            }
        };
        
        requestAnimationFrame(update);
    },

    // Copy to clipboard
    copyToClipboard: async (text) => {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (err) {
            console.error('Failed to copy:', err);
            return false;
        }
    },

    // Generate unique ID
    generateId: () => {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    // Calculate risk score
    calculateRiskScore: (text) => {
        const textLower = text.toLowerCase();
        let score = 0;
        const detectedFactors = [];
        const detectedKeywords = {};

        Object.entries(CONFIG.riskKeywords).forEach(([factor, keywords]) => {
            const matches = keywords.filter(kw => textLower.includes(kw.toLowerCase()));
            if (matches.length > 0) {
                score += 20;
                detectedFactors.push(factor);
                detectedKeywords[factor] = matches;
            }
        });

        // Additional heuristics
        if (textLower.includes('$') && textLower.includes('pay')) score += 10;
        if (textLower.split('!').length > 3) score += 5;
        if (textLower.includes('click here') || textLower.includes('link')) score += 5;

        return {
            score: Math.min(score, 100),
            factors: detectedFactors,
            keywords: detectedKeywords
        };
    },

    // Generate AI explanation
    generateExplanation: (riskData) => {
        const explanations = [];
        
        if (riskData.factors.includes('urgency')) {
            explanations.push('urgency pressure');
        }
        if (riskData.factors.includes('upfront')) {
            explanations.push('payment request');
        }
        if (riskData.factors.includes('tooGood')) {
            explanations.push('unrealistic promises');
        }
        if (riskData.factors.includes('vague')) {
            explanations.push('vague job description');
        }
        if (riskData.factors.includes('contact')) {
            explanations.push('suspicious contact information');
        }

        if (explanations.length === 0) {
            return 'This message appears to be safe. No significant risk factors were detected.';
        }

        const riskLevel = riskData.score > 70 ? 'highly risky' : riskData.score > 40 ? 'moderately risky' : 'slightly suspicious';
        return `This offer is <strong>${riskLevel}</strong> because it contains ${explanations.join(', ')}.`;
    },

    // Map API risk level to factors
    mapRiskLevelToFactors: (riskLevel) => {
        const factorMap = {
            'high': ['urgency', 'upfront', 'tooGood'],
            'medium': ['vague'],
            'low': [],
            'safe': []
        };
        return factorMap[riskLevel] || [];
    },

    // Get risk level from score
    getRiskLevel: (score) => {
        if (score >= 70) return 'high';
        if (score >= 40) return 'medium';
        if (score >= 20) return 'low';
        return 'safe';
    }
};

// ========================================
// API Service Layer
// ========================================
const api = {
    // Make API request with error handling
    request: async (endpoint, options = {}) => {
        const url = CONFIG.apiBaseUrl + endpoint;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), CONFIG.apiTimeout);

        try {
            const headers = {
                'Content-Type': 'application/json',
                ...options.headers
            };

            // Add auth token if available
            if (state.auth.token) {
                headers['Authorization'] = `Bearer ${state.auth.token}`;
            }

            const response = await fetch(url, {
                ...options,
                headers,
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            const data = await response.json();

            if (!response.ok) {
                // Handle rate limiting
                if (response.status === 429) {
                    throw {
                        status: 429,
                        message: data.message || 'Rate limit exceeded',
                        limit: data.limit,
                        used: data.used,
                        upgradeRequired: data.upgradeRequired
                    };
                }
                // Handle other errors
                throw {
                    status: response.status,
                    message: data.message || 'Request failed',
                    success: false
                };
            }

            return data;
        } catch (error) {
            clearTimeout(timeoutId);
            
            // Handle abort (timeout)
            if (error.name === 'AbortError') {
                throw {
                    status: 0,
                    message: 'Request timed out. Please try again.',
                    success: false
                };
            }
            
            // Handle network errors
            if (error.status === 0) {
                throw {
                    status: 0,
                    message: 'Unable to connect to server. Using offline mode.',
                    success: false
                };
            }
            
            throw error;
        }
    },

    // Authentication methods
    auth: {
        // Login
        login: async (email, password) => {
            const data = await api.request(CONFIG.apiEndpoints.login, {
                method: 'POST',
                body: JSON.stringify({ email, password })
            });

            if (data.success && data.token) {
                state.auth.token = data.token;
                state.auth.user = data.user;
                state.auth.isAuthenticated = true;
                localStorage.setItem('authToken', data.token);
                localStorage.setItem('authUser', JSON.stringify(data.user));
                
                // Update usage if provided
                if (data.user.scansUsed !== undefined) {
                    state.usage.used = data.user.scansUsed;
                }
            }

            return data;
        },

        // Register
        register: async (name, email, password) => {
            const data = await api.request(CONFIG.apiEndpoints.register, {
                method: 'POST',
                body: JSON.stringify({ name, email, password })
            });

            if (data.success && data.token) {
                state.auth.token = data.token;
                state.auth.user = data.user;
                state.auth.isAuthenticated = true;
                localStorage.setItem('authToken', data.token);
                localStorage.setItem('authUser', JSON.stringify(data.user));
            }

            return data;
        },

        // Logout
        logout: () => {
            state.auth.token = null;
            state.auth.user = null;
            state.auth.isAuthenticated = false;
            state.usage = { limit: 100, used: 0, remaining: 100 };
            localStorage.removeItem('authToken');
            localStorage.removeItem('authUser');
        },

        // Get current user
        me: async () => {
            const data = await api.request(CONFIG.apiEndpoints.me);
            if (data.success) {
                state.auth.user = data.user;
                localStorage.setItem('authUser', JSON.stringify(data.user));
            }
            return data;
        },

        // Check if authenticated
        isAuthenticated: () => {
            return state.auth.isAuthenticated && !!state.auth.token;
        },

        // Get token
        getToken: () => {
            return state.auth.token;
        }
    },

    // Scan methods
    scan: {
        // Analyze text (authenticated)
        analyze: async (text) => {
            const data = await api.request(CONFIG.apiEndpoints.analyze, {
                method: 'POST',
                body: JSON.stringify({ text })
            });

            if (data.success && data.usage) {
                state.usage.limit = data.usage.limit;
                state.usage.used = data.usage.used;
                state.usage.remaining = data.usage.remaining;
            }

            return data;
        },

        // Analyze text (free/unauthenticated)
        analyzeFree: async (text) => {
            const data = await api.request(CONFIG.apiEndpoints.analyzeFree, {
                method: 'POST',
                body: JSON.stringify({ text })
            });
            return data;
        },

        // Get scan history
        getHistory: async (limit = 50) => {
            const data = await api.request(`${CONFIG.apiEndpoints.history}?limit=${limit}`);
            return data;
        }
    },

    // Check API health
    checkHealth: async () => {
        try {
            const data = await api.request('/health');
            state.apiStatus.isOnline = data.status === 'healthy';
            state.apiStatus.lastChecked = new Date();
            return data;
        } catch (error) {
            state.apiStatus.isOnline = false;
            state.apiStatus.lastChecked = new Date();
            return null;
        }
    }
};

// ========================================
// Initialization
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    cacheElements();
    initLoading();
    initTheme();
    initSidebar();
    initNavigation();
    initParticles();
    initMeshBackground();
    initScanModal();
    initAuthModal();
    initScrollAnimations();
    initCounters();
    initCharts();
    initTicker();
    initTooltips();
    initKeyboardShortcuts();
    initSmartAlert();
    
    // Check API health on startup
    checkAPIStatus();
});

// Check API status and update state
async function checkAPIStatus() {
    // Try to check API health, but don't show notification if offline
    // The website will work with client-side analysis
    try {
        const health = await api.checkHealth();
        if (health) {
            console.log('API is online:', health.status);
            state.apiStatus.isOnline = true;
        } else {
            console.log('API is offline - using client-side mode');
            state.apiStatus.isOnline = false;
        }
    } catch (error) {
        console.log('API is offline - using client-side mode');
        state.apiStatus.isOnline = false;
    }
    state.apiStatus.lastChecked = new Date();
}

// ========================================
// Element Caching
// ========================================
function cacheElements() {
    const selectors = {
        loadingScreen: '#loadingScreen',
        sidebar: '#sidebar',
        sidebarOverlay: '#sidebarOverlay',
        sidebarClose: '#sidebarClose',
        menuToggle: '#menuToggle',
        topNav: '#topNav',
        themeToggle: '#themeToggle',
        scanModal: '#scanModal',
        modalClose: '#modalClose',
        heroScanBtn: '#heroScanBtn',
        navScanBtn: '#navScanBtn',
        ctaScanBtn: '#ctaScanBtn',
        ctaSupportBtn: '#ctaSupportBtn',
        floatingReportBtn: '#floatingReportBtn',
        scanInput: '#scanInput',
        analyzeBtn: '#analyzeBtn',
        analysisProgress: '#analysisProgress',
        analysisResults: '#analysisResults',
        progressFill: '.progress-fill',
        smartAlert: '#smartAlert',
        alertClose: '#alertClose',
        particles: '#particles',
        meshBackground: '#meshBackground',
        tooltip: '#tooltip',
        // Auth elements
        authBtn: '#authBtn',
        authModal: '#authModal',
        authModalClose: '#authModalClose',
        loginForm: '#loginForm',
        registerForm: '#registerForm',
        loginFormElement: '#loginFormElement',
        registerFormElement: '#registerFormElement',
        showRegister: '#showRegister',
        showLogin: '#showLogin',
        userMenu: '#userMenu',
        userMenuBtn: '#userMenuBtn',
        userDropdown: '#userDropdown',
        logoutBtn: '#logoutBtn',
        userAvatar: '#userAvatar',
        userName: '#userName',
        userEmail: '#userEmail',
        scanUsage: '#scanUsage'
    };

    Object.entries(selectors).forEach(([key, selector]) => {
        elements[key] = document.querySelector(selector);
    });
}

// ========================================
// Loading Screen
// ========================================
function initLoading() {
    const loadingScreen = elements.loadingScreen;
    if (!loadingScreen) return;

    // Simulate loading progress
    const progressBar = loadingScreen.querySelector('.loading-progress');
    let progress = 0;
    
    const interval = setInterval(() => {
        progress += Math.random() * 15;
        if (progress >= 100) {
            progress = 100;
            clearInterval(interval);
            
            setTimeout(() => {
                loadingScreen.classList.add('hidden');
                initHeroAnimations();
            }, 300);
        }
        if (progressBar) {
            progressBar.style.width = progress + '%';
        }
    }, 100);
}

// ========================================
// Theme Management
// ========================================
function initTheme() {
    // Check for saved preference, then system preference
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
        state.theme = savedTheme;
    } else {
        // Check system preference
        state.theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    
    // Apply saved accent or default
    state.accent = localStorage.getItem('accent') || 'cyan';
    
    // Apply theme and accent to document
    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.setAttribute('data-accent', state.accent);

    // Theme toggle
    elements.themeToggle?.addEventListener('click', () => {
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', state.theme);
        localStorage.setItem('theme', state.theme);
    });

    // Listen for system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        if (!localStorage.getItem('theme')) {
            state.theme = e.matches ? 'dark' : 'light';
            document.documentElement.setAttribute('data-theme', state.theme);
        }
    });

    // Accent color buttons
    document.querySelectorAll('.color-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const color = btn.dataset.color;
            state.accent = color;
            document.documentElement.setAttribute('data-accent', color);
            localStorage.setItem('accent', color);
            
            document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });

    // Detection mode toggle
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const mode = btn.dataset.mode;
            state.detectionMode = mode;
            localStorage.setItem('detectionMode', mode);
            
            document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });
}

// ========================================
// Sidebar
// ========================================
function initSidebar() {
    const sidebar = elements.sidebar;
    const overlay = elements.sidebarOverlay;
    const menuToggle = elements.menuToggle;
    const closeBtn = elements.sidebarClose;

    function openSidebar() {
        sidebar?.classList.add('active');
        state.sidebarOpen = true;
        document.body.style.overflow = 'hidden';
    }

    function closeSidebar() {
        sidebar?.classList.remove('active');
        state.sidebarOpen = false;
        document.body.style.overflow = '';
    }

    menuToggle?.addEventListener('click', () => {
        if (state.sidebarOpen) {
            closeSidebar();
        } else {
            openSidebar();
        }
    });

    overlay?.addEventListener('click', closeSidebar);
    closeBtn?.addEventListener('click', closeSidebar);

    // Close on link click (mobile)
    document.querySelectorAll('.sidebar-link').forEach(link => {
        link.addEventListener('click', () => {
            if (window.innerWidth < 1024) {
                closeSidebar();
            }
        });
    });

    // Active link indicator
    document.querySelectorAll('.sidebar-link').forEach(link => {
        link.addEventListener('click', (e) => {
            document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        });
    });
}

// ========================================
// Navigation
// ========================================
function initNavigation() {
    // Navbar scroll effect
    let lastScroll = 0;
    
    window.addEventListener('scroll', utils.throttle(() => {
        const currentScroll = window.pageYOffset;
        const topNav = elements.topNav;
        
        if (currentScroll > 50) {
            topNav?.classList.add('scrolled');
        } else {
            topNav?.classList.remove('scrolled');
        }
        
        lastScroll = currentScroll;
    }, 100), { passive: true });

    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                const offset = 80;
                const targetPosition = target.getBoundingClientRect().top + window.pageYOffset - offset;
                window.scrollTo({ top: targetPosition, behavior: 'smooth' });
            }
        });
    });

    // Section observer for active link
    const sections = document.querySelectorAll('section[id]');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const id = entry.target.getAttribute('id');
                document.querySelectorAll('.sidebar-link').forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === `#${id}`) {
                        link.classList.add('active');
                    }
                });
            }
        });
    }, { threshold: 0.3 });

    sections.forEach(section => observer.observe(section));
}

// ========================================
// Floating Particles
// ========================================
function initParticles() {
    const container = elements.particles;
    if (!container || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const fragment = document.createDocumentFragment();
    
    for (let i = 0; i < CONFIG.particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.cssText = `
            left: ${Math.random() * 100}%;
            top: ${Math.random() * 100}%;
            animation-delay: ${Math.random() * 15}s;
            animation-duration: ${15 + Math.random() * 10}s;
            opacity: ${0.2 + Math.random() * 0.3};
        `;
        fragment.appendChild(particle);
    }
    
    container.appendChild(fragment);
}

// ========================================
// Mesh Background
// ========================================
function initMeshBackground() {
    const container = elements.meshBackground;
    if (!container) return;

    // Add subtle mouse parallax
    let mouseX = 0;
    let mouseY = 0;
    let currentX = 0;
    let currentY = 0;

    document.addEventListener('mousemove', utils.throttle((e) => {
        mouseX = (e.clientX / window.innerWidth - 0.5) * 20;
        mouseY = (e.clientY / window.innerHeight - 0.5) * 20;
    }, 50));

    function animate() {
        currentX += (mouseX - currentX) * 0.05;
        currentY += (mouseY - currentY) * 0.05;
        
        container.style.transform = `translate(${currentX}px, ${currentY}px)`;
        requestAnimationFrame(animate);
    }

    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        animate();
    }
}

// ========================================
// Scan Modal
// ========================================
function initScanModal() {
    const modal = elements.scanModal;
    if (!modal) return;

    const openModal = () => {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
        elements.scanInput?.focus();
    };

    const closeModal = () => {
        modal.classList.remove('active');
        document.body.style.overflow = '';
        resetAnalysis();
    };

    // Open modal buttons
    elements.heroScanBtn?.addEventListener('click', openModal);
    elements.navScanBtn?.addEventListener('click', openModal);
    elements.ctaScanBtn?.addEventListener('click', openModal);
    elements.floatingReportBtn?.addEventListener('click', openModal);
    
    // Support button - could open a support modal or redirect
    elements.ctaSupportBtn?.addEventListener('click', () => {
        // For now, show a notification - can be extended to open support modal
        showNotification('Support chat opening...');
    });
    elements.modalClose?.addEventListener('click', closeModal);

    // Close on overlay click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            closeModal();
        }
    });

    // Detection card button handlers
    document.querySelectorAll('.detection-card .card-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const card = e.target.closest('.detection-card');
            const cardType = card?.dataset.type;
            
            // Open modal first
            openModal();
            
            // Then switch to appropriate tab
            if (cardType) {
                let targetTab = 'text';
                if (cardType === 'job') targetTab = 'text';
                else if (cardType === 'message') targetTab = 'text';
                else if (cardType === 'screenshot') targetTab = 'image';
                
                // Switch tab
                document.querySelectorAll('.scan-tab').forEach(t => {
                    t.classList.remove('active');
                    if (t.dataset.tab === targetTab) {
                        t.classList.add('active');
                    }
                });
                
                document.querySelectorAll('.scan-panel').forEach(panel => {
                    panel.classList.remove('active');
                    if (panel.id === `${targetTab}Panel`) {
                        panel.classList.add('active');
                    }
                });
                
                // Focus appropriate input
                if (targetTab === 'text') {
                    elements.scanInput?.focus();
                } else if (targetTab === 'image') {
                    document.getElementById('uploadZone')?.click();
                }
            }
        });
    });

    // Make detection cards keyboard accessible - click on Enter/Space
    document.querySelectorAll('.detection-card').forEach(card => {
        card.setAttribute('tabindex', '0');
        card.setAttribute('role', 'button');
        
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                const btn = card.querySelector('.card-btn');
                btn?.click();
            }
        });
    });

    // Tab switching
    document.querySelectorAll('.scan-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            const targetTab = tab.dataset.tab;
            
            document.querySelectorAll('.scan-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            document.querySelectorAll('.scan-panel').forEach(panel => {
                panel.classList.remove('active');
                if (panel.id === `${targetTab}Panel`) {
                    panel.classList.add('active');
                }
            });
        });
    });

    // Input actions
    document.getElementById('clearInput')?.addEventListener('click', () => {
        if (elements.scanInput) {
            elements.scanInput.value = '';
            elements.scanInput.focus();
        }
    });

    document.getElementById('pasteInput')?.addEventListener('click', async () => {
        try {
            const text = await navigator.clipboard.readText();
            if (elements.scanInput) {
                elements.scanInput.value = text;
            }
        } catch (err) {
            console.error('Failed to read clipboard:', err);
        }
    });

    // File upload
    const uploadZone = document.getElementById('uploadZone');
    const fileInput = document.getElementById('fileInput');
    const uploadPreview = document.getElementById('uploadPreview');
    const previewImage = document.getElementById('previewImage');
    const removePreview = document.getElementById('removePreview');

    uploadZone?.addEventListener('click', () => fileInput?.click());
    
    uploadZone?.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadZone.classList.add('dragover');
    });
    
    uploadZone?.addEventListener('dragleave', () => {
        uploadZone.classList.remove('dragover');
    });
    
    uploadZone?.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadZone.classList.remove('dragover');
        const files = e.dataTransfer.files;
        if (files.length) handleFileUpload(files[0]);
    });

    fileInput?.addEventListener('change', (e) => {
        if (e.target.files.length) handleFileUpload(e.target.files[0]);
    });

    function handleFileUpload(file) {
        if (!file.type.startsWith('image/')) return;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            if (previewImage) previewImage.src = e.target.result;
            uploadZone.style.display = 'none';
            uploadPreview?.classList.add('active');
        };
        reader.readAsDataURL(file);
    }

    removePreview?.addEventListener('click', () => {
        if (fileInput) fileInput.value = '';
        uploadPreview?.classList.remove('active');
        uploadZone.style.display = 'flex';
    });

    // Analyze button
    elements.analyzeBtn?.addEventListener('click', startAnalysis);

    // Analyze Image button
    document.getElementById('analyzeImageBtn')?.addEventListener('click', startImageAnalysis);

    // Analyze URL button
    document.getElementById('analyzeUrlBtn')?.addEventListener('click', startUrlAnalysis);

    // Compare Offers button
    document.getElementById('compareOffersBtn')?.addEventListener('click', startCompareAnalysis);

    // View Full Report button
    document.getElementById('viewFullReportBtn')?.addEventListener('click', viewFullReport);

    // Export PDF button
    document.getElementById('exportPdfBtn')?.addEventListener('click', exportPdf);

    // Copy result
    document.getElementById('copyResult')?.addEventListener('click', async () => {
        const text = `Risk Score: 87/100\nScam Probability: 92%\nRecommendation: Do not proceed.`;
        const success = await utils.copyToClipboard(text);
        if (success) {
            showNotification('Result copied to clipboard!');
        }
    });
}

// ========================================
// Analysis Process
// ========================================
async function startAnalysis() {
    if (state.isAnalyzing) return;
    
    const input = elements.scanInput;
    if (!input || !input.value.trim()) {
        input?.focus();
        return;
    }

    state.isAnalyzing = true;
    const analyzeBtn = elements.analyzeBtn;
    const originalText = analyzeBtn?.innerHTML;

    // Show progress
    elements.analysisProgress?.classList.add('active');
    if (analyzeBtn) {
        analyzeBtn.disabled = true;
        analyzeBtn.innerHTML = `
            <svg class="spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10" stroke-dasharray="60" stroke-dashoffset="20"/>
            </svg>
            <span>Analyzing...</span>
        `;
    }

    // Run analysis steps - using client-side analysis directly
    const steps = document.querySelectorAll('.step');
    const progressFill = elements.progressFill;
    let riskData = null;

    // Run the animation steps
    for (let i = 0; i < CONFIG.scanSteps.length; i++) {
        const step = CONFIG.scanSteps[i];
        
        steps.forEach((s, idx) => {
            s.classList.remove('active', 'completed');
            if (idx < i) s.classList.add('completed');
            if (idx === i) s.classList.add('active');
        });

        if (progressFill) {
            progressFill.style.width = `${((i + 1) / CONFIG.scanSteps.length) * 100}%`;
        }

        await new Promise(resolve => setTimeout(resolve, step.duration));
    }

    // Use client-side analysis directly (no API calls)
    riskData = utils.calculateRiskScore(input.value);
    riskData.isFromAPI = false;
    console.log('Using client-side analysis');

    // Display results
    displayResults(riskData);

    // Reset button
    if (analyzeBtn) {
        analyzeBtn.disabled = false;
        analyzeBtn.innerHTML = originalText;
    }
    
    state.isAnalyzing = false;
}

// ========================================
// Image Analysis Process
// ========================================
async function startImageAnalysis() {
    if (state.isAnalyzing) return;
    
    const previewImage = document.getElementById('previewImage');
    if (!previewImage || !previewImage.src || previewImage.src === window.location.href) {
        showNotification('Please upload an image first');
        return;
    }

    state.isAnalyzing = true;
    const analyzeImageBtn = document.getElementById('analyzeImageBtn');
    const originalText = analyzeImageBtn?.innerHTML;

    // Show progress
    elements.analysisProgress?.classList.add('active');
    if (analyzeImageBtn) {
        analyzeImageBtn.disabled = true;
        analyzeImageBtn.innerHTML = `
            <svg class="spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10" stroke-dasharray="60" stroke-dashoffset="20"/>
            </svg>
            <span>Analyzing...</span>
        `;
    }

    // Run analysis steps - using client-side analysis directly
    const steps = document.querySelectorAll('.step');
    const progressFill = elements.progressFill;
    let riskData = null;

    // Run the animation steps
    for (let i = 0; i < CONFIG.scanSteps.length; i++) {
        const step = CONFIG.scanSteps[i];
        
        steps.forEach((s, idx) => {
            s.classList.remove('active', 'completed');
            if (idx < i) s.classList.add('completed');
            if (idx === i) s.classList.add('active');
        });

        if (progressFill) {
            progressFill.style.width = `${((i + 1) / CONFIG.scanSteps.length) * 100}%`;
        }

        await new Promise(resolve => setTimeout(resolve, step.duration));
    }

    // For client-side, we'll use a placeholder analysis for images
    // In a real implementation, you would use an OCR library to extract text
    // and then run the same analysis as text
    riskData = {
        score: 45,
        factors: ['vague'],
        keywords: { vague: ['Image uploaded - text extraction would be performed'] },
        isFromAPI: false,
        analysis: 'Image analysis requires OCR processing. The image has been uploaded successfully. For a complete analysis, please also paste any text from the image in the Text tab.'
    };
    console.log('Using client-side image analysis');

    // Display results
    displayResults(riskData);

    // Reset button
    if (analyzeImageBtn) {
        analyzeImageBtn.disabled = false;
        analyzeImageBtn.innerHTML = originalText;
    }
    
    state.isAnalyzing = false;
}

// ========================================
// URL Analysis Process
// ========================================
async function startUrlAnalysis() {
    if (state.isAnalyzing) return;
    
    const urlInput = document.getElementById('urlInput');
    if (!urlInput || !urlInput.value.trim()) {
        showNotification('Please enter a URL to analyze');
        return;
    }

    // Basic URL validation
    try {
        new URL(urlInput.value);
    } catch (e) {
        showNotification('Please enter a valid URL');
        return;
    }

    state.isAnalyzing = true;
    const analyzeUrlBtn = document.getElementById('analyzeUrlBtn');
    const originalText = analyzeUrlBtn?.innerHTML;

    // Show progress
    elements.analysisProgress?.classList.add('active');
    if (analyzeUrlBtn) {
        analyzeUrlBtn.disabled = true;
        analyzeUrlBtn.innerHTML = `
            <svg class="spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10" stroke-dasharray="60" stroke-dashoffset="20"/>
            </svg>
            <span>Analyzing...</span>
        `;
    }

    // Run analysis steps
    const steps = document.querySelectorAll('.step');
    const progressFill = elements.progressFill;
    let riskData = null;

    // Run the animation steps
    for (let i = 0; i < CONFIG.scanSteps.length; i++) {
        const step = CONFIG.scanSteps[i];
        
        steps.forEach((s, idx) => {
            s.classList.remove('active', 'completed');
            if (idx < i) s.classList.add('completed');
            if (idx === i) s.classList.add('active');
        });

        if (progressFill) {
            progressFill.style.width = `${((i + 1) / CONFIG.scanSteps.length) * 100}%`;
        }

        await new Promise(resolve => setTimeout(resolve, step.duration));
    }

    // Analyze URL for common scam patterns
    const url = urlInput.value.toLowerCase();
    let score = 0;
    const factors = [];
    const keywords = {};

    // Check for suspicious URL patterns
    if (url.includes('bit.ly') || url.includes('tinyurl') || url.includes('t.co')) {
        score += 20;
        factors.push('contact');
        keywords['contact'] = ['Shortened URL'];
    }
    if (url.includes('free') || url.includes('job') || url.includes('work')) {
        score += 15;
        if (!factors.includes('tooGood')) {
            factors.push('tooGood');
            keywords['tooGood'] = ['Job-related keywords in URL'];
        }
    }
    if (url.includes('register') || url.includes('login') || url.includes('signin')) {
        score += 10;
        if (!factors.includes('upfront')) {
            factors.push('upfront');
            keywords['upfront'] = ['Login/Register page'];
        }
    }
    if (url.includes('earn') || url.includes('money') || url.includes('income')) {
        score += 15;
        if (!factors.includes('tooGood')) {
            factors.push('tooGood');
            keywords['tooGood'] = ['Money-related keywords'];
        }
    }

    riskData = {
        score: Math.min(score, 100),
        factors: factors,
        keywords: keywords,
        isFromAPI: false,
        analysis: `URL analysis complete. The URL "${urlInput.value}" has been analyzed for suspicious patterns. Score: ${Math.min(score, 100)}/100. Note: Full URL analysis requires backend API with live URL checking capabilities.`
    };
    console.log('Using client-side URL analysis');

    // Display results
    displayResults(riskData);

    // Reset button
    if (analyzeUrlBtn) {
        analyzeUrlBtn.disabled = false;
        analyzeUrlBtn.innerHTML = originalText;
    }
    
    state.isAnalyzing = false;
}

// ========================================
// Compare Analysis Process
// ========================================
async function startCompareAnalysis() {
    if (state.isAnalyzing) return;
    
    const compareInput1 = document.getElementById('compareInput1');
    const compareInput2 = document.getElementById('compareInput2');
    
    if (!compareInput1 || !compareInput1.value.trim()) {
        showNotification('Please enter the first offer to compare');
        return;
    }
    if (!compareInput2 || !compareInput2.value.trim()) {
        showNotification('Please enter the second offer to compare');
        return;
    }

    state.isAnalyzing = true;
    const compareOffersBtn = document.getElementById('compareOffersBtn');
    const originalText = compareOffersBtn?.innerHTML;

    // Show progress
    elements.analysisProgress?.classList.add('active');
    if (compareOffersBtn) {
        compareOffersBtn.disabled = true;
        compareOffersBtn.innerHTML = `
            <svg class="spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10" stroke-dasharray="60" stroke-dashoffset="20"/>
            </svg>
            <span>Comparing...</span>
        `;
    }

    // Run analysis steps
    const steps = document.querySelectorAll('.step');
    const progressFill = elements.progressFill;

    // Run the animation steps
    for (let i = 0; i < CONFIG.scanSteps.length; i++) {
        const step = CONFIG.scanSteps[i];
        
        steps.forEach((s, idx) => {
            s.classList.remove('active', 'completed');
            if (idx < i) s.classList.add('completed');
            if (idx === i) s.classList.add('active');
        });

        if (progressFill) {
            progressFill.style.width = `${((i + 1) / CONFIG.scanSteps.length) * 100}%`;
        }

        await new Promise(resolve => setTimeout(resolve, step.duration));
    }

    // Analyze both offers
    const riskData1 = utils.calculateRiskScore(compareInput1.value);
    const riskData2 = utils.calculateRiskScore(compareInput2.value);

    // Use the higher risk score for the comparison result
    const higherScore = Math.max(riskData1.score, riskData2.score);
    const saferOffer = riskData1.score < riskData2.score ? 'Offer 1' : 'Offer 2';

    const riskData = {
        score: higherScore,
        factors: riskData1.score >= riskData2.score ? riskData1.factors : riskData2.factors,
        keywords: riskData1.score >= riskData2.score ? riskData1.keywords : riskData2.keywords,
        isFromAPI: false,
        analysis: `<strong>Comparison Analysis:</strong><br><br>Offer 1 Risk Score: ${riskData1.score}/100<br>Offer 2 Risk Score: ${riskData2.score}/100<br><br><strong>Recommendation:</strong> ${saferOffer} appears to be safer with a lower risk score. However, always exercise caution with both offers.`
    };
    console.log('Using client-side compare analysis');

    // Display results
    displayResults(riskData);

    // Reset button
    if (compareOffersBtn) {
        compareOffersBtn.disabled = false;
        compareOffersBtn.innerHTML = originalText;
    }
    
    state.isAnalyzing = false;
}

function displayResults(riskData) {
    elements.analysisProgress?.classList.remove('active');
    elements.analysisResults?.classList.add('active');

    // Determine the explanation text - use API analysis or generate from factors
    const explanationText = document.querySelector('.explanation-text');
    if (explanationText) {
        if (riskData.analysis) {
            // Use API's analysis text
            explanationText.innerHTML = riskData.analysis;
        } else {
            // Generate from client-side factors
            explanationText.innerHTML = utils.generateExplanation(riskData);
        }
    }

    // Animate score circle
    const scoreProgress = document.querySelector('.score-progress');
    if (scoreProgress) {
        const offset = 283 - (riskData.score / 100) * 283;
        setTimeout(() => {
            scoreProgress.style.strokeDashoffset = offset;
        }, 100);
    }

    // Update score value
    const scoreValue = document.querySelector('.result-score-section .score-value');
    if (scoreValue) {
        utils.animateCounter(scoreValue, riskData.score, 1500, '');
    }

    // Update result badge based on risk level/score
    const resultBadge = document.querySelector('.result-badge');
    if (resultBadge) {
        const riskLevel = riskData.riskLevel || utils.getRiskLevel(riskData.score);
        resultBadge.className = 'result-badge';
        
        if (riskLevel === 'high' || riskData.score >= 70) {
            resultBadge.classList.add('high-risk');
            resultBadge.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                    <line x1="12" y1="9" x2="12" y2="13"/>
                    <line x1="12" y1="17" x2="12.01" y2="17"/>
                </svg>
                <span>High Risk Detected</span>
            `;
        } else if (riskLevel === 'medium' || riskData.score >= 40) {
            resultBadge.classList.add('medium-risk');
            resultBadge.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="12" y1="8" x2="12" y2="12"/>
                    <line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                <span>Medium Risk - Caution Advised</span>
            `;
        } else {
            resultBadge.classList.add('low-risk');
            resultBadge.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                    <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                <span>Low Risk Detected</span>
            `;
        }
    }

    // Show smart alert for high risk
    if (riskData.score > 70) {
        showSmartAlert();
    }

    // Update recommendation if from API
    const recommendationEl = document.querySelector('.rec-text');
    if (recommendationEl && riskData.recommendation) {
        recommendationEl.innerHTML = riskData.recommendation;
    }

    // Show usage info if authenticated and from API
    if (riskData.isFromAPI && riskData.usage) {
        // Could add a usage display element here
        console.log(`Scans used: ${riskData.usage.used}/${riskData.usage.limit}, Remaining: ${riskData.usage.remaining}`);
    }

    // Save to history
    saveScanToHistory(riskData);
}

function resetAnalysis() {
    elements.analysisProgress?.classList.remove('active');
    elements.analysisResults?.classList.remove('active');
    
    const progressFill = elements.progressFill;
    if (progressFill) progressFill.style.width = '0';
    
    document.querySelectorAll('.step').forEach(s => {
        s.classList.remove('active', 'completed');
    });
}

function saveScanToHistory(riskData) {
    const scan = {
        id: riskData.id || utils.generateId(),
        timestamp: riskData.timestamp ? new Date(riskData.timestamp).getTime() : Date.now(),
        score: riskData.score,
        factors: riskData.factors,
        riskLevel: riskData.riskLevel || utils.getRiskLevel(riskData.score),
        isFromAPI: riskData.isFromAPI || false
    };
    
    state.scanHistory.unshift(scan);
    if (state.scanHistory.length > 50) state.scanHistory.pop();
    
    localStorage.setItem('scanHistory', JSON.stringify(state.scanHistory));
}

// ========================================
// Smart Alert
// ========================================
function showSmartAlert() {
    elements.smartAlert?.classList.add('active');
}

function initSmartAlert() {
    elements.alertClose?.addEventListener('click', () => {
        elements.smartAlert?.classList.remove('active');
    });
}

// ========================================
// Auth Modal
// ========================================
function initAuthModal() {
    // Open auth modal on auth button click
    elements.authBtn?.addEventListener('click', () => {
        elements.authModal?.classList.add('active');
        document.body.style.overflow = 'hidden';
    });

    // Close auth modal
    elements.authModalClose?.addEventListener('click', closeAuthModal);
    
    elements.authModal?.addEventListener('click', (e) => {
        if (e.target === elements.authModal) closeAuthModal();
    });

    // Switch between login and register
    elements.showRegister?.addEventListener('click', () => {
        elements.loginForm.style.display = 'none';
        elements.registerForm.style.display = 'block';
    });

    elements.showLogin?.addEventListener('click', () => {
        elements.registerForm.style.display = 'none';
        elements.loginForm.style.display = 'block';
    });

    // Handle login form submission
    elements.loginFormElement?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        
        try {
            const result = await api.auth.login(email, password);
            if (result.success) {
                showNotification('Login successful!');
                closeAuthModal();
                updateAuthUI();
            } else {
                showNotification(result.message || 'Login failed');
            }
        } catch (error) {
            showNotification(error.message || 'Login failed. Please try again.');
        }
    });

    // Handle register form submission
    elements.registerFormElement?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('registerName').value;
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;
        
        try {
            const result = await api.auth.register(name, email, password);
            if (result.success) {
                showNotification('Account created successfully!');
                closeAuthModal();
                updateAuthUI();
            } else {
                showNotification(result.message || 'Registration failed');
            }
        } catch (error) {
            showNotification(error.message || 'Registration failed. Please try again.');
        }
    });

    // Handle logout
    elements.logoutBtn?.addEventListener('click', () => {
        api.auth.logout();
        showNotification('Logged out successfully');
        updateAuthUI();
    });

    // Toggle user dropdown
    elements.userMenuBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        elements.userMenu?.classList.toggle('active');
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', () => {
        elements.userMenu?.classList.remove('active');
    });

    // Initialize UI based on auth state
    updateAuthUI();
}

function closeAuthModal() {
    elements.authModal?.classList.remove('active');
    document.body.style.overflow = '';
    // Reset forms
    elements.loginFormElement?.reset();
    elements.registerFormElement?.reset();
    elements.loginForm.style.display = 'block';
    elements.registerForm.style.display = 'none';
}

function updateAuthUI() {
    if (api.auth.isAuthenticated()) {
        // Show user menu, hide login button
        elements.authBtn.style.display = 'none';
        elements.userMenu.style.display = 'block';
        
        // Update user info
        const user = state.auth.user;
        if (user) {
            if (elements.userName) elements.userName.textContent = user.name || 'User';
            if (elements.userEmail) elements.userEmail.textContent = user.email || '';
            if (elements.userAvatar) {
                elements.userAvatar.textContent = (user.name || 'U').charAt(0).toUpperCase();
            }
        }
        
        // Update scan usage
        if (elements.scanUsage) {
            elements.scanUsage.textContent = `Scans: ${state.usage.used}/${state.usage.limit}`;
        }
    } else {
        // Show login button, hide user menu
        elements.authBtn.style.display = 'flex';
        elements.userMenu.style.display = 'none';
    }
}

// ========================================
// Scroll Animations
// ========================================
function initScrollAnimations() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
    
    gsap.registerPlugin(ScrollTrigger);

    // Section headers
    gsap.utils.toArray('.section-header').forEach(header => {
        gsap.from(header, {
            scrollTrigger: {
                trigger: header,
                start: 'top 85%',
                toggleActions: 'play none none none'
            },
            y: 30,
            opacity: 0,
            duration: 0.8,
            ease: 'power3.out'
        });
    });

    // Detection cards
    gsap.utils.toArray('.detection-card').forEach((card, i) => {
        gsap.from(card, {
            scrollTrigger: {
                trigger: card,
                start: 'top 85%',
                toggleActions: 'play none none none'
            },
            y: 50,
            opacity: 0,
            duration: 0.7,
            delay: i * 0.1,
            ease: 'power3.out',
            onComplete: () => card.classList.add('in-view')
        });
    });

    // Feature tiles
    gsap.utils.toArray('.feature-tile').forEach((tile, i) => {
        gsap.from(tile, {
            scrollTrigger: {
                trigger: tile,
                start: 'top 90%',
                toggleActions: 'play none none none'
            },
            y: 40,
            opacity: 0,
            duration: 0.6,
            delay: i * 0.08,
            ease: 'power3.out'
        });
    });

    // Stat cards
    gsap.utils.toArray('.stat-card').forEach((card, i) => {
        gsap.from(card, {
            scrollTrigger: {
                trigger: card,
                start: 'top 90%',
                toggleActions: 'play none none none'
            },
            y: 30,
            opacity: 0,
            duration: 0.6,
            delay: i * 0.1,
            ease: 'power3.out'
        });
    });

    // Bar chart animation
    const barObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.querySelectorAll('.bar-fill').forEach((bar, i) => {
                    setTimeout(() => {
                        bar.classList.add('animate');
                    }, i * 100);
                });
                barObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.3 });

    document.querySelectorAll('.bar-chart').forEach(chart => {
        barObserver.observe(chart);
    });

    // Parallax for hero background
    gsap.to('.hero-bg-image', {
        scrollTrigger: {
            trigger: '.hero-section',
            start: 'top top',
            end: 'bottom top',
            scrub: true
        },
        y: '20%',
        ease: 'none'
    });
}

// ========================================
// Hero Animations
// ========================================
function initHeroAnimations() {
    if (typeof gsap === 'undefined') return;

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    tl.from('.hero-badge', { y: 20, opacity: 0, duration: 0.6 })
      .from('.hero-headline .word', { y: 30, opacity: 0, duration: 0.5, stagger: 0.05 }, '-=0.3')
      .from('.hero-subheadline', { y: 20, opacity: 0, duration: 0.5 }, '-=0.2')
      .from('.hero-ctas button', { y: 20, opacity: 0, duration: 0.4, stagger: 0.1 }, '-=0.2')
      .from('.hero-stats', { y: 20, opacity: 0, duration: 0.5 }, '-=0.2')
      .from('.hero-scan-ui', { x: 30, opacity: 0, duration: 0.7 }, '-=0.6');
}

// ========================================
// Counter Animations
// ========================================
function initCounters() {
    const counters = document.querySelectorAll('.stat-number[data-target]');
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const counter = entry.target;
                const target = parseInt(counter.dataset.target);
                const suffix = counter.nextElementSibling?.textContent || '';
                
                utils.animateCounter(counter, target, 2000, suffix === '%' || suffix === 's' ? suffix : '');
                observer.unobserve(counter);
            }
        });
    }, { threshold: 0.5 });

    counters.forEach(counter => observer.observe(counter));
}

// ========================================
// Charts
// ========================================
function initCharts() {
    // Radar Chart
    const radarCtx = document.getElementById('radarChart');
    if (radarCtx && typeof Chart !== 'undefined') {
        const radarChart = new Chart(radarCtx, {
            type: 'radar',
            data: {
                labels: ['Urgency', 'Too Good', 'Vague Role', 'Upfront Fee', 'Contact'],
                datasets: [{
                    label: 'Risk Factors',
                    data: [85, 70, 60, 90, 75],
                    backgroundColor: 'rgba(123, 97, 255, 0.2)',
                    borderColor: '#7B61FF',
                    borderWidth: 2,
                    pointBackgroundColor: '#00F0FF',
                    pointBorderColor: '#00F0FF',
                    pointRadius: 4,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    r: {
                        beginAtZero: true,
                        max: 100,
                        ticks: { display: false, stepSize: 20 },
                        grid: { color: 'rgba(244, 246, 255, 0.1)' },
                        angleLines: { color: 'rgba(244, 246, 255, 0.1)' },
                        pointLabels: {
                            color: '#A7B1C8',
                            font: { family: 'IBM Plex Mono', size: 11 }
                        }
                    }
                },
                animation: {
                    duration: 2000,
                    easing: 'easeOutQuart'
                }
            }
        });

        // Animate on scroll
        const radarObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    radarChart.update();
                    radarObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.3 });

        radarObserver.observe(radarCtx);
    }

    // Gauge animation
    const gaugeFill = document.querySelector('.gauge-fill');
    if (gaugeFill) {
        const gaugeObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const targetScore = 87;
                    const arcLength = 251.2;
                    const offset = arcLength - (targetScore / 100) * arcLength;
                    const rotation = -90 + (targetScore / 100) * 180;

                    setTimeout(() => {
                        gaugeFill.style.strokeDashoffset = offset;
                        document.querySelector('.gauge-needle').style.transform = `translateX(-50%) rotate(${rotation}deg)`;
                        utils.animateCounter(document.getElementById('gaugeScore'), targetScore, 1500, '');
                    }, 300);

                    gaugeObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.5 });

        gaugeObserver.observe(gaugeFill);
    }
}

// ========================================
// Live Ticker
// ========================================
function initTicker() {
    const tickerTrack = document.getElementById('tickerTrack');
    if (!tickerTrack) return;

    const threats = [
        { title: "WhatsApp 'HR' scam detected", time: "12s ago", icon: "message", type: "message" },
        { title: "Fake internship offer flagged", time: "18s ago", icon: "briefcase", type: "job" },
        { title: "Crypto investment pitch blocked", time: "24s ago", icon: "trending", type: "investment" },
        { title: "Telegram task fraud identified", time: "31s ago", icon: "message", type: "message" },
        { title: "Upfront fee request caught", time: "45s ago", icon: "dollar", type: "job" },
        { title: "Phishing email detected", time: "52s ago", icon: "mail", type: "message" },
        { title: "Fake job portal reported", time: "1m ago", icon: "globe", type: "job" },
        { title: "Investment scam blocked", time: "1m 12s ago", icon: "shield", type: "investment" }
    ];

    const icons = {
        message: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
        briefcase: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
        trending: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>',
        dollar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>',
        mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>',
        globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
        shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>'
    };

    const createTickerItem = (threat) => `
        <div class="ticker-item" data-type="${threat.type}">
            <div class="ticker-icon">${icons[threat.icon] || icons.shield}</div>
            <div class="ticker-content">
                <span class="ticker-title">${threat.title}</span>
                <span class="ticker-time">${threat.time}</span>
            </div>
        </div>
    `;

    const tickerHTML = threats.map(createTickerItem).join('');
    tickerTrack.innerHTML = tickerHTML + tickerHTML;

    // Filter functionality
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const filter = btn.dataset.filter;
            
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            document.querySelectorAll('.ticker-item').forEach(item => {
                if (filter === 'all' || item.dataset.type === filter) {
                    item.style.display = 'flex';
                } else {
                    item.style.display = 'none';
                }
            });
        });
    });
}

// ========================================
// Tooltips
// ========================================
function initTooltips() {
    const tooltip = elements.tooltip;
    if (!tooltip) return;

    document.querySelectorAll('[data-tooltip]').forEach(el => {
        el.addEventListener('mouseenter', (e) => {
            tooltip.textContent = el.dataset.tooltip;
            tooltip.classList.add('active');
            positionTooltip(e, tooltip);
        });

        el.addEventListener('mousemove', (e) => {
            positionTooltip(e, tooltip);
        });

        el.addEventListener('mouseleave', () => {
            tooltip.classList.remove('active');
        });
    });
}

function positionTooltip(e, tooltip) {
    const x = e.clientX + 10;
    const y = e.clientY - tooltip.offsetHeight - 10;
    tooltip.style.left = x + 'px';
    tooltip.style.top = Math.max(10, y) + 'px';
}

// ========================================
// Keyboard Shortcuts
// ========================================
function initKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        // Ctrl+Enter to analyze
        if (e.ctrlKey && e.key === 'Enter' && elements.scanModal?.classList.contains('active')) {
            startAnalysis();
        }

        // Ctrl+K to open scan modal
        if (e.ctrlKey && e.key === 'k') {
            e.preventDefault();
            elements.scanModal?.classList.add('active');
            document.body.style.overflow = 'hidden';
            elements.scanInput?.focus();
        }

        // Escape to close modal
        if (e.key === 'Escape') {
            if (elements.scanModal?.classList.contains('active')) {
                elements.scanModal.classList.remove('active');
                document.body.style.overflow = '';
                resetAnalysis();
            }
        }
    });
}

// ========================================
// Notification
// ========================================
function showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        padding: 12px 24px;
        background: var(--bg-glass);
        border: 1px solid var(--border-light);
        border-radius: var(--radius-lg);
        font-size: var(--text-sm);
        color: var(--text-primary);
        z-index: 9999;
        animation: notification-slide 0.3s ease;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'notification-slide 0.3s ease reverse';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// ========================================
// View Full Report
// ========================================
function viewFullReport() {
    // Get current analysis results from the display
    const scoreValue = document.querySelector('.result-score-section .score-value');
    const score = scoreValue ? parseInt(scoreValue.textContent) : 0;
    
    const resultBadge = document.querySelector('.result-badge');
    const riskLevel = resultBadge ? (resultBadge.classList.contains('high-risk') ? 'High Risk' : resultBadge.classList.contains('medium-risk') ? 'Medium Risk' : 'Low Risk') : 'Unknown';
    
    const explanationText = document.querySelector('.explanation-text');
    const analysis = explanationText ? explanationText.innerHTML : '';
    
    const recommendationEl = document.querySelector('.rec-text');
    const recommendation = recommendationEl ? recommendationEl.innerHTML : '';

    // Create a detailed report modal
    const reportModal = document.createElement('div');
    reportModal.className = 'modal-overlay';
    reportModal.id = 'reportModal';
    reportModal.innerHTML = `
        <div class="modal-content glass-card" style="max-width: 600px; max-height: 80vh; overflow-y: auto;">
            <button class="modal-close" id="reportModalClose" aria-label="Close modal">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"/>
                    <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
            </button>
            <div class="modal-header">
                <h2 class="modal-title">Full Analysis Report</h2>
                <p class="modal-subtitle">Detailed scam detection results</p>
            </div>
            <div class="full-report-content" style="padding: 20px 0;">
                <div class="report-section" style="margin-bottom: 20px;">
                    <h3 style="color: var(--accent-color); margin-bottom: 10px;">Risk Assessment</h3>
                    <div style="display: flex; align-items: center; gap: 20px;">
                        <div class="score-circle large" style="width: 100px; height: 100px;">
                            <svg viewBox="0 0 100 100">
                                <circle class="score-bg" cx="50" cy="50" r="45" fill="none" stroke="var(--border-light)" stroke-width="8"/>
                                <circle class="score-progress" cx="50" cy="50" r="45" fill="none" stroke="${score >= 70 ? '#ef4444' : score >= 40 ? '#f59e0b' : '#22c55e'}" stroke-width="8" stroke-dasharray="283" stroke-dashoffset="${283 - (score / 100) * 283}"/>
                            </svg>
                            <div class="score-content" style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);">
                                <span class="score-value" style="font-size: 24px; font-weight: bold;">${score}</span>
                            </div>
                        </div>
                        <div>
                            <p style="font-size: 18px; font-weight: 600;">${riskLevel}</p>
                            <p style="color: var(--text-secondary); font-size: 14px;">Scam Detection Score: ${score}/100</p>
                        </div>
                    </div>
                </div>
                
                <div class="report-section" style="margin-bottom: 20px;">
                    <h3 style="color: var(--accent-color); margin-bottom: 10px;">Analysis Summary</h3>
                    <div style="background: var(--bg-secondary); padding: 15px; border-radius: 8px;">
                        ${analysis}
                    </div>
                </div>
                
                <div class="report-section" style="margin-bottom: 20px;">
                    <h3 style="color: var(--accent-color); margin-bottom: 10px;">Risk Factors</h3>
                    <div class="factors-list">
                        ${getFactorsHTML()}
                    </div>
                </div>
                
                <div class="report-section" style="margin-bottom: 20px;">
                    <h3 style="color: var(--accent-color); margin-bottom: 10px;">Recommendation</h3>
                    <div style="background: var(--bg-secondary); padding: 15px; border-radius: 8px; border-left: 4px solid ${score >= 70 ? '#ef4444' : score >= 40 ? '#f59e0b' : '#22c55e'};">
                        ${recommendation}
                    </div>
                </div>
                
                <div class="report-section">
                    <h3 style="color: var(--accent-color); margin-bottom: 10px;">Scan Details</h3>
                    <div style="font-size: 14px; color: var(--text-secondary);">
                        <p><strong>Scan Date:</strong> ${new Date().toLocaleString()}</p>
                        <p><strong>Analysis Type:</strong> Client-side Text Analysis</p>
                        <p><strong>Detection Mode:</strong> ${state.detectionMode}</p>
                    </div>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(reportModal);
    
    // Add close functionality
    document.getElementById('reportModalClose')?.addEventListener('click', () => {
        reportModal.remove();
    });
    
    reportModal.addEventListener('click', (e) => {
        if (e.target === reportModal) reportModal.remove();
    });
}

function getFactorsHTML() {
    const factors = document.querySelectorAll('.factor-item');
    if (factors.length === 0) {
        return '<p style="color: var(--text-secondary);">No specific risk factors detected.</p>';
    }
    
    let html = '';
    factors.forEach(factor => {
        const name = factor.querySelector('.factor-name')?.textContent || '';
        const score = factor.querySelector('.factor-score')?.textContent || '';
        const keywords = [];
        factor.querySelectorAll('.keyword').forEach(kw => {
            keywords.push(kw.textContent);
        });
        
        html += `
            <div style="margin-bottom: 15px; padding: 10px; background: var(--bg-secondary); border-radius: 8px;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                    <span style="font-weight: 500;">${name}</span>
                    <span style="color: ${parseInt(score) >= 70 ? '#ef4444' : '#f59e0b'};">${score}</span>
                </div>
                <div style="display: flex; flex-wrap: wrap; gap: 5px;">
                    ${keywords.map(kw => `<span class="keyword" style="font-size: 12px; padding: 2px 8px; background: var(--bg-primary); border-radius: 4px;">${kw}</span>`).join('')}
                </div>
            </div>
        `;
    });
    return html;
}

// ========================================
// Export PDF
// ========================================
function exportPdf() {
    // Get current analysis data
    const scoreValue = document.querySelector('.result-score-section .score-value');
    const score = scoreValue ? parseInt(scoreValue.textContent) : 0;
    
    const resultBadge = document.querySelector('.result-badge');
    const riskLevel = resultBadge ? (resultBadge.classList.contains('high-risk') ? 'HIGH RISK' : resultBadge.classList.contains('medium-risk') ? 'MEDIUM RISK' : 'LOW RISK') : 'UNKNOWN';
    
    const explanationText = document.querySelector('.explanation-text');
    const analysis = explanationText ? explanationText.textContent : '';
    
    const recommendationEl = document.querySelector('.rec-text');
    const recommendation = recommendationEl ? recommendationEl.textContent : '';

    // Create a printable report
    const reportContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>InternShield X - Scan Report</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; }
                h1 { color: #1a1a2e; border-bottom: 2px solid #00F0FF; padding-bottom: 10px; }
                h2 { color: #333; margin-top: 30px; }
                .score-box { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 12px; text-align: center; margin: 20px 0; }
                .score { font-size: 48px; font-weight: bold; }
                .risk-high { background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); }
                .risk-medium { background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); }
                .risk-low { background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%); }
                .analysis-box { background: #f8fafc; padding: 20px; border-radius: 8px; border-left: 4px solid #00F0FF; margin: 20px 0; }
                .recommendation-box { background: #f0fdf4; padding: 20px; border-radius: 8px; border-left: 4px solid #22c55e; margin: 20px 0; }
                .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; }
                .factor { margin: 10px 0; padding: 10px; background: #f1f5f9; border-radius: 6px; }
            </style>
        </head>
        <body>
            <h1>🛡️ InternShield X - Scan Report</h1>
            
            <div class="score-box ${score >= 70 ? 'risk-high' : score >= 40 ? 'risk-medium' : 'risk-low'}">
                <div class="score">${score}/100</div>
                <div>${riskLevel} DETECTED</div>
            </div>
            
            <h2>📊 Analysis Summary</h2>
            <div class="analysis-box">
                <p>${analysis}</p>
            </div>
            
            <h2>⚠️ Risk Factors</h2>
            ${getFactorsForPdf()}
            
            <h2>💡 Recommendation</h2>
            <div class="recommendation-box">
                <p>${recommendation}</p>
            </div>
            
            <h2>📋 Scan Details</h2>
            <p><strong>Scan Date:</strong> ${new Date().toLocaleString()}</p>
            <p><strong>Analysis Type:</strong> Client-side Text Analysis</p>
            <p><strong>Detection Mode:</strong> ${state.detectionMode}</p>
            
            <div class="footer">
                <p>Generated by InternShield X - AI Scam Detection</p>
                <p>This report is for informational purposes only. Always verify offers through official channels.</p>
            </div>
            
            <script>
                window.onload = function() {
                    window.print();
                }
            <\/script>
        </body>
        </html>
    `;

    // Open print dialog
    const printWindow = window.open('', '_blank');
    if (printWindow) {
        printWindow.document.write(reportContent);
        printWindow.document.close();
    } else {
        showNotification('Please allow popups to export PDF');
    }
}

function getFactorsForPdf() {
    const factors = document.querySelectorAll('.factor-item');
    if (factors.length === 0) {
        return '<p>No specific risk factors detected.</p>';
    }
    
    let html = '';
    factors.forEach(factor => {
        const name = factor.querySelector('.factor-name')?.textContent || '';
        const score = factor.querySelector('.factor-score')?.textContent || '';
        html += `<div class="factor"><strong>${name}</strong> - ${score}</div>`;
    });
    return html;
}

// ========================================
// Scan Counter Animation
// ========================================
function animateScanCounter() {
    const counter = document.getElementById('scanCounter');
    if (!counter) return;

    let current = 12847;
    
    setInterval(() => {
        current += Math.floor(Math.random() * 5);
        counter.textContent = utils.formatNumber(current);
    }, 5000);
}

// Start counter animation
animateScanCounter();

// ========================================
// CSS Animation Keyframes (injected)
// ========================================
const style = document.createElement('style');
style.textContent = `
    @keyframes spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
    }
    
    @keyframes notification-slide {
        from { 
            opacity: 0; 
            transform: translateX(-50%) translateY(20px); 
        }
        to { 
            opacity: 1; 
            transform: translateX(-50%) translateY(0); 
        }
    }
    
    .spin {
        animation: spin 1s linear infinite;
    }
`;
document.head.appendChild(style);

// ========================================
// Service Worker Registration (for PWA)
// ========================================
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(err => {
        console.log('Service Worker registration failed:', err);
    });
}

// ========================================
// Performance: Lazy load images
// ========================================
if ('IntersectionObserver' in window) {
    const imageObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                if (img.dataset.src) {
                    img.src = img.dataset.src;
                    img.removeAttribute('data-src');
                }
                imageObserver.unobserve(img);
            }
        });
    });

    document.querySelectorAll('img[data-src]').forEach(img => {
        imageObserver.observe(img);
    });
}

// ========================================
// Export for testing
// ========================================
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { utils, state, CONFIG };
}
