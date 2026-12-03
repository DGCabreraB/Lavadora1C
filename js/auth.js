// Funciones de autenticación reutilizables
const Auth = {
  login(user, password) {
    const ok = user === CONFIG.USER && password === CONFIG.PASSWORD;
    if (ok) {
      try { sessionStorage.setItem(CONFIG.SESSION_KEY, user); } catch (e) {}
    }
    return ok;
  },

  logout() {
    try { sessionStorage.removeItem(CONFIG.SESSION_KEY); } catch (e) {}
    window.location.href = CONFIG.LOGIN_PAGE;
  },

  currentUser() {
    try { return sessionStorage.getItem(CONFIG.SESSION_KEY); } catch (e) { return null; }
  },

  isLoggedIn() {
    return this.currentUser() !== null;
  },

  // Protege páginas internas: si no hay sesión, vuelve al login
  requireLogin() {
    if (!this.isLoggedIn()) window.location.replace(CONFIG.LOGIN_PAGE);
  }
};
