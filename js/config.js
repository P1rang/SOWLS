// Ganti dengan milik proyek Anda (Settings → API)
const SUPABASE_URL = 'https://rogumvmlxxzakztbbaww.supabase.co';
const SUPABASE_KEY = 'sb_publishable_LVy-ZuZf8XmJZQbklfxDMg_U2vnjjYd';

// Client global, dipakai semua modul
window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// State global bersama
window.AppState = {
  currentUser: null,
  activeReportId: null
};