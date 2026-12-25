import React from 'react';
import { StorefrontLayout } from '@/components/StorefrontLayout';
import { CatalogClient } from '@/components/CatalogClient';

export default async function ShopPage({
  searchParams
}: {
  searchParams: Promise<{ search?: string; category?: string; sub?: string; subcategory?: string }>;
}) {
  const { search, category, sub, subcategory } = await searchParams;
  const rawSub = sub || subcategory;
  const initialSubCategorySlug =
    rawSub && category && !rawSub.startsWith(`${category}-`)
      ? `${category}-${rawSub}`
      : rawSub;

  return (
    <StorefrontLayout>
      <CatalogClient
        initialSearch={search}
        initialCategorySlug={category}
        initialSubCategorySlug={initialSubCategorySlug}
        categoryName="All Collections"
        categoryNameBn="সকল কালেকশন"
      />
    </StorefrontLayout>
  );
}
