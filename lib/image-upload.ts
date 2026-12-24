/**
 * Compresses large images on the client using an HTML5 Canvas so smartphone
 * photos (>4.5MB) never hit Vercel's serverless request size limit.
 */
async function compressImageIfNeeded(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') {
    return file;
  }
  // Skip compression if already under 1.2 MB
  if (file.size <= 1.2 * 1024 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1600;
      let { width, height } = img;

      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const newName = file.name.replace(/\.[^/.]+$/, '') + '.jpg';
          resolve(new File([blob], newName, { type: 'image/jpeg' }));
        },
        'image/jpeg',
        0.85
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export async function uploadProductImage(file: File): Promise<string> {
  const readyFile = await compressImageIfNeeded(file);
  const formData = new FormData();
  formData.append('file', readyFile);

  const res = await fetch('/api/upload', {
    method: 'POST',
    body: formData,
  });

  const text = await res.text();
  let data: any = {};
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      res.status === 413
        ? 'ছবির সাইজ অনেক বড়। অনুগ্রহ করে ছোট ছবি দিন।'
        : 'ছবি আপলোড করতে সমস্যা হয়েছে'
    );
  }

  if (!res.ok || !data.url) {
    throw new Error(data.error || 'ছবি আপলোড করতে সমস্যা হয়েছে');
  }

  return data.url;
}
