// Common UI behavior: nav toggle, active link, auth check
document.addEventListener('DOMContentLoaded', () => {
  // Auth Check
  const path = location.pathname.split('/').pop() || 'index.html';
  const isAuthPage = path === 'login.html' || path === 'signup.html';
  const inPagesDir = location.pathname.includes('/pages/');

  let currentUser = null;
  try {
    currentUser = JSON.parse(localStorage.getItem('cp_currentUser'));
  } catch { }

  if (!currentUser && !isAuthPage) {
    location.href = inPagesDir ? 'login.html' : 'pages/login.html';
    return;
  }

  if (currentUser && isAuthPage) {
    location.href = inPagesDir ? '../index.html' : 'index.html';
    return;
  }

  // Theme Logic
  const savedTheme = localStorage.getItem('cp_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);

  // Expose toggleTheme globally or attach to a specific button if present
  window.toggleTheme = function () {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('cp_theme', next);
    updateThemeIcon(next);
  }

  function updateThemeIcon(theme) {
    const btn = document.getElementById('theme-toggle-btn'); // Changed ID to be specific for settings page
    if (btn) {
      btn.textContent = theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
    }
  }

  // Run on load
  updateThemeIcon(savedTheme);

  // Add Logout Button to Nav if logged in
  const topNav = document.getElementById('top-nav');
  if (currentUser && topNav) {
    const logoutLink = document.createElement('a');
    logoutLink.href = '#';
    logoutLink.className = 'nav-link';
    logoutLink.textContent = 'Sign Out';
    logoutLink.addEventListener('click', (e) => {
      e.preventDefault();
      localStorage.removeItem('cp_currentUser');
      const inPagesDir = location.pathname.includes('/pages/');
      location.href = inPagesDir ? 'login.html' : 'pages/login.html';
    });
    topNav.appendChild(logoutLink);
  }

  const navToggle = document.getElementById('nav-toggle');
  if (navToggle && topNav) {
    navToggle.addEventListener('click', () => {
      const open = topNav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Mark active nav link based on pathname
  const links = document.querySelectorAll('.top-nav .nav-link');
  links.forEach(a => {
    const href = a.getAttribute('href');
    if (!href) return;
    const target = href.split('/').pop();
    if (target === path) a.classList.add('active');
  });
});
