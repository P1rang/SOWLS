window.AppUtils = {
  rupiah(n) {
    return 'Rp ' + Number(n).toLocaleString('id-ID');
  },
  todayISO() {
    const d = new Date();
    return d.toISOString().slice(0, 10);
  },
  show(el) { el.classList.remove('hidden'); },
  hide(el) { el.classList.add('hidden'); },

  async compressImage(file, maxWidth = 1600, quality = 0.75) {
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