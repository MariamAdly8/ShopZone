import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { getAuthUser } from '@/lib/auth';
// GET /api/wishlist
export async function GET() {
  try {
    const authUser = getAuthUser();
    if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await connectDB();
    const user = await User.findById(authUser.userId).populate({
      path: 'wishlist',
      match: { isActive: true }, 
      select: 'name price images rating category',
      populate: { path: 'category', select: 'name' },
    });

    return NextResponse.json({ wishlist: user?.wishlist || [] });
  } catch (error) {
    console.error('Wishlist GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/wishlist — toggle product in wishlist
export async function POST(request) {
  try {
    const authUser = getAuthUser();
    if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { productId } = await request.json();
    if (!productId) {
      return NextResponse.json({ error: 'Product ID is required' }, { status: 400 });
    }

    await connectDB();

    const user = await User.findById(authUser.userId);
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const inWishlist = user.wishlist.some(id => id.toString() === productId);
    let action;

    if (inWishlist) {
      user.wishlist.pull(productId); 
      action = 'removed';
    } else {
      user.wishlist.addToSet(productId);
      action = 'added';
    }

    await user.save();
    return NextResponse.json({ action, wishlist: user.wishlist, message: `Product ${action} successfully` });
  } catch (error) {
    console.error('Wishlist POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}