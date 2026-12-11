window.AppSettings = {
  init() {
    document.querySelectorAll('#tabSetting .tab').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#tabSetting .tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const sub = btn.dataset.subtab;
        document.getElementById('subUsers').classList.toggle('hidden', sub !== 'users');
        document.getElementById('subSaldo').classList.toggle('hidden', sub !== 'saldo');
        document.getElementById('subItem').classList.toggle('hidden', sub !== 'item');
        if (sub === 'item') window.AppItems.loadList();
        if (sub === 'users') this.loadUsers();
      });
    });

    document.getElementById('saldoAwalSaveBtn')
      .addEventListener('click', () => this.saveSaldoAwal());
    document.getElementById('saldoAwalInput')
      .addEventListener('keydown', (e) => { if (e.key === 'Enter') this.saveSaldoAwal(); });

    document.getElementById('itemSearch')
      ?.addEventListener('input', () => window.AppItems.loadList());
    document.getElementById('itemSectionFilter')
      ?.addEventListener('change', () => window.AppItems.loadList());
  },

  onOpen() {
    const isAdmin = window.AppAuth.hasRole('admin');

    // Sembunyikan tombol sub-tab SALDO AWAL untuk non-admin
    const saldoTabBtn = document.querySelector('#tabSetting .tab[data-subtab="saldo"]');
    if (saldoTabBtn) saldoTabBtn.classList.toggle('hidden', !isAdmin);

    // Jika non-admin dan sub-tab aktif adalah saldo, pindah ke users
    const activeSub = document.querySelector('#tabSetting .tab.active')?.dataset.subtab;
    if (!isAdmin && activeSub === 'saldo') {
      document.querySelectorAll('#tabSetting .tab').forEach(b => b.classList.remove('active'));
      const usersTab = document.querySelector('#tabSetting .tab[data-subtab="users"]');
      usersTab.classList.add('active');
      document.getElementById('subUsers').classList.remove('hidden');
      document.getElementById('subSaldo').classList.add('hidden');
      document.getElementById('subItem').classList.add('hidden');
    }

    this.loadUsers();
    if (isAdmin) this.loadSaldoAwal();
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
      console.error('settings upsert error:', error);
      document.getElementById('saldoAwalMsg').textContent = 'Gagal: ' + error.message;
    } else {
      document.getElementById('saldoAwalMsg').textContent = 'Saldo awal disimpan.';
    }
  },

  async loadUsers() {
    const wrap = document.getElementById('usersList');
    const msg = document.getElementById('usersMsg');
    const isAdmin = window.AppAuth.hasRole('admin');

    document.getElementById('usersAdminPanel').classList.toggle('hidden', !isAdmin);

    if (!isAdmin) {
      msg.textContent = 'Hanya admin yang bisa melihat dan mengelola daftar user.';
      wrap.innerHTML = '';
      return;
    }

    const { data, error } = await window.sb.rpc('list_users');
    if (error) {
      msg.textContent = 'Gagal memuat daftar user: ' + error.message;
      wrap.innerHTML = '';
      return;
    }

    msg.textContent = `${data.length} akun terdaftar.`;

    wrap.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Username</th>
              <th>Email</th>
              <th>Role</th>
              <th>Dibuat</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${data.map(u => {
              const roles = (u.roles || []).join(', ') || '-';
              const isSelf = u.id === window.AppState.currentUser.id;
              return `
                <tr>
                  <td>${u.username}</td>
                  <td class="muted">${u.email}</td>
                  <td>${roles}${u.is_superadmin ? ' <span class="section-tag">superadmin</span>' : ''}</td>
                  <td class="muted">${(u.created_at || '').slice(0,10)}</td>
                  <td>
                    ${u.is_superadmin
                      ? '<span class="muted">terkunci</span>'
                      : isSelf
                        ? '<span class="muted">akun sendiri</span>'
                        : `
                          <select data-role-for="${u.id}" style="width:auto;padding:4px;font-size:12px;">
                            <option value="kasir" ${roles==='kasir'?'selected':''}>kasir</option>
                            <option value="backoffice" ${roles==='backoffice'?'selected':''}>backoffice</option>
                            <option value="admin" ${roles==='admin'?'selected':''}>admin</option>
                          </select>
                          <button class="ghost" data-save-role="${u.id}" style="width:auto;padding:4px 8px;font-size:12px;">Simpan</button>
                          <button class="danger" data-del="${u.id}" style="width:auto;padding:4px 8px;font-size:12px;">Hapus</button>
                        `}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    wrap.querySelectorAll('button[data-save-role]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.saveRole;
        const sel = wrap.querySelector(`select[data-role-for="${id}"]`);
        this.setRole(id, sel.value);
      });
    });

    wrap.querySelectorAll('button[data-del]').forEach(btn => {
      btn.addEventListener('click', () => this.deleteUser(btn.dataset.del));
    });
  },

  async setRole(userId, role) {
    if (!confirm(`Ubah role user ini menjadi "${role}"?`)) return;

    const { error } = await window.sb.rpc('set_user_role', {
      p_user_id: userId,
      p_role: role
    });

    if (error) return alert('Gagal ubah role: ' + error.message);
    this.loadUsers();
  },

  async deleteUser(userId) {
    if (!confirm('Hapus user ini? Tindakan tidak bisa dibatalkan.')) return;

    const { error } = await window.sb.rpc('delete_user', { p_user_id: userId });
    if (error) return alert('Gagal hapus: ' + error.message);
    this.loadUsers();
  }
};