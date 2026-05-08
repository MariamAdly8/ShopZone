import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Product from '@/models/Product';
import Review from '@/models/Review';
import { getAuthUser } from '@/lib/auth';

// GET /api/products/[id]
export async function GET(request, { params }) {
  try {
    await connectDB();
    const authUser = getAuthUser(); 

    const product = await Product.findById(params.id)
      .populate('category', 'name slug')
      .populate('seller', 'name email storeName'); 

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    if (!product.isActive) {
      const isOwner = authUser && product.seller._id.toString() === authUser.userId;
      const isAdmin = authUser && authUser.role === 'admin';
      
      if (!isOwner && !isAdmin) {
        return NextResponse.json({ error: 'Product not found or inactive' }, { status: 404 });
      }
    }

    // Fetch reviews alongside
    const reviews = await Review.find({ product: params.id })
      .populate('user', 'name avatar')
      .sort({ createdAt: -1 })
      .limit(20);

    return NextResponse.json({ product, reviews });
  } catch (error) {
    console.error('Product GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PATCH /api/products/[id]
export async function PATCH(request, { params }) {
  try {
    const authUser = getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    const product = await Product.findById(params.id);

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Only the seller who owns it or an admin can update
    const isOwner = product.seller.toString() === authUser.userId;
    if (!isOwner && authUser.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const updated = await Product.findByIdAndUpdate(
      params.id,
      { $set: body },
      { new: true, runValidators: true }
    ).populate(['category', 'seller']);

    return NextResponse.json({ product: updated, message: 'Product updated successfully' });
  } catch (error) {
    console.error('Product PATCH error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/products/[id] — soft delete
export async function DELETE(request, { params }) {
  try {
    const authUser = getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    const product = await Product.findById(params.id);

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const isOwner = product.seller.toString() === authUser.userId;
    if (!isOwner && authUser.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await Product.findByIdAndUpdate(params.id, { isActive: false });
    return NextResponse.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Product DELETE error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}