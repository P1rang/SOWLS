window.AppReports = {
  init() {
    document.getElementById('openReportBtn')
      .addEventListener('click', () => this.openReport());
    document.getElementById('reportDate')
      .addEventListener('change', () => this.checkExisting());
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

    const tgl = window.AppUtils.formatTanggal(date);
    info.textContent = data
      ? `Laporan ${tgl} sudah ada (${data.status}). Klik "Buka" untuk melanjutkan.`
      : `Belum ada laporan untuk ${tgl}. Klik "Buka" untuk membuat.`;
  },

  async openReport() {
    const date = document.getElementById('reportDate').value;
    if (!date) return alert('Pilih tanggal.');

    const { data: reportId, error } = await window.sb
      .rpc('create_report_for_date', { p_date: date });
    if (error) {
      console.error('create_report_for_date error:', error);
      return alert(`Gagal membuka laporan: ${error.message}`);
    }

    const { data: report, error: fetchErr } = await window.sb
      .from('reports').select('*').eq('id', reportId).maybeSingle();

    if (fetchErr) {
      console.error('Fetch report error:', fetchErr);
      return alert(`Gagal mengambil laporan: ${fetchErr.message}`);
    }
    if (!report) {
      return alert('Laporan tidak dapat diakses.');
    }

    window.AppState.activeReport = report;
    await window.AppLedger.load();
    document.getElementById('ledgerCard').classList.remove('hidden');
  }
};