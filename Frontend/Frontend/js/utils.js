/* ================================================================
   UTILITIES & HELPERS
   ================================================================ */

/**
 * Format timestamp to readable time
 */
function formatTime(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now - date;
  
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  
  return date.toLocaleDateString();
}

/**
 * Format timestamp to full datetime
 */
function formatDateTime(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
}

/**
 * Get color for risk level
 */
function getRiskColor(level) {
  const colors = {
    critical: 'var(--color-critical)',
    high: 'var(--color-high)',
    medium: 'var(--color-medium)',
    safe: 'var(--color-safe)',
    quarantined: 'var(--color-quarantined)'
  };
  return colors[level] || colors.safe;
}

/**
 * Get CSS class for risk level
 */
function getRiskClass(level) {
  return `risk-${level}`;
}

/**
 * Create a risk badge element
 */
function createRiskBadge(level, text) {
  const badge = document.createElement('span');
  badge.className = `badge badge-${level}`;
  badge.textContent = text || level.toUpperCase();
  return badge;
}

/**
 * Debounce function for event handlers
 */
function debounce(func, delay) {
  let timeoutId;
  return function (...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
}

/**
 * Throttle function for performance
 */
function throttle(func, limit) {
  let lastCall = 0;
  return function (...args) {
    const now = Date.now();
    if (now - lastCall >= limit) {
      lastCall = now;
      func(...args);
    }
  };
}

/**
 * Generate random ID
 */
function generateId() {
  return 'id_' + Math.random().toString(36).substr(2, 9);
}

/**
 * Clone object
 */
function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Truncate text
 */
function truncateText(text, maxLength) {
  if (text.length <= maxLength) return text;
  return text.substr(0, maxLength) + '...';
}

/**
 * Initialize navigation
 */
function initializeNavigation() {
  // Load navbar
  fetch('components/navbar.html')
    .then(res => res.text())
    .then(html => {
      const container = document.getElementById('navbar-container');
      if (container) {
        container.innerHTML = html;
        // Setup navbar listeners
        setupNavbarListeners();
      }
    });

  // Load sidebar
  fetch('components/sidebar.html')
    .then(res => res.text())
    .then(html => {
      const container = document.getElementById('sidebar-container');
      if (container) {
        container.innerHTML = html;
        // Setup sidebar listeners
        setupSidebarListeners();
      }
    });
}

/**
 * Setup navbar listeners
 */
function setupNavbarListeners() {
  const searchInput = document.getElementById('search-input');
  const orgSelector = document.getElementById('org-selector');
  
  if (searchInput) {
    searchInput.addEventListener('input', debounce((e) => {
      console.log('Search:', e.target.value);
      // Emit search event
    }, 300));
  }
  
  if (orgSelector) {
    orgSelector.addEventListener('change', (e) => {
      console.log('Organization changed:', e.target.value);
      // Switch organization
    });
  }
}

/**
 * Setup sidebar listeners
 */
function setupSidebarListeners() {
  const navLinks = document.querySelectorAll('.nav-link');
  
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      
      // Remove active class from all links
      navLinks.forEach(l => l.classList.remove('active'));
      
      // Add active class to clicked link
      link.classList.add('active');
      
      // Navigate to page
      const href = link.getAttribute('href');
      window.location.href = href;
    });
  });
  
  // Remove active class from all links first (to clear hardcoded ones)
  navLinks.forEach(l => l.classList.remove('active'));
  
  const currentUrl = window.location.href.toLowerCase();
  
  navLinks.forEach(link => {
    const pageId = link.getAttribute('data-page');
    const href = link.getAttribute('href').toLowerCase();
    
    // Match if URL includes the data-page, or if it's the root and we're checking dashboard
    if ((pageId === 'dashboard' && (currentUrl.endsWith('/') || currentUrl.endsWith('index.html'))) || 
        currentUrl.includes(href) || 
        (pageId && currentUrl.includes(pageId))) {
      link.classList.add('active');
    }
  });
}

/**
 * Show toast notification
 */
function showToast(message, type = 'info', duration = 3000) {
  // Create toast element
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    padding: 16px 24px;
    background-color: ${type === 'error' ? '#FF4444' : type === 'success' ? '#00DD66' : '#00B4D8'};
    color: white;
    border-radius: 8px;
    z-index: 999;
    animation: slideInUp 0.3s ease-out;
  `;
  
  document.body.appendChild(toast);
  
  // Remove after duration
  setTimeout(() => {
    toast.style.animation = 'fadeOut 0.3s ease-out';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

/**
 * Show loading spinner
 */
function showLoading(container, message = 'Loading...') {
  const spinner = document.createElement('div');
  spinner.className = 'loading-spinner';
  spinner.innerHTML = `
    <div class="spinner"></div>
    <p>${message}</p>
  `;
  spinner.style.cssText = `
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    padding: 40px;
    text-align: center;
  `;
  
  if (typeof container === 'string') {
    container = document.getElementById(container);
  }
  
  if (container) {
    container.appendChild(spinner);
  }
  
  return spinner;
}

/**
 * Hide loading spinner
 */
function hideLoading(container) {
  if (typeof container === 'string') {
    container = document.getElementById(container);
  }
  
  if (container) {
    const spinner = container.querySelector('.loading-spinner');
    if (spinner) {
      spinner.remove();
    }
  }
}

/**
 * Format number as percentage
 */
function formatPercent(value, decimals = 0) {
  return (value * 100).toFixed(decimals) + '%';
}

/**
 * Format number with commas
 */
function formatNumber(num) {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * Get random element from array
 */
function randomElement(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Initialize page
 */
function initializePage() {
  initializeNavigation();
  
  // Set current year in footer if needed
  const yearElement = document.querySelector('[data-year]');
  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }
}

// Auto-initialize on page load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializePage);
} else {
  initializePage();
}
