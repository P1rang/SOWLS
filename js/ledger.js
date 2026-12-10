window.AppLedger = {
  init() {
    const qty = document.getElementById('entryQty');
    const price = document.getElementById('entryPrice');
    const total = document.getElementById('entryTotal');
    const recalc = () => {
      const q = parseFloat(qty.value) || 0;
      const p = parseFloat(price.value) || 0;
      total.value = q * p;
    };
    qty.addEventListener('input', recalc);
    price.addEventListener('input', recalc);

    document.getElementById('addEntryBtn')
      .addEventListener('click', () => this.addEntry());
    document.getElementById('submitReportBtn')
      .addEventListener('click', () => this.submitReport());
  },

  async load() {
    const report = window.AppState.activeReport;
    if (!report) return;

    document.getElementById('ledgerDate').textContent = report.report_date;
    document.getElementById('ledgerStatus').textContent =
      report.status === 'draft' ? 'Draft — bisa diedit' : 'Submitted — terkunci';
    document.getElementById('openingBal').textContent = window.AppUtils.rupiah(report.opening_balance);
    document.getElementById('closingBal').textContent = window.AppUtils.rupiah(report.closing_balance);

    const isDraft = report.status === 'draft';
    document.getElementById('addEntryForm').classList.toggle('hidden', !isDraft);
    document.getElementById('submitReportBtn').classList.toggle('hidden', !isDraft);

    // Default form
    document.getElementById('entryDate').value = report.report_date;

    const { data, error } = await window.sb.from('ledger_entries')
      .select('*')
      .eq('report_id', report.id)
      .order('entry_date', { ascending: true })
      .order('created_at', { ascending: true });
    if (error) return alert(error.message);

    window.AppState.entries = data;
    this.render(data, isDraft);
  },

  render(entries, isDraft) {
    const tbody = document.querySelector('#ledgerTable tbody');
    tbody.innerHTML = '';
    const U = window.AppUtils;

    if (!entries.length) {
      tbody.innerHTML = '<tr><td colspan="9" class="muted">Belum ada baris.</td></tr>';
      return;
    }

    entries.forEach(e => {
      const tr = document.createElement('tr');
      tr.className = e.entry_type;
      tr.innerHTML = `
        <td>${e.entry_date}</td>
        <td>${e.description}</td>
        <td>${e.entry_type === 'masuk' ? 'Masuk' : 'Keluar'}</td>
        <td>${e.qty}</td>
        <td>${U.rupiah(e.unit_price)}</td>
        <td class="subtotal">${U.rupiah(e.subtotal)}</td>
        <td>${U.rupiah(e.balance)}</td>
        <td>${e.receipt_url ? `<a href="${e.receipt_url}" target="_blank">📎</a>` : '-'}</td>
        <td>${isDraft ? `<button class="danger" data-id="${e.id}" style="padding:4px 8px;font-size:12px;">Hapus</button>` : ''}</td>
      `;
      tbody.appendChild(tr);
    });

    tbody.querySelectorAll('button.danger').forEach(btn => {
      btn.addEventListener('click', () => this.deleteEntry(btn.dataset.id));
    });
  },

  async addEntry() {
    const report = window.AppState.activeReport;
    const desc = document.getElementById('entryDesc').value.trim();
    const date = document.getElementById('entryDate').value;
    const type = document.getElementById('entryType').value;
    const qty = parseFloat(document.getElementById('entryQty').value);
    const price = parseFloat(document.getElementById('entryPrice').value);

    if (!desc || !date || !qty || !price) {
      return alert('Lengkapi tanggal, deskripsi, qty, harga.');
    }

    const fileInput = document.getElementById('entryReceipt');
    let receiptUrl = null;

    if (fileInput.files.length) {
      const file = await window.AppUtils.compressImage(fileInput.files[0]);
      const path = `${window.AppState.currentUser.id}/${Date.now()}_${file.name}`;
      const { error: upErr } = await window.sb.storage.from('receipts').upload(path, file);
      if (upErr) return alert('Upload gagal: ' + upErr.message);
      receiptUrl = window.sb.storage.from('receipts').getPublicUrl(path).data.publicUrl;
    }

    const { error } = await window.sb.from('ledger_entries').insert({
      report_id: report.id,
      entry_date: date,
      entry_type: type,
      description: desc,
      qty, unit_price: price,
      receipt_url: receiptUrl
    });
    if (error) return alert(error.message);

    // Hitung ulang balance di database
    const { error: rcErr } = await window.sb.rpc('recalc_ledger_balance', { p_report_id: report.id });
    if (rcErr) return alert('Recalc gagal: ' + rcErr.message);

    // Refresh report (opening/closing)
    const { data: fresh } = await window.sb.from('reports').select('*').eq('id', report.id).single();
    window.AppState.activeReport = fresh;

    // Reset form
    ['entryDesc','entryQty','entryPrice','entryTotal','entryReceipt']
      .forEach(id => document.getElementById(id).value = '');
    document.getElementById('entryQty').value = '1';

    await this.load();
  },

  async deleteEntry(id) {
    if (!confirm('Hapus baris ini?')) return;
    const report = window.AppState.activeReport;
    const { error } = await window.sb.from('ledger_entries').delete().eq('id', id);
    if (error) return alert(error.message);

    const { error: rcErr } = await window.sb.rpc('recalc_ledger_balance', { p_report_id: report.id });
    if (rcErr) return alert('Recalc gagal: ' + rcErr.message);

    const { data: fresh } = await window.sb.from('reports').select('*').eq('id', report.id).single();
    window.AppState.activeReport = fresh;
    await this.load();
  },

  async submitReport() {
    if (!confirm('Submit? Setelah ini laporan terkunci.')) return;
    const report = window.AppState.activeReport;
    const { error } = await window.sb.from('reports')
      .update({ status: 'submitted' })
      .eq('id', report.id);
    if (error) return alert(error.message);
    const { data: fresh } = await window.sb.from('reports').select('*').eq('id', report.id).single();
    window.AppState.activeReport = fresh;
    await this.load();
  }
};