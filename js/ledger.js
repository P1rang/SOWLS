window.AppLedger = {
  pendingFile: null,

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
    document.getElementById('unlockReportBtn')
      .addEventListener('click', () => this.unlockReport());

    document.getElementById('btnCamera')
      .addEventListener('click', () => this.handlePick('camera'));
    document.getElementById('btnGallery')
      .addEventListener('click', () => this.handlePick('gallery'));
    document.getElementById('btnClearPhoto')
      .addEventListener('click', () => this.clearPhoto());
  },

  async handlePick(source) {
    const U = window.AppUtils;
    const picked = source === 'camera'
      ? await U.pickFromCamera()
      : await U.pickFromGallery();

    if (!picked) return;

    const compressed = await U.compressImage(picked);
    this.pendingFile = compressed;
    this.showPreview(compressed);
  },

  showPreview(file) {
    const wrap = document.getElementById('previewWrap');
    const img = document.getElementById('previewImg');
    const info = document.getElementById('previewInfo');

    const url = URL.createObjectURL(file);
    img.src = url;
    img.onload = () => URL.revokeObjectURL(url);
    info.textContent = `Ukuran setelah kompresi: ${(file.size / 1024).toFixed(0)} KB`;
    wrap.classList.remove('hidden');
  },

  clearPhoto() {
    this.pendingFile = null;
    document.getElementById('previewWrap').classList.add('hidden');
    document.getElementById('previewImg').src = '';
    document.getElementById('previewInfo').textContent = '';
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
    const isAdmin = window.AppAuth.hasRole('admin');
    const isSubmitted = report.status === 'submitted';

    // Form tambah baris hanya saat draft
    document.getElementById('addEntryForm').classList.toggle('hidden', !isDraft);
    document.getElementById('entryDate').value = report.report_date;

    // Tombol submit hanya saat draft
    document.getElementById('submitReportBtn').classList.toggle('hidden', !isDraft);

    // Tombol buka kunci hanya untuk admin saat submitted
    document.getElementById('unlockReportBtn').classList.toggle('hidden', !(isAdmin && isSubmitted));

    const { data, error } = await window.sb.from('ledger_entries')
      .select('*')
      .eq('report_id', report.id)
      .order('entry_date', { ascending: true })
      .order('created_at', { ascending: true });
    if (error) return alert(error.message);

    window.AppState.entries = data;
    this.render(data, isDraft, isAdmin);
  },

  render(entries, isDraft, isAdmin) {
    const tbody = document.querySelector('#ledgerTable tbody');
    tbody.innerHTML = '';
    const U = window.AppUtils;

    if (!entries.length) {
      tbody.innerHTML = '<tr><td colspan="11" class="muted">Belum ada baris.</td></tr>';
      return;
    }

    entries.forEach(e => {
      const tr = document.createElement('tr');
      tr.className = e.entry_type;
      const isOwner = e.created_by === window.AppState.currentUser.id;
      // Hapus: draft & (pemilik atau admin/backoffice), atau submitted & admin
      const canDelete =
        (isDraft && (isOwner || window.AppAuth.hasRole('admin','backoffice'))) ||
        (!isDraft && isAdmin);

      tr.innerHTML = `
        <td>${e.entry_date}</td>
        <td>${e.description}</td>
        <td>${e.section}</td>
        <td>${e.entry_type === 'masuk' ? 'Masuk' : 'Keluar'}</td>
        <td>${e.qty}</td>
        <td>${U.rupiah(e.unit_price)}</td>
        <td class="subtotal">${U.rupiah(e.subtotal)}</td>
        <td>${U.rupiah(e.balance)}</td>
        <td>${e.receipt_url ? `<a href="${e.receipt_url}" target="_blank">📎</a>` : '-'}</td>
        <td class="muted">${e.created_by ? e.created_by.slice(0,8) : '-'}</td>
        <td>${canDelete ? `<button class="danger" data-id="${e.id}" style="padding:4px 8px;font-size:12px;">Hapus</button>` : ''}</td>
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
    const section = document.getElementById('entrySection').value;
    const qty = parseFloat(document.getElementById('entryQty').value);
    const price = parseFloat(document.getElementById('entryPrice').value);

    if (!desc || !date || !qty || !price) {
      return alert('Lengkapi tanggal, deskripsi, qty, harga.');
    }

    let receiptUrl = null;

    if (this.pendingFile) {
      const file = this.pendingFile;
      const path = `${window.AppState.currentUser.id}/${Date.now()}_${file.name}`;
      const { error: upErr } = await window.sb.storage.from('receipts').upload(path, file);
      if (upErr) return alert('Upload gagal: ' + upErr.message);
      receiptUrl = window.sb.storage.from('receipts').getPublicUrl(path).data.publicUrl;
    }

    // created_by TIDAK dikirim — database mengisinya dengan auth.uid()
    const { error } = await window.sb.from('ledger_entries').insert({
      report_id: report.id,
      entry_date: date,
      entry_type: type,
      section: section,
      description: desc,
      qty,
      unit_price: price,
      receipt_url: receiptUrl
    });

    if (error) {
      console.error('INSERT ledger error:', error);
      return alert(`Gagal: ${error.message}\nHint: ${error.hint || '-'}`);
    }

    const { error: rcErr } = await window.sb.rpc('recalc_ledger_balance', { p_report_id: report.id });
    if (rcErr) return alert('Recalc gagal: ' + rcErr.message);

    const { data: fresh } = await window.sb.from('reports').select('*').eq('id', report.id).single();
    window.AppState.activeReport = fresh;

    ['entryDesc','entryQty','entryPrice','entryTotal']
      .forEach(id => document.getElementById(id).value = '');
    document.getElementById('entryQty').value = '1';
    this.clearPhoto();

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
    if (!confirm('Submit? Setelah ini laporan terkunci dan hanya admin yang bisa membuka.')) return;
    const report = window.AppState.activeReport;

    const { data, error } = await window.sb
      .from('reports')
      .update({ status: 'submitted' })
      .eq('id', report.id)
      .select();

    if (error) {
      console.error('Submit error:', error);
      return alert('Gagal submit: ' + error.message);
    }
    if (!data || data.length === 0) {
      return alert('Gagal submit: laporan tidak ditemukan atau policy menolak.');
    }

    window.AppState.activeReport = data[0];
    await this.load();
  },

  async unlockReport() {
    if (!window.AppAuth.hasRole('admin')) {
      return alert('Hanya admin yang boleh membuka kunci.');
    }
    if (!confirm('Buka kunci laporan ini? Status akan kembali ke draft dan bisa diedit.')) return;

    const report = window.AppState.activeReport;
    const { data, error } = await window.sb
      .from('reports')
      .update({ status: 'draft' })
      .eq('id', report.id)
      .select();

    if (error) {
      console.error('Unlock error:', error);
      return alert('Gagal buka kunci: ' + error.message);
    }
    if (!data || data.length === 0) {
      return alert('Gagal buka kunci: laporan tidak ditemukan atau policy menolak.');
    }

    window.AppState.activeReport = data[0];
    await this.load();
  }
};