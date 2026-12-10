window.AppReports = {
  init() {
    document.getElementById('createReportBtn')
      .addEventListener('click', () => this.createReport());
  },

  async createReport() {
    const date = document.getElementById('reportDate').value;
    if (!date) return alert('Pilih tanggal dulu.');

    const { data, error } = await window.sb.from('reports').insert({
      user_id: window.AppState.currentUser.id,
      report_date: date,
      status: 'draft'
    }).select().single();

    if (error) return alert(error.message);
    await this.loadReports();
    window.AppItems.openModal(data.id);
  },

  async loadReports() {
    const { data, error } = await window.sb.from('reports')
      .select('*, expense_items(*)')
      .order('created_at', { ascending: false });

    if (error) return alert(error.message);

    const list = document.getElementById('reportList');
    list.innerHTML = '';

    if (!data.length) {
      list.innerHTML = '<div class="card muted">Belum ada laporan.</div>';
      return;
    }

    const U = window.AppUtils;
    data.forEach(r => {
      const card = document.createElement('div');
      card.className = 'card';
      const badge = r.status === 'draft'
        ? '<span class="badge-draft">[draft]</span>'
        : '<span class="badge-submitted">[submitted]</span>';
      const total = (r.expense_items || []).reduce((s, i) => s + Number(i.total), 0);

      card.innerHTML = `
        <strong>${r.report_date}</strong> ${badge}
        <div class="muted">${r.expense_items?.length || 0} item · ${U.rupiah(total)}</div>
        <div style="margin-top:8px;">
          ${r.status === 'draft'
            ? `<button>Edit</button>`
            : `<button class="ghost">Lihat</button>`}
        </div>
      `;
      card.querySelector('button')
        .addEventListener('click', () => window.AppItems.openModal(r.id));
      list.appendChild(card);
    });
  },

  async submitReport(reportId) {
    if (!confirm('Submit? Setelah ini laporan terkunci.')) return;
    const { error } = await window.sb.from('reports')
      .update({ status: 'submitted' })
      .eq('id', reportId);
    if (error) return alert(error.message);
    window.AppItems.closeModal();
  }
};