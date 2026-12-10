window.AppItems = {
  init() {
    document.getElementById('addItemBtn')
      .addEventListener('click', () => this.addItem());
    document.getElementById('closeModalBtn')
      .addEventListener('click', () => this.closeModal());
    document.getElementById('submitReportBtn')
      .addEventListener('click', () => {
        window.AppReports.submitReport(window.AppState.activeReportId);
      });

    // Hitung total otomatis
    const recalc = () => {
      const q = parseFloat(document.getElementById('itemQty').value) || 0;
      const p = parseFloat(document.getElementById('itemPrice').value) || 0;
      document.getElementById('itemTotal').value = q * p;
    };
    document.getElementById('itemQty').addEventListener('input', recalc);
    document.getElementById('itemPrice').addEventListener('input', recalc);
  },

  async openModal(reportId) {
    window.AppState.activeReportId = reportId;

    const { data, error } = await window.sb.from('reports')
      .select('*, expense_items(*)')
      .eq('id', reportId).single();
    if (error) return alert(error.message);

    const isDraft = data.status === 'draft';
    const U = window.AppUtils;
    const container = document.getElementById('editItems');

    container.innerHTML = data.expense_items.length
      ? data.expense_items.map(i => `
          <div class="item-line">
            <strong>${i.item_name}</strong> — ${i.quantity} × ${U.rupiah(i.price)}
            = <strong>${U.rupiah(i.total)}</strong>
            ${i.receipt_url ? `<br><a href="${i.receipt_url}" target="_blank">📎 Lihat Nota</a>` : ''}
            ${isDraft ? `<br><button class="danger" data-id="${i.id}"
              style="max-width:120px;margin-top:6px;">Hapus</button>` : ''}
          </div>`).join('')
      : '<p class="muted">Belum ada item.</p>';

    // Hapus item (event delegation)
    container.querySelectorAll('button.danger').forEach(btn => {
      btn.addEventListener('click', () => this.deleteItem(btn.dataset.id));
    });

    // Disable/enable form tambah
    ['itemName','itemQty','itemPrice','itemTotal','itemReceipt']
      .forEach(id => document.getElementById(id).disabled = !isDraft);
    document.getElementById('addItemBtn').disabled = !isDraft;
    document.getElementById('submitReportBtn').classList.toggle('hidden', !isDraft);

    document.getElementById('editModal').classList.remove('hidden');
  },

  closeModal() {
    document.getElementById('editModal').classList.add('hidden');
    window.AppReports.loadReports();
  },

  async addItem() {
    const name = document.getElementById('itemName').value.trim();
    const qty = parseFloat(document.getElementById('itemQty').value);
    const price = parseFloat(document.getElementById('itemPrice').value);
    if (!name || !qty || !price) return alert('Lengkapi nama, jumlah, harga.');

    const total = qty * price;
    const fileInput = document.getElementById('itemReceipt');
    let receiptUrl = null;

    if (fileInput.files.length) {
      const file = await window.AppUtils.compressImage(fileInput.files[0]);
      const path = `${window.AppState.currentUser.id}/${Date.now()}_${file.name}`;
      const { error: upErr } = await window.sb.storage.from('receipts').upload(path, file);
      if (upErr) return alert('Upload gagal: ' + upErr.message);
      receiptUrl = window.sb.storage.from('receipts').getPublicUrl(path).data.publicUrl;
    }

    const { error } = await window.sb.from('expense_items').insert({
      report_id: window.AppState.activeReportId,
      item_name: name, quantity: qty, price, total, receipt_url: receiptUrl
    });
    if (error) return alert(error.message);

    ['itemName','itemQty','itemPrice','itemTotal','itemReceipt']
      .forEach(id => document.getElementById(id).value = '');
    this.openModal(window.AppState.activeReportId);
  },

  async deleteItem(itemId) {
    if (!confirm('Hapus item ini?')) return;
    const { error } = await window.sb.from('expense_items')
      .delete().eq('id', itemId);
    if (error) return alert(error.message);
    this.openModal(window.AppState.activeReportId);
  }
};