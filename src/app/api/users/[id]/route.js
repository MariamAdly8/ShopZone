import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { getAuthUser } from '@/lib/auth';

// PATCH /api/users/[id] — admin: change role, restore/delete
export async function PATCH(request, { params }) {
  try {
    const authUser = getAuthUser();
    if (!authUser || authUser.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (params.id === authUser.userId) {
      return NextResponse.json({ error: 'Cannot modify your own account' }, { status: 400 });
    }

    await connectDB();
    const allowedFields = ['role', 'isDeleted'];
    const body = await request.json();
    const updates = {};

    for (const field of allowedFields) {
      if (body[field] !== undefined) updates[field] = body[field];
    }

    const user = await User.findByIdAndUpdate(
      params.id, 
      { $set: updates }, 
      { new: true, runValidators: true }
    );
    
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    return NextResponse.json({ user: user.toSafeObject(), message: 'User updated successfully' });
  } catch (error) {
    console.error('User PATCH error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/users/[id] — soft delete (admin)
export async function DELETE(request, { params }) {
  try {
    const authUser = getAuthUser();
    if (!authUser || authUser.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (params.id === authUser.userId) {
      return NextResponse.json({ error: 'Cannot delete your own account' }, { status: 400 });
    }

    await connectDB();
    const user = await User.findByIdAndUpdate(params.id, { isDeleted: true });
    
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'User account deactivated (soft deleted)' });
  } catch (error) {
    console.error('User DELETE error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}