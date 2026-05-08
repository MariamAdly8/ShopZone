import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { signToken, buildAuthCookie } from '@/lib/auth';
import { sendWelcomeEmail } from '@/lib/email';
import { validateRegistration } from '@/utils/validators';

export async function POST(request) {
  try {
    const body = await request.json();
    const { name, email, phone, password, confirmPassword, role, storeName } = body;

    // Validate input
    const { valid, errors } = validateRegistration({ name, email, phone, password, confirmPassword });
    if (!valid) {
      return NextResponse.json({ error: 'Validation failed', errors }, { status: 400 });
    }

    let assignedRole = 'customer';
    if (role === 'seller') {
      assignedRole = 'seller';
    }

    await connectDB();

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 });
    }

    // Create user
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone?.trim(),
      password,
      role: assignedRole,
      storeName: assignedRole === 'seller' ? storeName?.trim() : undefined,
    });

    // Send welcome email (non-blocking)
    sendWelcomeEmail(user).catch(console.error);

    // Sign JWT
    const token = signToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      name: user.name,
    });

    const response = NextResponse.json(
      { message: 'Account created successfully', user: user.toSafeObject() },
      { status: 201 }
    );

    response.headers.set('Set-Cookie', buildAuthCookie(token));
    return response;

  } catch (error) {
    console.error('Register error:', error);

    // Handle mongoose validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.fromEntries(
        Object.entries(error.errors).map(([k, v]) => [k, v.message])
      );
      return NextResponse.json({ error: 'Validation failed', errors }, { status: 400 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}