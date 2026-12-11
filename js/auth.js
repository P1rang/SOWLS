window.AppAuth = {
  init() {
    window.sb.auth.getSession().then(({ data: { session } }) => {
      if (session) this.applySession(session.user);
    });

    document.getElementById('loginBtn').addEventListener('click', () => this.login());
    document.getElementById('logoutBtn').addEventListener('click', () => this.logout());

    // Tab switching utama
    document.querySelectorAll('.tabbar .tab').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tabbar .tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.tab;
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
        const map = { kas: 'tabKas', inventory: 'tabInventory', laporan: 'tabLaporan', setting: 'tabSetting' };
        document.getElementById(map[tab]).classList.remove('hidden');
        if (tab === 'laporan') window.AppLaporan.refresh();
        if (tab === 'setting') {
          window.AppSettings.loadSaldoAwal();
          window.AppSettings.loadUsers();
        }
      });
    });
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
      document.getElementById('usersAdminPanel').classList.remove('hidden');
    }

    window.AppItems.init();
    window.AppUsers.init();
    window.AppSettings.init();
    window.AppLedger.init();
    window.AppReports.init();
    window.AppLaporan.init();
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