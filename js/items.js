window.AppItems = {
  // Cache item yang dipilih dari saran (untuk dikirim saat simpan entry)
  selectedItemId: null,
  searchTimer: null,

  init() {
    const input = document.getElementById('entryDesc');
    const suggest = document.getElementById('descSuggest');
    const warning = document.getElementById('descWarning');

    input.addEventListener('input', () => {
      this.selectedItemId = null;
      warning.textContent = '';
      clearTimeout(this.searchTimer);
      const q = input.value.trim();
      if (q.length < 2) {
        suggest.classList.add('hidden');
        return;
      }
      this.searchTimer = setTimeout(() => this.search(q), 250);
    });

    // Klik di luar menutup dropdown
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.autocomplete-wrap')) {
        suggest.classList.add('hidden');
      }
    });
  },

  async search(q) {
    const suggest = document.getElementById('descSuggest');
    const warning = document.getElementById('descWarning');

    const { data, error } = await window.sb.rpc('find_similar_items', {
      p_query: q,
      p_limit: 5
    });

    if (error) {
      console.error('find_similar_items error:', error);
      return;
    }

    suggest.innerHTML = '';

    if (!data || data.length === 0) {
      suggest.classList.add('hidden');
      warning.textContent = 'Belum ada item mirip. Akan dibuat item baru saat disimpan.';
      return;
    }

    warning.textContent = 'Ditemukan nama mirip. Pilih salah satu, atau lanjut ketik item baru.';

    data.forEach(item => {
      const div = document.createElement('div');
      div.className = 'autocomplete-item';
      div.innerHTML = `${item.name} <span class="section-tag">${item.section}</span>`;
      div.addEventListener('click', () => this.pick(item));
      suggest.appendChild(div);
    });

    suggest.classList.remove('hidden');
  },

  pick(item) {
    this.selectedItemId = item.id;
    document.getElementById('entryDesc').value = item.name;
    document.getElementById('entrySection').value = item.section;
    document.getElementById('descSuggest').classList.add('hidden');
    document.getElementById('descWarning').textContent =
      `Menggunakan item: ${item.name}`;
  },

  // Dipanggil ledger saat menyimpan entry.
  // Jika user memilih dari saran, pakai ID itu.
  // Jika tidak, buat/lookup item berdasarkan nama.
  async resolveItemId(name, section) {
    if (this.selectedItemId) {
      return this.selectedItemId;
    }

    const { data, error } = await window.sb.rpc('upsert_item_from_entry', {
      p_name: name,
      p_section: section,
      p_unit: 'pcs',
      p_ref_price: 0
    });

    if (error) {
      console.error('upsert_item_from_entry error:', error);
      return null;
    }
    return data;
  },

  reset() {
    this.selectedItemId = null;
    document.getElementById('descSuggest').classList.add('hidden');
    document.getElementById('descWarning').textContent = '';
  },

  // ===== Untuk sub-panel SETTING → ITEM =====
  async loadList() {
    const search = (document.getElementById('itemSearch')?.value || '').trim();
    const sectionFilter = document.getElementById('itemSectionFilter')?.value || '';

    let query = window.sb.from('items').select('*').order('name');
    if (sectionFilter) query = query.eq('section', sectionFilter);
    if (search) query = query.ilike('name', `%${search}%`);

    const { data, error } = await query;
    if (error) return alert(error.message);

    const wrap = document.getElementById('itemList');
    if (!data.length) {
      wrap.innerHTML = '<p class="muted">Belum ada item.</p>';
      return;
    }

    const isAdmin = window.AppAuth.hasRole('admin','backoffice');
    wrap.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nama</th>
              <th>Bagian</th>
              <th>Satuan</th>
              <th>Harga Acuan</th>
              <th>Dibuat</th>
              ${isAdmin ? '<th></th>' : ''}
            </tr>
          </thead>
          <tbody>
            ${data.map(i => `
              <tr>
                <td>${i.name}</td>
                <td>${i.section}</td>
                <td>${i.unit || '-'}</td>
                <td>${window.AppUtils.rupiah(i.ref_price)}</td>
                <td class="muted">${(i.created_at || '').slice(0,10)}</td>
                ${isAdmin ? `<td><button class="danger" data-id="${i.id}" style="padding:4px 8px;font-size:12px;">Hapus</button></td>` : ''}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    wrap.querySelectorAll('button.danger').forEach(btn => {
      btn.addEventListener('click', () => this.deleteItem(btn.dataset.id));
    });
  },

  async deleteItem(id) {
    if (!confirm('Hapus item ini? Entry lama yang memakainya tidak terhapus.')) return;
    const { error } = await window.sb.from('items').delete().eq('id', id);
    if (error) return alert(error.message);
    this.loadList();
  }
};