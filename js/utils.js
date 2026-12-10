window.AppUtils = {
  // Format angka ke rupiah
  rupiah(n) {
    return 'Rp ' + Number(n).toLocaleString('id-ID');
  },

  // Kompres gambar sebelum upload (max lebar 1200px, kualitas 0.7)
  compressImage(file, maxWidth = 1200, quality = 0.7) {
    return new Promise(resolve => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = e => {
        const img = new Image();
        img.src = e.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let { width, height } = img;
          if (width > maxWidth) { height = (maxWidth / width) * height; width = maxWidth; }
          canvas.width = width;
          canvas.height = height;
          canvas.getContext('2d').drawImage(img, 0, 0, width, height);
          canvas.toBlob(blob => {
            resolve(new File([blob], file.name, { type: 'image/jpeg' }));
          }, 'image/jpeg', quality);
        };
      };
    });
  }
};