window.AppLaporan = {
  init() {
    document.querySelectorAll('#tabLaporan .period-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#tabLaporan .period-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.applyPeriod(btn.dataset.period);
      });
    });

    document.getElementById('lapApplyBtn')
      .addEventListener('click', () => this.applyCustom());
    document.getElementById('lapSearch')
      .addEventListener('keydown', (e) => { if (e.key === 'Enter') this.applyCustom(); });
  },

  refresh() {
    this.applyPeriod('mtd');
  },

  applyPeriod(period) {
    const j = window.AppUtils.nowJakarta();
    const now = new Date(Number(j.year), Number(j.month) - 1, Number(j.day));
    const pad = n => String(n).padStart(2, '0');
    const iso = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;

    let from;
    const to = `${j.year}-${j.month}-${j.day}`;

    if (period === 'today') {
      from = to;
    } else if (period === 'wtd') {
      const day = now.getDay() || 7;
      const monday = new Date(now);
      monday.setDate(now.getDate() - (day - 1));
      from = iso(monday);
    } else if (period === 'mtd') {
      from = iso(new Date(now.getFullYear(), now.getMonth(), 1));
    } else if (period === 'ytd') {
      from = iso(new Date(now.getFullYear(), 0, 1));
    }

    document.getElementById('lapFrom').value = from;
    document.getElementById('lapTo').value = to;
    this.fetchAndRender(from, to);
  },

  applyCustom() {
    const from = document.getElementById('lapFrom').value;
    const to = document.getElementById('lapTo').value;
    if (!from || !to) return alert('Isi rentang tanggal.');
    this.fetchAndRender(from, to);
  },

  async fetchAndRender(from, to) {
    const section = document.getElementById('lapSection').value;
    const type = document.getElementById('lapType').value;
    const search = document.getElementById('lapSearch').value.trim();

    let query = window.sb.from('ledger_entries')
      .select('*')
      .gte('entry_date', from)
      .lte('entry_date', to)
      .order('entry_date')
      .order('created_at');

    if (section) query = query.eq('section', section);
    if (type) query = query.eq('entry_type', type);
    if (search) query = query.ilike('description', `%${search}%`);

    const { data, error } = await query;
    if (error) return alert(error.message);

    let masuk = 0, keluar = 0;
    data.forEach(e => {
      if (e.entry_type === 'masuk') masuk += Number(e.subtotal);
      else keluar += Number(e.subtotal);
    });

    const U = window.AppUtils;

    document.getElementById('lapResult').innerHTML = `
      <div class="row">
        <div class="card" style="flex:1;">
          <div class="muted">Total Masuk</div>
          <strong style="color:#1f9d55;">${U.rupiah(masuk)}</strong>
        </div>
        <div class="card" style="flex:1;">
          <div class="muted">Total Keluar</div>
          <strong style="color:#e5484d;">${U.rupiah(keluar)}</strong>
        </div>
        <div class="card" style="flex:1;">
          <div class="muted">Selisih</div>
          <strong>${U.rupiah(masuk - keluar)}</strong>
        </div>
      </div>
      <div class="card">
        <div class="muted">${data.length} baris · ${U.formatTanggal(from)} s/d ${U.formatTanggal(to)}</div>
      </div>
      <div class="table-wrap card">
        <table>
          <thead>
            <tr>
              <th>Tgl</th>
              <th>Deskripsi</th>
              <th>Bagian</th>
              <th>Jenis</th>
              <th>Qty</th>
              <th>Satuan</th>
              <th>Harga</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            ${data.length ? data.map(e => `
              <tr class="${e.entry_type}">
                <td>${U.formatTanggal(e.entry_date)}</td>
                <td>${e.description}</td>
                <td>${e.section}</td>
                <td>${e.entry_type === 'masuk' ? 'Masuk' : 'Keluar'}</td>
                <td>${e.qty}</td>
                <td>${e.unit || 'pcs'}</td>
                <td>${U.rupiah(e.unit_price)}</td>
                <td class="subtotal">${U.rupiah(e.subtotal)}</td>
              </tr>
            `).join('') : '<tr><td colspan="8" class="muted">Tidak ada data.</td></tr>'}
          </tbody>
        </table>
      </div>
    `;
  }
};