import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Review from '@/models/Review';
import { getAuthUser } from '@/lib/auth';

// GET /api/reviews?product=...
export async function GET(request) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('product');

    const filter = productId ? { product: productId } : {};
    const reviews = await Review.find(filter)
      .populate('user', 'name avatar')
      .sort({ createdAt: -1 });

    return NextResponse.json({ reviews });
  } catch (error) {
    console.error('Reviews GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/reviews
export async function POST(request) {
  try {
    const authUser = getAuthUser();
    if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { productId, rating, title, body } = await request.json();

    if (!productId || !rating) {
      return NextResponse.json({ error: 'Product and rating are required' }, { status: 400 });
    }

    await connectDB();
    const review = await Review.create({
      product: productId,
      user: authUser.userId,
      rating: Number(rating),
      title: title?.trim() || '',
      body,
    });

    await review.populate('user', 'name avatar');
    return NextResponse.json({ review, message: 'Review submitted successfully' }, { status: 201 });
  } catch (error) {
    if (error.code === 11000) {
      return NextResponse.json({ error: 'You have already reviewed this product' }, { status: 409 });
    }
    console.error('Review POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}