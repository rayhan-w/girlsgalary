import React from 'react';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { StorefrontLayout } from '@/components/StorefrontLayout';
import { CatalogClient } from '@/components/CatalogClient';

export const revalidate = 60;

export default async function CategoryPage({
  params,
  searchParams
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sub?: string; subcategory?: string }>;
}) {
  const { slug } = await params;
  const { sub, subcategory } = await searchParams;
  const subParam = sub || subcategory;

  const [category, allCategories] = await Promise.all([
    prisma.category.findUnique({
      where: { slug },
      include: { subCategories: { orderBy: { order: 'asc' } } }
    }),
    prisma.category.findMany({
      where: { isHidden: false },
      include: { subCategories: { orderBy: { order: 'asc' } } },
      orderBy: { order: 'asc' }
    })
  ]);

  if (!category) {
    notFound();
  }

  const matchedSub = subParam
    ? category.subCategories.find(
        (s) => s.slug === subParam || s.slug === `${category.slug}-${subParam}`
      )
    : undefined;

  const where: any = {
    isPublished: true,
    categoryId: category.id,
    ...(matchedSub ? { subCategoryId: matchedSub.id } : {})
  };

  const [rawProducts, totalCount] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: { select: { name: true, nameBn: true, slug: true } },
        subCategory: { select: { name: true, slug: true } },
        reviews: { where: { status: 'APPROVED' }, select: { rating: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 12
    }),
    prisma.product.count({ where })
  ]);

  const initialProducts = rawProducts.map((p) => {
    const totalRatings = p.reviews.length;
    const avgRating = totalRatings > 0
      ? Number((p.reviews.reduce((acc, r) => acc + r.rating, 0) / totalRatings).toFixed(1))
      : 0;
    return {
      id: p.id,
      name: p.name,
      nameBn: p.nameBn,
      slug: p.slug,
      sku: p.sku,
      regularPrice: p.regularPrice,
      offerPrice: p.offerPrice,
      discountPercent: p.discountPercent || Math.round(((p.regularPrice - p.offerPrice) / p.regularPrice) * 100),
      coverImage: p.coverImage,
      category: p.category,
      subCategory: p.subCategory,
      totalStock: p.totalStock,
      averageRating: avgRating,
      reviewCount: totalRatings
    };
  });

  return (
    <StorefrontLayout>
      <CatalogClient
        initialCategorySlug={category.slug}
        initialSubCategorySlug={matchedSub?.slug}
        categoryName={category.name}
        categoryNameBn={category.nameBn || undefined}
        categoryBanner={category.banner || undefined}
        initialProducts={JSON.parse(JSON.stringify(initialProducts))}
        initialTotalCount={totalCount}
        initialTotalPages={Math.ceil(totalCount / 12) || 1}
        initialCategories={JSON.parse(JSON.stringify(allCategories))}
      />
    </StorefrontLayout>
  );
}
