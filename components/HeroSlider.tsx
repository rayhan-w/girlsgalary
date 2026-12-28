'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

interface BannerItem {
  id: string;
  title: string;
  titleEn: string;
  imageUrl: string;
  mobileImageUrl: string;
  linkUrl: string;
}

// 100% Authentic Ladies Fashion Banners (Saree, Three-Piece, Kurti, Pret)
const LADIES_BANNERS: BannerItem[] = [
  {
    id: '1',
    title: 'এক্সক্লুসিভ সামার ও প্রিমিয়াম শাড়ি কালেকশন',
    titleEn: 'Exclusive Summer & Premium Saree Collection',
    imageUrl: '/images/banners/banner-ladies-1.webp',
    mobileImageUrl: '/images/banners/banner-ladies-1-mobile.webp',
    linkUrl: '/category/saree'
  },
  {
    id: '2',
    title: 'নিউ অ্যারাইভাল থ্রি পিস ও লন কালেকশন',
    titleEn: 'New Arrival Three Piece & Lawn Collection',
    imageUrl: '/images/banners/banner-ladies-2.jpg',
    mobileImageUrl: '/images/banners/banner-ladies-2-mobile.jpg',
    linkUrl: '/category/three-piece'
  },
  {
    id: '3',
    title: 'লাক্সারি ডিজাইনার কুর্তি ও এথনিক কালেকশন',
    titleEn: 'Luxury Designer Kurti & Ethnic Collection',
    imageUrl: '/images/banners/banner-ladies-3.jpg',
    mobileImageUrl: '/images/banners/banner-ladies-3-mobile.jpg',
    linkUrl: '/category/kurti'
  },
  {
    id: '4',
    title: 'ঐতিহ্যবাহী ঢাকাই জামদানি ও সিল্ক শাড়ি',
    titleEn: 'Traditional Dhakai Jamdani & Silk Saree',
    imageUrl: '/images/banners/banner-ladies-5.jpg',
    mobileImageUrl: '/images/banners/banner-ladies-5-mobile.jpg',
    linkUrl: '/category/saree'
  }
];

export const HeroSlider: React.FC = () => {
  const { language } = useLanguage();
  const [banners, setBanners] = useState<BannerItem[]>(LADIES_BANNERS);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Autoplay every 5 seconds (pauses on hover)
  useEffect(() => {
    if (banners.length <= 1 || isPaused) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [banners.length, isPaused]);

  if (!banners.length) return null;

  return (
    <section 
      className="relative w-full overflow-hidden bg-white select-none group"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* 
        Full Uncropped Responsive Banner Slider (AMIRÁ Exact Ratio)
        Desktop: aspect-[1920/650] (matches 1920x650 banner dimensions exactly with 0% cropping)
        Mobile: aspect-[420/480] (matches 420x480 mobile banner dimensions with 0% cropping)
      */}
      <div className="relative w-full aspect-[420/480] sm:aspect-[1920/650] max-h-[650px] overflow-hidden bg-zinc-100">
        {banners.map((item, index) => {
          const isActive = index === currentIndex;
          const bannerTitle = language === 'bn' ? item.title : item.titleEn;

          return (
            <div
              key={item.id}
              className={`absolute inset-0 w-full h-full transition-opacity duration-700 ease-in-out ${
                isActive ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              <Link
                href={item.linkUrl}
                className="relative block w-full h-full"
                title={bannerTitle}
              >
                {/* Desktop/Tablet Image: 100% Full Uncropped Picture */}
                <img
                  src={item.imageUrl}
                  alt={bannerTitle}
                  className="hidden sm:block w-full h-full object-cover object-center"
                  loading={index === 0 ? 'eager' : 'lazy'}
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                  decoding="async"
                />

                {/* Mobile Image: 100% Full Uncropped Mobile Banner */}
                <img
                  src={item.mobileImageUrl || item.imageUrl}
                  alt={bannerTitle}
                  className="block sm:hidden w-full h-full object-cover object-center"
                  loading={index === 0 ? 'eager' : 'lazy'}
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                  decoding="async"
                />
              </Link>
            </div>
          );
        })}

        {/* Sleek Minimalist Chevrons (Appear on hover) */}
        {banners.length > 1 && (
          <>
            <button
              onClick={(e) => {
                e.preventDefault();
                setCurrentIndex((prev) => (prev - 1 + banners.length) % banners.length);
              }}
              className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-9 sm:w-11 h-9 sm:h-11 rounded-full bg-white/85 hover:bg-white text-zinc-900 flex items-center justify-center shadow-md transition-all opacity-0 group-hover:opacity-100 z-20 active:scale-95"
              aria-label="Previous Slide"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={(e) => {
                e.preventDefault();
                setCurrentIndex((prev) => (prev + 1) % banners.length);
              }}
              className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-9 sm:w-11 h-9 sm:h-11 rounded-full bg-white/85 hover:bg-white text-zinc-900 flex items-center justify-center shadow-md transition-all opacity-0 group-hover:opacity-100 z-20 active:scale-95"
              aria-label="Next Slide"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}

        {/* Delicate AMIRÁ-Style Bottom Indicators */}
        {banners.length > 1 && (
          <div className="absolute bottom-3 sm:bottom-4 inset-x-0 z-20 flex items-center justify-center gap-2">
            {banners.map((_, idx) => (
              <button
                key={idx}
                onClick={(e) => {
                  e.preventDefault();
                  setCurrentIndex(idx);
                }}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  currentIndex === idx
                    ? 'w-7 bg-zinc-900 shadow-sm'
                    : 'w-2 bg-zinc-400/60 hover:bg-zinc-700'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
