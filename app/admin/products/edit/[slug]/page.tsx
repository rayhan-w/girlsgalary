'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Plus, Trash2, ArrowLeft, AlertCircle, Save, Upload, Loader2 } from 'lucide-react';
import { AdminLayout } from '@/components/AdminLayout';

export default function AdminEditProductPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params?.slug as string;

  const [categories, setCategories] = useState<any[]>([]);
  const [fetching, setFetching] = useState(true);

  // Product fields
  const [name, setName] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [sku, setSku] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subCategoryId, setSubCategoryId] = useState('');
  const [regularPrice, setRegularPrice] = useState('');
  const [offerPrice, setOfferPrice] = useState('');
  const [description, setDescription] = useState('');
  const [descriptionBn, setDescriptionBn] = useState('');
  const [fabric, setFabric] = useState('');
  const [careInstructions, setCareInstructions] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [image2, setImage2] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [isBestSelling, setIsBestSelling] = useState(false);

  // Dynamic Variants
  const [variants, setVariants] = useState<any[]>([]);

  const [loading, setLoading] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingExtra, setUploadingExtra] = useState(false);
  const [error, setError] = useState('');

  const handleImageUpload = async (
    file: File,
    target: 'cover' | 'extra'
  ) => {
    const setUploading = target === 'cover' ? setUploadingCover : setUploadingExtra;
    const setUrl = target === 'cover' ? setCoverImage : setImage2;
    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'ছবি আপলোড করতে সমস্যা হয়েছে');
      } else if (data.url) {
        setUrl(data.url);
      }
    } catch {
      setError('ছবি আপলোড করতে সমস্যা হয়েছে');
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    Promise.all([
      fetch('/api/categories').then((r) => r.json()),
      fetch(`/api/products/${encodeURIComponent(slug)}`).then((r) => r.json()),
    ])
      .then(([catsData, prodData]) => {
        if (Array.isArray(catsData)) {
          setCategories(catsData);
        }
        const p = prodData?.product;
        if (!p) {
          setError('পণ্যটি খুঁজে পাওয়া যায়নি');
          return;
        }

        setName(p.name || '');
        setNameBn(p.nameBn || '');
        setSku(p.sku || '');
        setCategoryId(p.categoryId || '');
        setSubCategoryId(p.subCategoryId || '');
        setRegularPrice(String(p.regularPrice ?? ''));
        setOfferPrice(String(p.offerPrice ?? ''));
        setDescription(p.description || '');
        setDescriptionBn(p.descriptionBn || '');
        setFabric(p.fabric || '');
        setCareInstructions(p.careInstructions || '');
        setCoverImage(p.coverImage || '');

        try {
          const parsedImgs = JSON.parse(p.images || '[]');
          if (Array.isArray(parsedImgs) && parsedImgs.length > 1) {
            setImage2(parsedImgs[1] || '');
          }
        } catch {
          setImage2('');
        }

        setIsPublished(p.isPublished !== false);
        setIsFeatured(!!p.isFeatured);
        setIsNewArrival(!!p.isNewArrival);
        setIsBestSelling(!!p.isBestSelling);

        if (Array.isArray(p.variants) && p.variants.length > 0) {
          setVariants(
            p.variants.map((v: any) => ({
              id: v.id,
              size: v.size || 'Free Size',
              colorName: v.colorName || 'Default',
              colorHex: v.colorHex || '#000000',
              stock: Number(v.stock) || 0,
              priceDiff: Number(v.priceDiff) || 0,
              sku: v.sku || '',
            }))
          );
        } else {
          setVariants([
            {
              size: 'Free Size',
              colorName: 'Default',
              colorHex: '#000000',
              stock: p.totalStock || 10,
              priceDiff: 0,
            },
          ]);
        }
      })
      .catch(() => {
        setError('পণ্যের তথ্য লোড করতে সমস্যা হয়েছে');
      })
      .finally(() => {
        setFetching(false);
      });
  }, [slug]);

  const handleAddVariant = () => {
    setVariants((prev) => [
      ...prev,
      { size: 'M (38)', colorName: 'Default', colorHex: '#000000', stock: 10, priceDiff: 0 },
    ]);
  };

  const handleRemoveVariant = (index: number) => {
    setVariants((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleVariantChange = (index: number, field: string, value: any) => {
    setVariants((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !regularPrice || !offerPrice || !categoryId) {
      setError('অনুগ্রহ করে পণ্যের নাম, ক্যাটাগরি ও মূল্য প্রদান করুন');
      return;
    }

    setLoading(true);
    setError('');

    const imagesList = [coverImage.trim()].filter(Boolean);
    if (image2.trim()) imagesList.push(image2.trim());

    try {
      const res = await fetch(`/api/products/${encodeURIComponent(slug)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          nameBn,
          sku,
          categoryId,
          subCategoryId: subCategoryId || null,
          regularPrice: Number(regularPrice),
          offerPrice: Number(offerPrice),
          description,
          descriptionBn,
          fabric,
          careInstructions,
          coverImage: coverImage.trim(),
          images: imagesList,
          isPublished,
          isFeatured,
          isNewArrival,
          isBestSelling,
          variants,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'পণ্য আপডেট করতে সমস্যা হয়েছে');
      } else {
        router.push('/admin/products');
      }
    } catch {
      setError('সার্ভারে সমস্যা হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  const selectedCategoryObj = categories.find((c) => c.id === categoryId);

  return (
    <AdminLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="p-2 bg-white rounded-xl border border-zinc-200 text-zinc-600 hover:text-black"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-serif font-bold text-zinc-900">
              পণ্য এডিট করুন (Edit Product)
            </h1>
            <p className="text-xs text-zinc-500">
              পণ্যের নাম, দাম, ছবি, বিবরণ ও স্টক পরিবর্তন করুন
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {fetching ? (
          <div className="bg-white p-12 rounded-2xl border border-zinc-200 text-center text-xs text-zinc-500">
            পণ্যের তথ্য লোড হচ্ছে...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6 text-xs">
            {/* Card 1: Basic Info */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-zinc-200 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-zinc-900 border-b pb-2">
                সাধারণ বিবরণ (Basic Details)
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-zinc-800 mb-1">পণ্যের নাম (English) *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full p-2.5 bg-zinc-50 border border-zinc-300 rounded-lg outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-zinc-800 mb-1">পণ্যের নাম (বাংলা)</label>
                  <input
                    type="text"
                    value={nameBn}
                    onChange={(e) => setNameBn(e.target.value)}
                    className="w-full p-2.5 bg-zinc-50 border border-zinc-300 rounded-lg outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-zinc-800 mb-1">SKU কোড</label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full p-2.5 bg-zinc-50 border border-zinc-300 rounded-lg font-mono outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-zinc-800 mb-1">ক্যাটাগরি *</label>
                  <select
                    value={categoryId}
                    onChange={(e) => {
                      setCategoryId(e.target.value);
                      setSubCategoryId('');
                    }}
                    className="w-full p-2.5 bg-zinc-50 border border-zinc-300 rounded-lg outline-none cursor-pointer"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameBn || c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-zinc-800 mb-1">সাব-ক্যাটাগরি</label>
                  <select
                    value={subCategoryId}
                    onChange={(e) => setSubCategoryId(e.target.value)}
                    className="w-full p-2.5 bg-zinc-50 border border-zinc-300 rounded-lg outline-none cursor-pointer"
                  >
                    <option value="">নির্বাচন করুন (ঐচ্ছিক)</option>
                    {selectedCategoryObj?.subCategories?.map((s: any) => (
                      <option key={s.id} value={s.id}>
                        {s.nameBn || s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-zinc-800 mb-1">নিয়মিত মূল্য (Regular Price ৳) *</label>
                  <input
                    type="number"
                    required
                    value={regularPrice}
                    onChange={(e) => setRegularPrice(e.target.value)}
                    className="w-full p-2.5 bg-zinc-50 border border-zinc-300 rounded-lg font-mono outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-zinc-800 mb-1">অফার মূল্য (Offer Price ৳) *</label>
                  <input
                    type="number"
                    required
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(e.target.value)}
                    className="w-full p-2.5 bg-zinc-50 border border-zinc-300 rounded-lg font-mono outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-zinc-800 mb-1">বর্ণনা (Description - English)</label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full p-2.5 bg-zinc-50 border border-zinc-300 rounded-lg outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-zinc-800 mb-1">বর্ণনা (বাংলা)</label>
                  <textarea
                    rows={3}
                    value={descriptionBn}
                    onChange={(e) => setDescriptionBn(e.target.value)}
                    className="w-full p-2.5 bg-zinc-50 border border-zinc-300 rounded-lg outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-zinc-800 mb-1">ফেব্রিক / উপাদান (Fabric)</label>
                  <input
                    type="text"
                    value={fabric}
                    onChange={(e) => setFabric(e.target.value)}
                    className="w-full p-2.5 bg-zinc-50 border border-zinc-300 rounded-lg outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-zinc-800 mb-1">ধোয়ার যত্ন (Care Note)</label>
                  <input
                    type="text"
                    value={careInstructions}
                    onChange={(e) => setCareInstructions(e.target.value)}
                    className="w-full p-2.5 bg-zinc-50 border border-zinc-300 rounded-lg outline-none"
                  />
                </div>
              </div>

              {/* Photo links & Device Upload */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block font-bold text-zinc-800">মূল কভার ছবি (Cover Photo) *</label>
                  <div className="flex items-center gap-2">
                    {coverImage && (
                      <img
                        src={coverImage}
                        alt="preview"
                        className="w-10 h-12 object-cover rounded border shrink-0"
                      />
                    )}
                    <input
                      type="text"
                      required
                      value={coverImage}
                      onChange={(e) => setCoverImage(e.target.value)}
                      placeholder="/images/products/... অথবা https://..."
                      className="w-full p-2.5 bg-zinc-50 border border-zinc-300 rounded-lg outline-none font-mono"
                    />
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-black text-[#D4AF37] font-bold rounded-lg cursor-pointer transition">
                    {uploadingCover ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                    <span>{uploadingCover ? 'আপলোড হচ্ছে...' : 'ডিভাইস থেকে নতুন ছবি আপলোড'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingCover}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageUpload(file, 'cover');
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                <div className="space-y-2">
                  <label className="block font-bold text-zinc-800">অতিরিক্ত ছবি (Photo 2 - ঐচ্ছিক)</label>
                  <div className="flex items-center gap-2">
                    {image2 && (
                      <img
                        src={image2}
                        alt="extra preview"
                        className="w-10 h-12 object-cover rounded border shrink-0"
                      />
                    )}
                    <input
                      type="text"
                      value={image2}
                      onChange={(e) => setImage2(e.target.value)}
                      placeholder="https://... (ঐচ্ছিক)"
                      className="w-full p-2.5 bg-zinc-50 border border-zinc-300 rounded-lg outline-none font-mono"
                    />
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 font-bold rounded-lg cursor-pointer border border-zinc-300 transition">
                    {uploadingExtra ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                    <span>{uploadingExtra ? 'আপলোড হচ্ছে...' : 'ডিভাইস থেকে ছবি আপলোড'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingExtra}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageUpload(file, 'extra');
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Display Badges */}
              <div className="pt-2 flex flex-wrap gap-4 border-t">
                <label className="flex items-center gap-2 cursor-pointer font-medium text-zinc-800">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="w-4 h-4 accent-[#D4AF37]"
                  />
                  <span>পাবলিশড (সাইটে দেখাবে)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer font-medium text-zinc-800">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="w-4 h-4 accent-[#D4AF37]"
                  />
                  <span>Featured (ফিচার্ড)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer font-medium text-zinc-800">
                  <input
                    type="checkbox"
                    checked={isNewArrival}
                    onChange={(e) => setIsNewArrival(e.target.checked)}
                    className="w-4 h-4 accent-[#D4AF37]"
                  />
                  <span>New Arrival (নতুন কালেকশন)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer font-medium text-zinc-800">
                  <input
                    type="checkbox"
                    checked={isBestSelling}
                    onChange={(e) => setIsBestSelling(e.target.checked)}
                    className="w-4 h-4 accent-[#D4AF37]"
                  />
                  <span>Best Selling (বেস্ট সেলিং)</span>
                </label>
              </div>
            </div>

            {/* Card 2: Variants */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-zinc-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b pb-2">
                <div>
                  <h2 className="text-sm font-bold text-zinc-900">
                    সাইজ, কালার ও ভ্যারিয়েন্ট স্টক (Sizes & Colors)
                  </h2>
                  <p className="text-[11px] text-zinc-500">
                    প্রতিটি সাইজ ও কালার কম্বিনেশনের আলাদা স্টক পরিবর্তন করুন
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleAddVariant}
                  className="px-3 py-1.5 bg-black text-[#D4AF37] font-bold rounded-lg flex items-center gap-1"
                >
                  <Plus size={14} />
                  <span>+ ভ্যারিয়েন্ট যোগ</span>
                </button>
              </div>

              <div className="space-y-3">
                {variants.map((v, idx) => (
                  <div
                    key={v.id || idx}
                    className="p-3 bg-zinc-50 rounded-xl border border-zinc-200 grid grid-cols-1 sm:grid-cols-5 gap-2 items-center"
                  >
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-600 mb-0.5">সাইজ (Size)</label>
                      <input
                        type="text"
                        value={v.size}
                        onChange={(e) => handleVariantChange(idx, 'size', e.target.value)}
                        className="w-full p-2 bg-white border border-zinc-300 rounded font-medium outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-zinc-600 mb-0.5">কালার নাম (Color)</label>
                      <input
                        type="text"
                        value={v.colorName}
                        onChange={(e) => handleVariantChange(idx, 'colorName', e.target.value)}
                        className="w-full p-2 bg-white border border-zinc-300 rounded font-medium outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-zinc-600 mb-0.5">কালার সোয়াচ (Hex)</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={v.colorHex || '#000000'}
                          onChange={(e) => handleVariantChange(idx, 'colorHex', e.target.value)}
                          className="w-7 h-7 p-0.5 rounded border border-zinc-300 cursor-pointer"
                        />
                        <input
                          type="text"
                          value={v.colorHex || '#000000'}
                          onChange={(e) => handleVariantChange(idx, 'colorHex', e.target.value)}
                          className="w-full p-2 bg-white border border-zinc-300 rounded font-mono text-[11px]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-zinc-600 mb-0.5">স্টক পরিমাণ (Stock)</label>
                      <input
                        type="number"
                        value={v.stock}
                        onChange={(e) => handleVariantChange(idx, 'stock', Number(e.target.value))}
                        className="w-full p-2 bg-white border border-zinc-300 rounded font-bold font-mono outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-2 pt-3 sm:pt-0">
                      <button
                        type="button"
                        disabled={variants.length <= 1}
                        onClick={() => handleRemoveVariant(idx)}
                        className="p-2 text-zinc-400 hover:text-rose-600 rounded border hover:bg-white disabled:opacity-30"
                        title="মুছুন"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => router.back()}
                className="px-5 py-2.5 bg-zinc-200 text-zinc-800 font-bold rounded-xl"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2.5 bg-[#D4AF37] hover:bg-[#b89528] text-black font-extrabold rounded-xl shadow-lg disabled:opacity-50 flex items-center gap-2"
              >
                <Save size={16} />
                <span>{loading ? 'আপডেট হচ্ছে...' : 'পরিবর্তন সেভ করুন (Save Changes)'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </AdminLayout>
  );
}
