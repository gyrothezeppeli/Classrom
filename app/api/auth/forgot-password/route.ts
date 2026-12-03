import { NextResponse } from 'next/server';

import { passwordResetService } from '@/lib/services/password-reset-service';

/** Solicita un código de recuperación sin revelar si el correo está registrado. */
export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    if (
      typeof body !== 'object' ||
      body === null ||
      !('email' in body) ||
      typeof body.email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())
    ) {
      return NextResponse.json({ error: 'Ingresa un correo válido' }, { status: 400 });
    }

    await passwordResetService.sendCode(body.email);
    return NextResponse.json({
      success: true,
      message: 'Si el correo está registrado, recibirás un código para recuperar tu contraseña.',
    });
  } catch (error) {
    console.error('Error al solicitar recuperación de contraseña:', error);
    return NextResponse.json(
      { error: 'No se pudo enviar el código de recuperación' },
      { status: 500 },
    );
  }
}
