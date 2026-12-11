window.AppSettings = {
  init() {
    document.querySelectorAll('#tabSetting .tab').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#tabSetting .tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const sub = btn.dataset.subtab;
        document.getElementById('subUsers').classList.toggle('hidden', sub !== 'users');
        document.getElementById('subItem').classList.toggle('hidden', sub !== 'item');
        if (sub === 'item') window.AppItems.loadList();
        if (sub === 'users') this.loadUsers();
      });
    });

    document.getElementById('itemSearch')
      ?.addEventListener('input', () => window.AppItems.loadList());
    document.getElementById('itemSectionFilter')
      ?.addEventListener('change', () => window.AppItems.loadList());
  },

  onOpen() {
    this.loadUsers();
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
                  <td class="muted">${window.AppUtils.formatTanggal(u.created_at)}</td>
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