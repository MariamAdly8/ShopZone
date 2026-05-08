import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Product from '@/models/Product';
import { getAuthUser } from '@/lib/auth';
import { PRODUCTS_PER_PAGE } from '@/utils/constants';

// GET /api/products — list products with search, filter, pagination
export async function GET(request) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = parseInt(searchParams.get('limit') || String(PRODUCTS_PER_PAGE));
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    const minPrice = parseFloat(searchParams.get('minPrice') || '0');
    const maxPrice = parseFloat(searchParams.get('maxPrice') || '999999');
    const sort = searchParams.get('sort') || 'createdAt_desc';
    const seller = searchParams.get('seller') || '';
    const filter = {};

    if (search) {
      filter.name = { $regex: search, $options: 'i' };
    }
    
    if (category) {
      filter.category = category;
    }
    if (minPrice > 0 || maxPrice < 999999) {
      filter.price = { $gte: minPrice, $lte: maxPrice };
    }
    
    if (seller) {
      filter.seller = seller;
    } else if (getAuthUser()?.role !== 'admin') {
      filter.isActive = true;
    }

    // Build sort
    const sortMap = {
      createdAt_desc: { createdAt: -1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      rating_desc: { 'rating.average': -1 },
      name_asc: { name: 1 },
    };
    const sortObj = sortMap[sort] || { createdAt: -1 };

    const skip = (page - 1) * limit;
    const total = await Product.countDocuments(filter);
    
    const products = await Product.find(filter)
      .populate('category', 'name slug')
      .populate('seller', 'name storeName') 
      .sort(sortObj)
      .skip(skip)
      .limit(limit)
      .lean();

    return NextResponse.json({
      products,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    console.error('Products GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/products — create product (seller/admin)
export async function POST(request) {
  try {
    const authUser = getAuthUser();
    if (!authUser || !['seller', 'admin'].includes(authUser.role)) {
      return NextResponse.json({ error: 'Forbidden: Only sellers can add products' }, { status: 403 });
    }
    const body = await request.json();
    await connectDB();

    const product = await Product.create({
      ...body,
      seller: authUser.userId,
    });

    await product.populate(['category', 'seller']);
    
    return NextResponse.json({ product, message: 'Product created successfully' }, { status: 201 });
  } catch (error) {
    console.error('Product create error:', error);

    if (error.name === 'ValidationError') {
      const errors = Object.fromEntries(
        Object.entries(error.errors).map(([k, v]) => [k, v.message])
      );
      return NextResponse.json({ error: 'Validation failed', errors }, { status: 400 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}