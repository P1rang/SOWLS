window.AppUtils = {
  rupiah(n) {
    return 'Rp ' + Number(n).toLocaleString('id-ID');
  },

  nowJakarta() {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      hour12: false
    });
    const parts = fmt.formatToParts(new Date());
    const get = (t) => parts.find(p => p.type === t)?.value;
    return {
      year: get('year'),
      month: get('month'),
      day: get('day'),
      hour: get('hour'),
      minute: get('minute'),
      second: get('second')
    };
  },

  todayISO() {
    const j = this.nowJakarta();
    return `${j.year}-${j.month}-${j.day}`;
  },

  // Format YYYY-MM-DD menjadi dd-mmm-yyyy, mis. 11-Dec-2026
  formatTanggal(iso) {
    if (!iso) return '-';
    const s = String(iso).slice(0, 10);
    const [y, m, d] = s.split('-');
    if (!y || !m || !d) return iso;
    const bulan = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
    const idx = Number(m) - 1;
    return `${d}-${bulan[idx] || m}-${y}`;
  },

  show(el) { el.classList.remove('hidden'); },
  hide(el) { el.classList.add('hidden'); },

  async compressImage(file, maxWidth = 1000, quality = 0.55) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (e) => {
        const img = new Image();
        img.src = e.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let { width, height } = img;

          if (width > maxWidth) {
            height = Math.round((maxWidth / width) * height);
            width = maxWidth;
          }
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);
          this.sharpen(ctx, width, height);

          canvas.toBlob((blob) => {
            const outName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
            resolve(new File([blob], outName, { type: 'image/jpeg' }));
          }, 'image/jpeg', quality);
        };
      };
    });
  },

  sharpen(ctx, w, h) {
    try {
      const imgData = ctx.getImageData(0, 0, w, h);
      const src = imgData.data;
      const dst = new Uint8ClampedArray(src.length);
      const k = [0, -1, 0, -1, 5, -1, 0, -1, 0];
      const side = 3;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          for (let c = 0; c < 3; c++) {
            let sum = 0;
            for (let ky = 0; ky < side; ky++) {
              for (let kx = 0; kx < side; kx++) {
                const px = Math.min(w - 1, Math.max(0, x + kx - 1));
                const py = Math.min(h - 1, Math.max(0, y + ky - 1));
                const idx = (py * w + px) * 4 + c;
                sum += src[idx] * k[ky * side + kx];
              }
            }
            const outIdx = (y * w + x) * 4 + c;
            dst[outIdx] = Math.min(255, Math.max(0, sum));
          }
          const aIdx = (y * w + x) * 4 + 3;
          dst[aIdx] = src[aIdx];
        }
      }
      imgData.data.set(dst);
      ctx.putImageData(imgData, 0, 0);
    } catch (err) {
      console.warn('Sharpening dilewati:', err);
    }
  },

  async loadJsPDF() {
    if (window.jspdf && window.jspdf.jsPDF) return window.jspdf.jsPDF;
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js';
      s.onload = () => resolve(window.jspdf.jsPDF);
      s.onerror = reject;
      document.head.appendChild(s);
    });
  },

  async imageToPdf(jpegFile) {
    const jsPDF = await this.loadJsPDF();

    const dataUrl = await new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.readAsDataURL(jpegFile);
    });

    const img = await new Promise((resolve) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.src = dataUrl;
    });

    const pageW = 148;
    const pageH = Math.round((img.height / img.width) * pageW);

    const pdf = new jsPDF({
      orientation: pageH > pageW ? 'portrait' : 'landscape',
      unit: 'mm',
      format: [pageW, pageH]
    });

    pdf.addImage(dataUrl, 'JPEG', 0, 0, pageW, pageH, undefined, 'FAST');

    const blob = pdf.output('blob');
    const outName = jpegFile.name.replace(/\.[^.]+$/, '') + '.pdf';
    return new File([blob], outName, { type: 'application/pdf' });
  },

  async compressAndConvertToPdf(file) {
    const jpeg = await this.compressImage(file);
    const pdf = await this.imageToPdf(jpeg);
    return { jpeg, pdf };
  },

  pickFromCamera() {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.capture = 'environment';
      input.style.display = 'none';
      document.body.appendChild(input);
      input.addEventListener('change', () => {
        const file = input.files[0] || null;
        document.body.removeChild(input);
        resolve(file);
      });
      input.click();
    });
  },

  pickFromGallery() {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.style.display = 'none';
      document.body.appendChild(input);
      input.addEventListener('change', () => {
        const file = input.files[0] || null;
        document.body.removeChild(input);
        resolve(file);
      });
      input.click();
    });
  }
};