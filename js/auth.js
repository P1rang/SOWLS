window.AppAuth = {
  init() {
    window.sb.auth.getSession().then(({ data: { session } }) => {
      if (session) this.applySession(session.user);
    });

    document.getElementById('loginBtn').addEventListener('click', () => this.login());
    document.getElementById('logoutBtn').addEventListener('click', () => this.logout());
  },

  roles() {
    return window.AppState.currentUser?.app_metadata?.roles || [];
  },

  hasRole(...rs) {
    return rs.some(r => this.roles().includes(r));
  },

  applySession(user) {
    window.AppState.currentUser = user;
    document.getElementById('authSection').classList.add('hidden');
    document.getElementById('mainSection').classList.remove('hidden');
    document.getElementById('whoAmI').textContent =
      user.user_metadata?.username || user.email;
    document.getElementById('roleLabel').textContent =
      this.roles().join(', ') || '-';

    if (this.hasRole('admin')) {
      document.getElementById('adminPanel').classList.remove('hidden');
      window.AppUsers.init();
    }

    window.AppLedger.init();
    window.AppReports.init();
    window.AppRecap.init();
    window.AppReports.setDefaultDate();
  },

  async login() {
    const raw = document.getElementById('loginId').value.trim();
    const email = raw.includes('@') ? raw : `${raw}@kafe.internal`;
    const { error } = await window.sb.auth.signInWithPassword({
      email, password: document.getElementById('loginPass').value
    });
    if (error) document.getElementById('loginMsg').textContent = error.message;
    else location.reload();
  },

  async logout() {
    await window.sb.auth.signOut();
    location.reload();
  }
};