import { NextResponse } from 'next/server';

import { passwordResetService } from '@/lib/services/password-reset-service';

const PASSWORD_REGEX = /^(?=.*[a-zA-Z])(?=.*\d).{6,}$/;

/** Valida el código y la contraseña nueva antes de pedir el cambio al servicio. */
export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    if (
      typeof body !== 'object' ||
      body === null ||
      !('email' in body) ||
      !('code' in body) ||
      !('password' in body) ||
      !('confirmPassword' in body) ||
      typeof body.email !== 'string' ||
      typeof body.code !== 'string' ||
      typeof body.password !== 'string' ||
      typeof body.confirmPassword !== 'string'
    ) {
      return NextResponse.json({ error: 'Completa todos los campos' }, { status: 400 });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
      return NextResponse.json({ error: 'Ingresa un correo válido' }, { status: 400 });
    }
    if (!/^\d{6}$/.test(body.code)) {
      return NextResponse.json({ error: 'El código debe tener 6 dígitos' }, { status: 400 });
    }
    if (!PASSWORD_REGEX.test(body.password.trim())) {
      return NextResponse.json(
        { error: 'La contraseña debe tener mínimo 6 caracteres, con al menos 1 letra y 1 número' },
        { status: 400 },
      );
    }
    if (body.password !== body.confirmPassword) {
      return NextResponse.json({ error: 'Las contraseñas no coinciden' }, { status: 400 });
    }

    const updated = await passwordResetService.resetPassword(
      body.email,
      body.code,
      body.password,
    );
    if (!updated) {
      return NextResponse.json(
        { error: 'El código es inválido, venció o superó el límite de intentos.' },
        { status: 400 },
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error al restablecer contraseña:', error);
    return NextResponse.json(
      { error: 'No se pudo restablecer la contraseña' },
      { status: 500 },
    );
  }
}
