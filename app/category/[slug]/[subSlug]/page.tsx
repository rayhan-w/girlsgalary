import React from 'react';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { StorefrontLayout } from '@/components/StorefrontLayout';
import { CatalogClient } from '@/components/CatalogClient';

export const dynamic = 'force-dynamic';

export default async function SubCategoryPage({
  params
}: {
  params: Promise<{ slug: string; subSlug: string }>;
}) {
  const { slug, subSlug } = await params;

  const category = await prisma.category.findUnique({
    where: { slug },
    include: { subCategories: true }
  });

  if (!category) {
    notFound();
  }

  const matchedSub = category.subCategories.find(
    (s) => s.slug === subSlug || s.slug === `${category.slug}-${subSlug}`
  );

  if (!matchedSub) {
    notFound();
  }

  return (
    <StorefrontLayout>
      <CatalogClient
        initialCategorySlug={category.slug}
        initialSubCategorySlug={matchedSub.slug}
        categoryName={category.name}
        categoryNameBn={category.nameBn || undefined}
        categoryBanner={category.banner || undefined}
      />
    </StorefrontLayout>
  );
}
