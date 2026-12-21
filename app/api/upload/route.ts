import { NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import fs from 'fs';
import path from 'path';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'কোনো ছবি নির্বাচন করা হয়নি' }, { status: 400 });
    }

    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'শুধুমাত্র ইমেজ ফাইল (JPG, PNG, WEBP) আপলোড করা যাবে' }, { status: 400 });
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'ছবির সাইজ ১০ মেগাবাইটের কম হতে হবে' }, { status: 400 });
    }

    const ext = file.name.split('.').pop() || 'jpg';
    const baseName = file.name
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .slice(0, 40) || 'product';
    const filename = `products/${Date.now()}-${baseName}.${ext}`;

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(filename, file, {
        access: 'public',
      });
      return NextResponse.json({ success: true, url: blob.url });
    }

    // Fallback to local filesystem when running locally without Blob token
    const uploadDir = path.resolve(process.cwd(), 'public', 'uploads', 'products');
    fs.mkdirSync(uploadDir, { recursive: true });
    const localName = `${Date.now()}-${baseName}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(path.join(uploadDir, localName), buffer);

    return NextResponse.json({
      success: true,
      url: `/uploads/products/${localName}`,
    });
  } catch (error: any) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: error?.message || 'ছবি আপলোড করতে সমস্যা হয়েছে' },
      { status: 500 }
    );
  }
}
