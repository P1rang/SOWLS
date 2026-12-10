window.AppUsers = {
  init() {
    document.getElementById('createUserBtn')
      .addEventListener('click', () => this.createUser());
  },

  async createUser() {
    const username = document.getElementById('newUsername').value.trim();
    const password = document.getElementById('newPassword').value;
    const role = document.getElementById('newRole').value;
    const msg = document.getElementById('createMsg');

    if (!username || !password) {
      msg.textContent = 'Isi username dan password.';
      return;
    }

    const { error } = await window.sb.rpc('create_user_account', {
      p_username: username,
      p_password: password,
      p_role: role
    });

    if (error) {
      msg.textContent = 'Gagal: ' + error.message;
    } else {
      msg.textContent = `Akun "${username}" (${role}) berhasil dibuat.`;
      document.getElementById('newUsername').value = '';
      document.getElementById('newPassword').value = '';
    }
  }
};