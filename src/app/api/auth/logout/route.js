import { NextResponse } from 'next/server';
import { buildLogoutCookie } from '@/lib/auth';

export async function POST() {
  const response = NextResponse.json({ message: 'Logged out successfully' });
  response.headers.set('Set-Cookie', buildLogoutCookie());
  return response;
}
