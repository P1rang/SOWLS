window.AppAuth = {
  init() {
    // Cek sesi saat halaman dimuat
    window.sb.auth.getSession().then(({ data: { session } }) => {
      if (session) this.applySession(session.user);
    });

    // Event listener tombol
    document.getElementById('loginBtn').addEventListener('click', () => this.login());
    document.getElementById('logoutBtn').addEventListener('click', () => this.logout());
  },

  applySession(user) {
    window.AppState.currentUser = user;
    document.getElementById('authSection').classList.add('hidden');
    document.getElementById('mainSection').classList.remove('hidden');
    document.getElementById('whoAmI').textContent =
      user.user_metadata?.username || user.email;
    document.getElementById('roleLabel').textContent =
      this.isAdmin() ? 'Admin' : 'Kasir';

    if (this.isAdmin()) {
      document.getElementById('adminPanel').classList.remove('hidden');
      window.AppUsers.init();
    }
    window.AppReports.init();
    window.AppItems.init();
    window.AppReports.loadReports();
  },

  isAdmin() {
    return window.AppState.currentUser?.app_metadata?.roles?.includes('admin') || false;
  },

  async login() {
    const raw = document.getElementById('loginId').value.trim();
    const email = raw.includes('@') ? raw : `${raw}@kafe.internal`;
    const { error } = await window.sb.auth.signInWithPassword({
      email,
      password: document.getElementById('loginPass').value
    });
    if (error) {
      document.getElementById('loginMsg').textContent = error.message;
    } else {
      location.reload();
    }
  },

  async logout() {
    await window.sb.auth.signOut();
    location.reload();
  }
};