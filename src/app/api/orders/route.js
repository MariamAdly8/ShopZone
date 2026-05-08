import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Order from '@/models/Order';
import Product from '@/models/Product';
import User from '@/models/User';
import { getAuthUser } from '@/lib/auth';
import { sendOrderConfirmationEmail } from '@/lib/email';
import { SHIPPING_COST, FREE_SHIPPING_THRESHOLD } from '@/utils/constants';

// GET /api/orders — get orders for current user, seller, or all for admin
export async function GET(request) {
  try {
    const authUser = getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '10')));
    const status = searchParams.get('status') || '';

    let filter = {};
    if (authUser.role === 'admin') {
      filter = {}; 
    } else if (authUser.role === 'seller') {
      filter = { $or: [{ user: authUser.userId }, { 'items.seller': authUser.userId }] };
    } else {
      filter = { user: authUser.userId };
    }

    if (status) filter.status = status;

    const total = await Order.countDocuments(filter);
    const orders = await Order.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return NextResponse.json({
      orders,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('Orders GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/orders — place an order
export async function POST(request) {
  try {
    await connectDB();
    const authUser = getAuthUser();
    const body = await request.json();

    const { items, shippingAddress, paymentMethod, guestEmail, paymentIntentId } = body;

    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'Order must have at least one item' }, { status: 400 });
    }

    // Verify stock and build order items
    const orderItems = [];
    let subtotal = 0;

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product || !product.isActive) {
        return NextResponse.json({ error: `Product not found: ${item.productId}` }, { status: 400 });
      }
      if (product.stock < item.quantity) {
        return NextResponse.json(
          { error: `Insufficient stock for ${product.name}` },
          { status: 400 }
        );
      }

      orderItems.push({
        product: product._id,
        seller: product.seller,
        name: product.name,
        image: product.images?.[0] || null,
        price: product.price,
        quantity: item.quantity,
      });

      subtotal += product.price * item.quantity;
    }

    const shippingCost = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_COST;
    const total = parseFloat((subtotal + shippingCost).toFixed(2));

    // Create order
    const order = await Order.create({
      user: authUser?.userId || null,
      guestEmail,
      items: orderItems,
      shippingAddress,
      paymentMethod: paymentMethod || 'cash_on_delivery',
      paymentStatus: 'pending',
      paymentIntentId,
      subtotal,
      shippingCost,
      total,
      status: 'confirmed', 
    });

    // Decrement stock
    for (const item of items) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { stock: -item.quantity },
      });
    }

    // Send email confirmation
    const emailUser = authUser
      ? await User.findById(authUser.userId)
      : { name: shippingAddress.fullName, email: guestEmail };

    if (emailUser && emailUser.email) {
      sendOrderConfirmationEmail(emailUser, order).catch(console.error);
    }

    return NextResponse.json({ order, message: 'Order placed successfully' }, { status: 201 });
  } catch (error) {
    console.error('Order create error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}