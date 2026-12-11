window.AppSettings = {
  init() {
    // Sub-tab switching
    document.querySelectorAll('#tabSetting .tab').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#tabSetting .tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const sub = btn.dataset.subtab;
        document.getElementById('subUsers').classList.toggle('hidden', sub !== 'users');
        document.getElementById('subSaldo').classList.toggle('hidden', sub !== 'saldo');
        document.getElementById('subItem').classList.toggle('hidden', sub !== 'item');
        if (sub === 'item') window.AppItems.loadList();
      });
    });

    // Saldo awal
    document.getElementById('saldoAwalSaveBtn')
      .addEventListener('click', () => this.saveSaldoAwal());
    document.getElementById('saldoAwalInput')
      .addEventListener('keydown', (e) => { if (e.key === 'Enter') this.saveSaldoAwal(); });

    // Item search
    document.getElementById('itemSearch')
      ?.addEventListener('input', () => window.AppItems.loadList());
    document.getElementById('itemSectionFilter')
      ?.addEventListener('change', () => window.AppItems.loadList());
  },

  async loadSaldoAwal() {
    const { data, error } = await window.sb
      .from('settings').select('*').eq('key', 'opening_balance_global').maybeSingle();
    if (error) return console.error(error);

    const input = document.getElementById('saldoAwalInput');
    const isAdmin = window.AppAuth.hasRole('admin');
    input.value = data?.value ?? 0;
    input.disabled = !isAdmin;
    document.getElementById('saldoAwalSaveBtn').disabled = !isAdmin;
    document.getElementById('saldoAwalMsg').textContent = isAdmin
      ? ''
      : 'Hanya admin yang bisa mengubah saldo awal.';
  },

  async saveSaldoAwal() {
    if (!window.AppAuth.hasRole('admin')) return alert('Hanya admin.');
    const val = parseFloat(document.getElementById('saldoAwalInput').value) || 0;

    const { error } = await window.sb.from('settings')
      .upsert({ key: 'opening_balance_global', value: val }, { onConflict: 'key' });

    if (error) {
      document.getElementById('saldoAwalMsg').textContent = 'Gagal: ' + error.message;
    } else {
      document.getElementById('saldoAwalMsg').textContent = 'Saldo awal disimpan.';
    }
  },

  async loadUsers() {
    // Tampilkan daftar akun internal (domain @kafe.internal) via RPC tidak tersedia,
    // jadi kita tampilkan dari info yang bisa diakses: hanya user sendiri + admin panel.
    // Untuk daftar lengkap, admin perlu query auth.users lewat fungsi khusus.
    // Sementara: tampilkan pesan dan form pembuatan akun.
    const wrap = document.getElementById('usersList');
    const msg = document.getElementById('usersMsg');

    if (window.AppAuth.hasRole('admin')) {
      document.getElementById('usersAdminPanel').classList.remove('hidden');
      msg.textContent = 'Daftar akun lengkap tidak ditampilkan di sini (butuh akses auth.users). Gunakan Dashboard Supabase untuk melihat semua akun.';
      wrap.innerHTML = '';
    } else {
      document.getElementById('usersAdminPanel').classList.add('hidden');
      msg.textContent = 'Hanya admin yang bisa membuat akun baru.';
      wrap.innerHTML = '';
    }
  }
};