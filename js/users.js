window.AppUsers = {
  init() {
    document.getElementById('createKasirBtn')
      .addEventListener('click', () => this.createKasir());
  },

  async createKasir() {
    const username = document.getElementById('newUsername').value.trim();
    const password = document.getElementById('newPassword').value;
    const msg = document.getElementById('createMsg');

    if (!username || !password) {
      msg.textContent = 'Isi username dan password.';
      return;
    }

    // Panggil fungsi SQL create_kasir via RPC
    const { error } = await window.sb.rpc('create_kasir', {
      p_username: username,
      p_password: password
    });

    if (error) {
      msg.textContent = 'Gagal: ' + error.message;
    } else {
      msg.textContent = `Berhasil! Kasir "${username}" bisa login.`;
      document.getElementById('newUsername').value = '';
      document.getElementById('newPassword').value = '';
    }
  }
};