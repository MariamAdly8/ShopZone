import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Order from '@/models/Order';
import User from '@/models/User';
import { getAuthUser } from '@/lib/auth';
import { sendOrderStatusEmail } from '@/lib/email';

// GET /api/orders/[id] — get order details
export async function GET(request, { params }) {
  try {
    const authUser = getAuthUser();
    await connectDB();

    const order = await Order.findById(params.id)
      .populate('user', 'name email')
      .populate('items.product', 'name images price');

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const guestEmail = searchParams.get('guestEmail');

    const isOwner = authUser && order.user?._id.toString() === authUser.userId;
    const isAdmin = authUser?.role === 'admin';
    const isSeller = authUser?.role === 'seller' && order.items.some(item => item.seller?.toString() === authUser.userId);
    const isGuest = !order.user && guestEmail && order.guestEmail === guestEmail;

    if (!isOwner && !isAdmin && !isSeller && !isGuest) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (authUser?.role === 'seller' && !isOwner && !isAdmin) {
      const sellerItems = order.items.filter(item => item.seller?.toString() === authUser.userId);
      return NextResponse.json({ order: { ...order.toObject(), items: sellerItems } });
    }

    return NextResponse.json({ order });
  } catch (error) {
    console.error('Order GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT /api/orders/[id] — update order status (admin & seller)
export async function PUT(request, { params }) {
  try {
    const authUser = getAuthUser();
    
    if (!authUser || (authUser.role !== 'admin' && authUser.role !== 'seller')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await connectDB();
    const { status, trackingNumber } = await request.json();

    const order = await Order.findById(params.id).populate('user', 'name email');
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    if (status) order.status = status;
    if (trackingNumber) order.trackingNumber = trackingNumber;
    
    await order.save();

    // Notify user
    if (order.user) {
      sendOrderStatusEmail(order.user, order).catch(console.error);
    }

    return NextResponse.json({ order, message: 'Order status updated' });
  } catch (error) {
    console.error('Order PUT error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}