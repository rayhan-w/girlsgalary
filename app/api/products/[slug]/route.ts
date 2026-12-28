import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    const product = await prisma.product.findUnique({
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
    });

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Increment view count asynchronously
    prisma.product.update({
      where: { id: product.id },
      data: { viewCount: { increment: 1 } }
    }).catch(() => {});

    // Related products in same category
    const relatedProducts = await prisma.product.findMany({
      where: {
        categoryId: product.categoryId,
        id: { not: product.id },
        isPublished: true
      },
      take: 4,
      select: {
        id: true,
        name: true,
        nameBn: true,
        slug: true,
        coverImage: true,
        regularPrice: true,
        offerPrice: true,
        discountPercent: true,
        totalStock: true
      }
    });

    return NextResponse.json({
      product,
      relatedProducts
    });
  } catch (error) {
    console.error('Error fetching product by slug:', error);
    return NextResponse.json({ error: 'Failed to fetch product' }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const body = await req.json();

    const existing = await prisma.product.findFirst({
      where: {
        OR: [{ slug }, { id: slug }]
      },
      include: { variants: true }
    });

    if (!existing) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const {
      name,
      nameBn,
      sku,
      description,
      descriptionBn,
      fabric,
      careInstructions,
      regularPrice,
      offerPrice,
      coverImage,
      images,
      videoUrl,
      categoryId,
      subCategoryId,
      brandId,
      isPublished,
      isFeatured,
      isNewArrival,
      isBestSelling,
      variants
    } = body;

    const regPrice = Number(regularPrice);
    const offPrice = Number(offerPrice);
    const discountPercent =
      regPrice > 0 && regPrice >= offPrice
        ? Math.round(((regPrice - offPrice) / regPrice) * 100)
        : 0;

    const hasVariantsArray = Array.isArray(variants);
    const calculatedStock = hasVariantsArray
      ? variants.reduce((acc: number, v: any) => acc + (Number(v.stock) || 0), 0)
      : existing.totalStock;

    const updatedProduct = await prisma.$transaction(async (tx) => {
      if (hasVariantsArray) {
        const incomingIds = new Set(
          variants.filter((v: any) => v.id).map((v: any) => v.id as string)
        );

        // Remove or zero-out variants that were removed in the form
        for (const oldVar of existing.variants) {
          if (!incomingIds.has(oldVar.id)) {
            try {
              await tx.productVariant.delete({ where: { id: oldVar.id } });
            } catch {
              await tx.productVariant.update({
                where: { id: oldVar.id },
                data: { stock: 0 }
              });
            }
          }
        }

        // Update existing variants or create new ones
        for (const v of variants) {
          const vData = {
            size: v.size || 'Free Size',
            colorName: v.colorName || 'Default',
            colorHex: v.colorHex || '#000000',
            sku: v.sku || null,
            stock: Number(v.stock) || 0,
            priceDiff: Number(v.priceDiff) || 0,
            image: v.image || coverImage || existing.coverImage
          };

          if (v.id && existing.variants.some((ev) => ev.id === v.id)) {
            await tx.productVariant.update({
              where: { id: v.id },
              data: vData
            });
          } else {
            await tx.productVariant.create({
              data: {
                productId: existing.id,
                ...vData
              }
            });
          }
        }
      }

      return tx.product.update({
        where: { id: existing.id },
        data: {
          name: name ?? existing.name,
          nameBn: nameBn !== undefined ? nameBn : existing.nameBn,
          sku: sku ?? existing.sku,
          description: description !== undefined ? description : existing.description,
          descriptionBn: descriptionBn !== undefined ? descriptionBn : existing.descriptionBn,
          fabric: fabric !== undefined ? fabric : existing.fabric,
          careInstructions: careInstructions !== undefined ? careInstructions : existing.careInstructions,
          regularPrice: !isNaN(regPrice) ? regPrice : existing.regularPrice,
          offerPrice: !isNaN(offPrice) ? offPrice : existing.offerPrice,
          discountPercent,
          coverImage: coverImage || (Array.isArray(images) && images[0]) || existing.coverImage,
          images:
            images !== undefined
              ? typeof images === 'string'
                ? images
                : JSON.stringify(images)
              : existing.images,
          videoUrl: videoUrl !== undefined ? videoUrl : existing.videoUrl,
          categoryId: categoryId || existing.categoryId,
          subCategoryId: subCategoryId !== undefined ? (subCategoryId || null) : existing.subCategoryId,
          brandId: brandId !== undefined ? (brandId || null) : existing.brandId,
          isPublished: isPublished !== undefined ? !!isPublished : existing.isPublished,
          isFeatured: isFeatured !== undefined ? !!isFeatured : existing.isFeatured,
          isNewArrival: isNewArrival !== undefined ? !!isNewArrival : existing.isNewArrival,
          isBestSelling: isBestSelling !== undefined ? !!isBestSelling : existing.isBestSelling,
          totalStock: calculatedStock
        },
        include: {
          category: true,
          subCategory: true,
          variants: { orderBy: { createdAt: 'asc' } }
        }
      });
    });

    revalidatePath('/', 'layout');
    return NextResponse.json({ success: true, product: updatedProduct });
  } catch (error: any) {
    console.error('Error updating product:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to update product' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    const existing = await prisma.product.findFirst({
      where: {
        OR: [{ slug }, { id: slug }]
      }
    });

    if (!existing) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const orderItemCount = await prisma.orderItem.count({
      where: { productId: existing.id }
    });

    if (orderItemCount > 0) {
      await prisma.product.update({
        where: { id: existing.id },
        data: { isPublished: false }
      });
      revalidatePath('/', 'layout');
      return NextResponse.json({
        success: true,
        archived: true,
        message: 'Product has existing orders so it was unpublished instead of permanently deleted.'
      });
    }

    await prisma.$transaction([
      prisma.stockHistory.deleteMany({ where: { productId: existing.id } }),
      prisma.review.deleteMany({ where: { productId: existing.id } }),
      prisma.productVariant.deleteMany({ where: { productId: existing.id } }),
      prisma.product.delete({ where: { id: existing.id } })
    ]);

    revalidatePath('/', 'layout');
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting product:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to delete product' },
      { status: 500 }
    );
  }
}
