import { NextResponse } from 'next/server';

import { emailVerificationService } from '@/lib/services/email-verification-service';

/** Acepta correo y código; la activación del usuario queda a cargo del servicio. */
export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    if (
      typeof body !== 'object' ||
      body === null ||
      !('email' in body) ||
      !('code' in body) ||
      typeof body.email !== 'string' ||
      typeof body.code !== 'string'
    ) {
      return NextResponse.json(
        { error: 'Ingresa el correo y el código de verificación' },
        { status: 400 },
      );
    }

    const verified = await emailVerificationService.verifyCode(body.email, body.code);
    if (!verified) {
      return NextResponse.json(
        { error: 'El código es inválido o venció. Solicita uno nuevo e inténtalo otra vez.' },
        { status: 400 },
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error al verificar el código del correo:', error);
    return NextResponse.json(
      { error: 'No se pudo completar la verificación del correo' },
      { status: 500 },
    );
  }
}
