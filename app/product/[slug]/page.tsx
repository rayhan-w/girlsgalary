import React from 'react';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { StorefrontLayout } from '@/components/StorefrontLayout';
import ProductDetailClient from './ProductDetailClient';

export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    const products = await prisma.product.findMany({
      where: { isPublished: true },
      orderBy: [{ isBestSelling: 'desc' }, { createdAt: 'desc' }],
      take: 60,
      select: { slug: true }
    });
    return products.map((p) => ({ slug: p.slug }));
  } catch {
    return [];
  }
}

export default async function ProductPage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [product, settings] = await Promise.all([
    prisma.product.findUnique({
      where: { slug },
      include: {
        category: true,
        subCategory: true,
        brand: true,
        variants: {
          orderBy: { createdAt: 'asc' }
        },
        reviews: {
          where: { status: 'APPROVED' },
          orderBy: { createdAt: 'desc' }
        }
      }
    }),
    prisma.siteSettings.findUnique({ where: { id: 'default' } })
  ]);

  if (!product) {
    notFound();
  }

  // Related products
  const relatedProducts = await prisma.product.findMany({
    where: {
      categoryId: product.categoryId,
      id: { not: product.id },
      isPublished: true
    },
    take: 4,
    include: {
      category: { select: { name: true, nameBn: true } },
      reviews: { where: { status: 'APPROVED' }, select: { rating: true } }
    }
  });

  return (
    <StorefrontLayout>
      <ProductDetailClient
        product={JSON.parse(JSON.stringify(product))}
        relatedProducts={JSON.parse(JSON.stringify(relatedProducts))}
        settings={JSON.parse(JSON.stringify(settings))}
      />
    </StorefrontLayout>
  );
}
