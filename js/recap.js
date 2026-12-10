window.AppRecap = {
  init() {
    document.querySelectorAll('.period-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.applyPeriod(btn.dataset.period);
      });
    });

    document.getElementById('recapCustomBtn')
      .addEventListener('click', () => {
        const from = document.getElementById('recapFrom').value;
        const to = document.getElementById('recapTo').value;
        if (!from || !to) return alert('Isi rentang tanggal.');
        this.fetchAndRender(from, to);
      });
  },

  refresh() {
    // Default: MTD
    this.applyPeriod('mtd');
  },

  applyPeriod(period) {
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    const iso = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;

    let from, to;
    to = iso(now);

    if (period === 'today') {
      from = to;
    } else if (period === 'wtd') {
      const day = now.getDay() || 7; // Senin = 1
      const monday = new Date(now);
      monday.setDate(now.getDate() - (day - 1));
      from = iso(monday);
    } else if (period === 'mtd') {
      from = iso(new Date(now.getFullYear(), now.getMonth(), 1));
    } else if (period === 'ytd') {
      from = iso(new Date(now.getFullYear(), 0, 1));
    }

    document.getElementById('recapFrom').value = from;
    document.getElementById('recapTo').value = to;
    this.fetchAndRender(from, to);
  },

  async fetchAndRender(from, to) {
    const { data, error } = await window.sb.from('ledger_entries')
      .select('entry_type, subtotal, entry_date')
      .gte('entry_date', from)
      .lte('entry_date', to);
    if (error) return alert(error.message);

    let masuk = 0, keluar = 0;
    data.forEach(e => {
      if (e.entry_type === 'masuk') masuk += Number(e.subtotal);
      else keluar += Number(e.subtotal);
    });
    const net = masuk - keluar;
    const U = window.AppUtils;

    document.getElementById('recapResult').innerHTML = `
      <div class="card">
        <div class="muted">Periode: ${from} s/d ${to}</div>
        <div style="margin-top:8px;">
          <div>Total Masuk: <strong style="color:#1f9d55">${U.rupiah(masuk)}</strong></div>
          <div>Total Keluar: <strong style="color:#e5484d">${U.rupiah(keluar)}</strong></div>
          <div>Selisih (Net): <strong>${U.rupiah(net)}</strong></div>
          <div class="muted">${data.length} baris transaksi</div>
        </div>
      </div>
    `;
  }
};