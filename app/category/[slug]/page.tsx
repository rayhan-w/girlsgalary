import React from 'react';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { StorefrontLayout } from '@/components/StorefrontLayout';
import { CatalogClient } from '@/components/CatalogClient';

export const dynamic = 'force-dynamic';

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

  const category = await prisma.category.findUnique({
    where: { slug },
    include: { subCategories: true }
  });

  if (!category) {
    notFound();
  }

  const matchedSub = subParam
    ? category.subCategories.find(
        (s) => s.slug === subParam || s.slug === `${category.slug}-${subParam}`
      )
    : undefined;

  return (
    <StorefrontLayout>
      <CatalogClient
        initialCategorySlug={category.slug}
        initialSubCategorySlug={matchedSub?.slug}
        categoryName={category.name}
        categoryNameBn={category.nameBn || undefined}
        categoryBanner={category.banner || undefined}
      />
    </StorefrontLayout>
  );
}
