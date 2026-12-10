window.AppReports = {
  init() {
    document.getElementById('openReportBtn')
      .addEventListener('click', () => this.openReport());
    document.getElementById('reportDate')
      .addEventListener('change', () => this.checkExisting());

    document.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.tab;
        document.getElementById('tabLedger').classList.toggle('hidden', tab !== 'ledger');
        document.getElementById('tabRecap').classList.toggle('hidden', tab !== 'recap');
        if (tab === 'recap') window.AppRecap.refresh();
      });
    });
  },

  setDefaultDate() {
    const input = document.getElementById('reportDate');
    input.value = window.AppUtils.todayISO();
  },

  async checkExisting() {
    const date = document.getElementById('reportDate').value;
    const info = document.getElementById('reportInfo');
    if (!date) return;
    const { data } = await window.sb.from('reports')
      .select('id, status')
      .eq('report_date', date)
      .maybeSingle();
    info.textContent = data
      ? `Laporan tanggal ini sudah ada (${data.status}). Klik "Buka" untuk melanjutkan.`
      : 'Belum ada laporan untuk tanggal ini. Klik "Buka" untuk membuat.';
  },

  async openReport() {
    const date = document.getElementById('reportDate').value;
    if (!date) return alert('Pilih tanggal.');

    // Selalu panggil RPC — idempoten: buat baru atau kembalikan yang lama
    const { data: reportId, error } = await window.sb
      .rpc('create_report_for_date', { p_date: date });
    if (error) {
      console.error('create_report_for_date error:', error);
      return alert(`Gagal membuka laporan: ${error.message}`);
    }

    const { data: report, error: fetchErr } = await window.sb
      .from('reports').select('*').eq('id', reportId).single();
    if (fetchErr) return alert(fetchErr.message);

    window.AppState.activeReport = report;
    await window.AppLedger.load();
    document.getElementById('ledgerCard').classList.remove('hidden');
  }
};