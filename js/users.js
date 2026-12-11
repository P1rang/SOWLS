window.AppUsers = {
  init() {
    const btn = document.getElementById('createUserBtn');
    if (btn) btn.addEventListener('click', () => this.createUser());
  },

  async createUser() {
    const username = document.getElementById('newUsername').value.trim();
    const password = document.getElementById('newPassword').value;
    const role = document.getElementById('newRole').value;
    const msg = document.getElementById('usersMsg');

    if (!username || !password) {
      if (msg) msg.textContent = 'Isi username dan password.';
      return;
    }

    const { error } = await window.sb.rpc('create_user_account', {
      p_username: username,
      p_password: password,
      p_role: role
    });

    if (error) {
      console.error('create_user_account error:', error);
      if (msg) msg.textContent = 'Gagal: ' + error.message;
      return;
    }

    if (msg) msg.textContent = `Akun "${username}" (${role}) berhasil dibuat.`;
    document.getElementById('newUsername').value = '';
    document.getElementById('newPassword').value = '';

    // Refresh daftar user (jika ada)
    if (window.AppSettings) window.AppSettings.loadUsers();
  }
};