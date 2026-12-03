// app/page.tsx
"use client";

import React, { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { sileo } from 'sileo';
import { User, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { AuthForm, type AuthFormData, type AuthFormErrors, type AuthFormField, type UserRole } from '@/lib/auth/AuthForm';
import { AuthService } from '@/lib/auth/AuthService';
import { RememberedEmailStore } from '@/lib/auth/RememberedEmailStore';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          callback?: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
          theme?: 'light' | 'dark' | 'auto';
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

type ErroresForm = AuthFormErrors;
const authService = new AuthService();
const rememberedEmailStore = new RememberedEmailStore();
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';

/**
 * Pantalla principal de acceso: gestiona login, registro, verificación del correo
 * y recuperación de contraseña. Cada envío llama a AuthService; el servidor
 * confirma los datos y esta página muestra el siguiente paso según la respuesta.
 */
const AuthPage: React.FC = () => {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [userRole, setUserRole] = useState<UserRole>('teacher');
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loginExitoso, setLoginExitoso] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [verificationError, setVerificationError] = useState('');
  const [passwordResetMode, setPasswordResetMode] = useState(false);
  const [passwordResetCodeSent, setPasswordResetCodeSent] = useState(false);
  const [passwordResetCode, setPasswordResetCode] = useState('');
  const [passwordResetError, setPasswordResetError] = useState('');
  const [errores, setErrores] = useState<ErroresForm>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showCodigo, setShowCodigo] = useState(false);

  // Estados y refs para Cloudflare Turnstile
  const [turnstileToken, setTurnstileToken] = useState('');
  const [captchaError, setCaptchaError] = useState(
    TURNSTILE_SITE_KEY ? '' : 'Falta configurar NEXT_PUBLIC_TURNSTILE_SITE_KEY.',
  );
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);

  const rememberedEmail = useSyncExternalStore(
    rememberedEmailStore.subscribe,
    rememberedEmailStore.getSnapshot,
    rememberedEmailStore.getServerSnapshot
  );
  const [rememberMe, setRememberMe] = useState<boolean | null>(null);
  const [emailEdited, setEmailEdited] = useState(false);
  const [formData, setFormData] = useState<AuthFormData>(() => AuthForm.createEmptyData());
  const emailActual = emailEdited ? formData.email : rememberedEmail || formData.email;
  const datosFormulario: AuthFormData = { ...formData, email: emailActual };

  const resetTurnstile = () => {
    setTurnstileToken('');
    setCaptchaError('');
    if (window.turnstile && turnstileWidgetIdRef.current) {
      try {
        window.turnstile.reset(turnstileWidgetIdRef.current);
      } catch {
        // Ignorar si el widget aún no está montado
      }
    }
  };

  useEffect(() => {
    if (loginExitoso && session?.user) {
      const role = session.user.role;
      if (role === 'DOCENTE') router.push('/editar');
      else if (role === 'ADMIN' || role === 'COORDINACION') router.push('/control_estudios');
      else router.push('/dashboard/estudiante');
    }
  }, [loginExitoso, session, router]);

  useEffect(() => {
    if (status === 'authenticated' && session?.user && !loginExitoso) {
      const role = session.user.role;
      if (role === 'DOCENTE') router.push('/editar');
      else if (role === 'ADMIN' || role === 'COORDINACION') router.push('/control_estudios');
      else router.push('/dashboard/estudiante');
    }
  }, [status, session, router, loginExitoso]);

 useEffect(() => {
    const verificationStatus = new URLSearchParams(window.location.search)
      .get('emailVerification');
    if (!verificationStatus) return;

    if (verificationStatus === 'success') {
      sileo.success({
        title: 'Correo confirmado',
        description: 'Tu correo fue verificado. Ya puedes iniciar sesión.',
      });
    } else {
      sileo.error({
        title: 'Enlace inválido o vencido',
        description: 'Vuelve a registrarte con el mismo correo para solicitar otro enlace.',
      });
    }

    router.replace('/');
  }, [router]);

  // Cargar e inicializar el widget de Cloudflare Turnstile
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) {
      return;
    }

    const renderWidget = () => {
      if (!turnstileContainerRef.current || !window.turnstile) return;

      if (turnstileWidgetIdRef.current) {
        try {
          window.turnstile.remove(turnstileWidgetIdRef.current);
        } catch {
          // Ignorar si ya fue removido
        }
        turnstileWidgetIdRef.current = null;
      }

      turnstileWidgetIdRef.current = window.turnstile.render(turnstileContainerRef.current, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: 'dark',
        callback: (token: string) => {
          setTurnstileToken(token);
          setCaptchaError('');
        },
        'expired-callback': () => {
          setTurnstileToken('');
          setCaptchaError('La verificación expiró. Vuelve a completarla.');
        },
        'error-callback': () => {
          setTurnstileToken('');
          setCaptchaError('No se pudo cargar Cloudflare Turnstile. Intenta de nuevo.');
        },
      });
    };

    const existingScript = document.querySelector(
      'script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]'
    ) as HTMLScriptElement | null;

    if (window.turnstile) {
      renderWidget();
    } else if (existingScript) {
      existingScript.addEventListener('load', renderWidget);
    } else {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.addEventListener('load', renderWidget);
      document.body.appendChild(script);
    }

    return () => {
      if (existingScript) {
        existingScript.removeEventListener('load', renderWidget);
      }
      if (window.turnstile && turnstileWidgetIdRef.current) {
        try {
          window.turnstile.remove(turnstileWidgetIdRef.current);
        } catch {
          // Ignorar al desmontar
        }
        turnstileWidgetIdRef.current = null;
      }
    };
  }, [isLogin, verificationPending, passwordResetMode]);

  const authForm = new AuthForm(datosFormulario, userRole, isLogin);
  const requiereCodigo = authForm.requiresAccessCode;

  const validarCampo = (campo: AuthFormField, valor: string): string | undefined => {
    const data: AuthFormData = { ...formData, [campo]: valor };
    return new AuthForm(data, userRole, isLogin).validateField(campo);
  };

  const validarFormulario = (): ErroresForm => {
    return new AuthForm(datosFormulario, userRole, isLogin).validate();
  };

  const handleBlur = (campo: keyof ErroresForm) => {
    const error = validarCampo(campo, campo === 'email' ? emailActual : formData[campo] || '');
    setErrores((prev) => ({ ...prev, [campo]: error }));
  };

  const handleChange = (campo: AuthFormField, valor: string | null) => {
    if (campo === 'email') setEmailEdited(true);
    setFormData((prev) => ({ ...prev, [campo]: valor ?? '' }));
    if (errores[campo]) {
      setErrores((prev) => ({ ...prev, [campo]: undefined }));
    }
  };

  const handleNumericChange = (
    campo: AuthFormField,
    valor: string,
    permitirLetras: boolean = false,
    permitirGuion: boolean = false,
    permitirMas: boolean = false
  ) => {
    let filtrado = valor;

    if (permitirLetras) {
      if (permitirGuion && permitirMas) {
        filtrado = valor.replace(/[^VEJvej0-9\-+]/g, '');
      } else if (permitirGuion) {
        filtrado = valor.replace(/[^VEJvej0-9\-]/g, '');
      } else if (permitirMas) {
        filtrado = valor.replace(/[^VEJvej0-9+]/g, '');
      } else {
        filtrado = valor.replace(/[^VEJvej0-9]/g, '');
      }
    } else {
      if (permitirGuion && permitirMas) {
        filtrado = valor.replace(/[^0-9\-+]/g, '');
      } else if (permitirGuion) {
        filtrado = valor.replace(/[^0-9\-]/g, '');
      } else if (permitirMas) {
        filtrado = valor.replace(/[^0-9+]/g, '');
      } else {
        filtrado = valor.replace(/[^0-9]/g, '');
      }
    }

    handleChange(campo, filtrado);
  };

  const niveles = [
    { value: 'preescolar', label: 'Preescolar' },
    { value: 'primaria', label: 'Primaria' },
    { value: 'bachillerato', label: 'Bachillerato' }
  ];

  const secciones = [
    { value: 'A', label: 'A' },
    { value: 'B', label: 'B' },
    { value: 'C', label: 'C' }
  ];

  const getOpcionesGrado = () => authForm.getGradeOptions();

  /**
   * Mantiene los pasos del formulario en un solo flujo: pedir o validar el código
   * de recuperación, confirmar el correo de un registro y, finalmente, iniciar sesión.
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (passwordResetMode) {
      const emailError = new AuthForm(datosFormulario, userRole, true).validateField('email');
      if (emailError) {
        setErrores({ email: emailError });
        return;
      }

      setLoading(true);
      setPasswordResetError('');
      try {
        if (!passwordResetCodeSent) {
          const result = await authService.requestPasswordReset(emailActual);
          if (result.error) {
            setPasswordResetError(result.error);
            return;
          }

          setPasswordResetCodeSent(true);
          sileo.success({
            title: 'Revisa tu correo',
            description: `Si el correo está registrado, recibirás un código. Revisa también Spam o Correo no deseado.`,
          });
          return;
        }

        if (!/^\d{6}$/.test(passwordResetCode)) {
          setPasswordResetError('Ingresa el código de 6 dígitos que recibiste por correo.');
          return;
        }

        const password = formData.password.trim();
        if (!/^(?=.*[a-zA-Z])(?=.*\d).{6,}$/.test(password)) {
          setPasswordResetError('La contraseña debe tener mínimo 6 caracteres, con al menos 1 letra y 1 número.');
          return;
        }
        if (password !== formData.confirmPassword) {
          setPasswordResetError('Las contraseñas no coinciden.');
          return;
        }

        const result = await authService.resetPassword({
          email: emailActual,
          code: passwordResetCode,
          password,
          confirmPassword: formData.confirmPassword,
        });
        if (result.error) {
          setPasswordResetError(result.error);
          sileo.error({ title: 'No se pudo cambiar la contraseña', description: result.error });
          return;
        }

        sileo.success({
          title: 'Contraseña actualizada',
          description: 'Ya puedes iniciar sesión con tu nueva contraseña.',
        });
        setPasswordResetMode(false);
        setPasswordResetCodeSent(false);
        setPasswordResetCode('');
        setPasswordResetError('');
        setFormData({ ...AuthForm.createEmptyData(), email: emailActual });
        setEmailEdited(true);
      } catch (error) {
        console.error('Error en recuperación de contraseña:', error);
        setPasswordResetError('No se pudo completar la recuperación. Intenta de nuevo.');
        sileo.error({
          title: 'Error de conexión',
          description: 'No se pudo completar la recuperación. Intenta de nuevo.',
        });
      } finally {
        setLoading(false);
      }
      return;
    }

    if (verificationPending) {
      if (!/^\d{6}$/.test(verificationCode)) {
        setVerificationError('Ingresa el código de 6 dígitos que recibiste por correo.');
        return;
      }

      setVerificationError('');
      setLoading(true);
      try {
        const result = await authService.verifyEmailCode(verificationEmail, verificationCode);
        if (result.error) {
          setVerificationError(result.error);
          sileo.error({ title: 'No se pudo confirmar el correo', description: result.error });
          return;
        }

        sileo.success({
          title: 'Correo confirmado',
          description: 'Tu cuenta quedó registrada. Ya puedes iniciar sesión.',
        });
        setVerificationPending(false);
        setVerificationEmail('');
        setVerificationCode('');
        setIsLogin(true);
        setFormData(AuthForm.createEmptyData());
        setEmailEdited(false);
        setErrores({});
      } catch (error) {
        console.error('Error al verificar el código:', error);
        setVerificationError('No se pudo conectar con el servidor. Intenta de nuevo.');
        sileo.error({
          title: 'Error de conexión',
          description: 'No se pudo verificar el código. Intenta de nuevo.',
        });
      } finally {
        setLoading(false);
      }
      return;
    }

    const nuevosErrores = validarFormulario();
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      const primerCampo = Object.keys(nuevosErrores)[0];
      sileo.error({
        title: 'Datos incompletos',
        description: nuevosErrores[primerCampo as keyof ErroresForm] || '',
      });
      return;
    }

    if (!turnstileToken) {
      setCaptchaError('Completa la verificación de seguridad de Cloudflare.');
      sileo.error({
        title: 'Verificación requerida',
        description: 'Completa el CAPTCHA de Cloudflare antes de continuar.',
      });
      return;
    }

    setCaptchaError('');
    setErrores({});
    setLoading(true);

    try {
      if (!isLogin) {
        if (authForm.requiresAccessCode && !authForm.hasValidAccessCode()) {
          sileo.error({
            title: 'Código incorrecto',
            description: 'El código de acceso es inválido',
          });
          resetTurnstile();
          setLoading(false);
          return;
        }

        const userData = {
          ...authForm.toRegistrationPayload(),
          turnstileToken,
        };

        const result = await authService.register(userData);
        if (result.error) {
          sileo.error({
            title: 'Error al registrar',
            description: result.error,
          });
          resetTurnstile();
          setLoading(false);
          return;
        }

        sileo.success({
          title: 'Código enviado',
          description: `Ingresa el código enviado a ${emailActual}. Si no lo ves, revisa Spam o Correo no deseado.`,
        });

        setVerificationPending(true);
        setVerificationEmail(emailActual);
        setVerificationCode('');
        setVerificationError('');
        setFormData((previous) => ({
          ...previous,
          password: '',
          confirmPassword: '',
        }));
        resetTurnstile();
        setLoading(false);
        return;
      }

      const result = await authService.login(emailActual, formData.password);

      if (result?.error) {
        resetTurnstile();
        const mensajeLogin =
          result.error.includes('EMAIL_NOT_VERIFIED')
            ? {
                title: 'Correo sin confirmar',
              description: 'Revisa tu correo e ingresa el código de confirmación antes de iniciar sesión.',
              }
            : {
              title: 'No se pudo iniciar sesión',
              description: 'Verifica tu correo y contraseña, o confirma si tu cuenta ya está activa.',
              };

        sileo.error(mensajeLogin);
        setLoading(false);
        return;
      }

      if (result?.ok) {
        authService.rememberEmail(emailActual, rememberMe ?? Boolean(rememberedEmail));
        setLoginExitoso(true);
      }
    } catch (error) {
      console.error('Error general:', error);
      resetTurnstile();
      sileo.error({
        title: 'Error de conexión',
        description: 'Verifica que el servidor esté funcionando',
      });
      setLoading(false);
    }
  };

  const resetFormData = () => {
    setFormData(AuthForm.createEmptyData());
    setEmailEdited(false);
    setErrores({});
  };

  const inputClass = "w-full bg-white/15 border border-white/30 text-white placeholder:text-white/75 rounded-2xl h-14 pl-5 pr-14 outline-none focus:border-white/60 focus:bg-white/20 transition-all backdrop-blur-md text-base";
  const inputNoIconClass = "w-full bg-white/15 border border-white/30 text-white placeholder:text-white/75 rounded-2xl h-14 px-5 outline-none focus:border-white/60 focus:bg-white/20 transition-all backdrop-blur-md text-base";
  const inputErrorClass = "w-full bg-white/15 border border-red-400/70 text-white placeholder:text-white/75 rounded-2xl h-14 pl-5 pr-14 outline-none focus:border-red-400 focus:bg-white/20 transition-all backdrop-blur-md text-base";
  const inputNoIconErrorClass = "w-full bg-white/15 border border-red-400/70 text-white placeholder:text-white/75 rounded-2xl h-14 px-5 outline-none focus:border-red-400 focus:bg-white/20 transition-all backdrop-blur-md text-base";

  const roleIndex = userRole === 'teacher' ? 0 : userRole === 'student' ? 1 : 2;

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center relative p-5"
      style={{ fontFamily: "'Montserrat', sans-serif" }}
    >
      <div className="absolute inset-0 z-0">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: 'url("/assets/img/pc.jpg")' }}
        />
        <div className="absolute inset-0 bg-black/30" />
      </div>

      <main className="relative z-10 w-full max-w-md">
        <div className="liquid-login-card rounded-[40px] p-8 sm:p-10">
          <div className="liquid-login-content">

            <div className="text-left mb-6">
              <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">
                {passwordResetMode
                  ? 'Recuperar contraseña'
                  : verificationPending
                  ? 'Verifica tu correo'
                  : isLogin
                    ? 'Iniciar sesión'
                    : 'Crear cuenta'}
              </h1>
              <p className="text-white/90 text-sm font-medium">
                {passwordResetMode
                  ? passwordResetCodeSent
                    ? `Ingresa el código enviado a ${emailActual} y elige una contraseña nueva.`
                    : 'Te enviaremos un código a tu correo para restablecerla.'
                  : verificationPending
                  ? `Ingresa el código enviado a ${verificationEmail}`
                  : isLogin
                    ? 'Bienvenido de nuevo, ingresa a tu cuenta'
                    : 'Completa tus datos para registrarte'}
              </p>
            </div>

            {!isLogin && !verificationPending && !passwordResetMode && (
              <div className="relative flex gap-2 mb-6 p-1 rounded-2xl bg-black/25 backdrop-blur-md">
                <div
                  className="absolute top-1 bottom-1 rounded-xl transition-all duration-500 pointer-events-none"
                  style={{
                    width: 'calc((100% - 0.5rem - 1rem) / 3)',
                    left: `calc(0.25rem + ${roleIndex} * ((100% - 0.5rem - 1rem) / 3) + ${roleIndex * 0.5}rem)`,
                    background: 'linear-gradient(135deg, rgba(0, 187, 126, 0.95), rgba(0, 187, 126, 0.75))',
                    boxShadow: '0 4px 20px rgba(0, 187, 126, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.25)',
                    transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)'
                  }}
                />

                {[
                  { id: 'teacher' as const, label: 'Docente' },
                  { id: 'student' as const, label: 'Estudiante' },
                  { id: 'control' as const, label: 'Control' }
                ].map((rol) => (
                  <button
                    key={rol.id}
                    onClick={() => {
                      setUserRole(rol.id);
                      resetFormData();
                    }}
                    disabled={loading}
                    className="relative flex-1 py-2 rounded-xl text-[11px] font-semibold transition-colors duration-300 z-10 disabled:cursor-not-allowed"
                    style={{
                      color: userRole === rol.id ? '#0a1f15' : 'rgba(255,255,255,0.6)',
                    }}
                  >
                    <span
                      className="block transition-transform duration-300"
                      style={{
                        transform: userRole === rol.id ? 'scale(1.08)' : 'scale(1)'
                      }}
                    >
                      {rol.label}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              {passwordResetMode ? (
                <>
                  <div>
                    <div className="relative">
                      <input
                        type="email"
                        placeholder="Correo electrónico"
                        value={emailActual}
                        onChange={(event) => handleChange('email', event.target.value)}
                        onBlur={() => handleBlur('email')}
                        disabled={loading || passwordResetCodeSent}
                        className={errores.email ? inputErrorClass : inputClass}
                      />
                      <User className="absolute right-5 top-1/2 -translate-y-1/2 w-5 h-5 text-white/75 pointer-events-none" />
                    </div>
                    {errores.email && (
                      <p className="text-xs text-red-300 mt-1 font-medium pl-2">{errores.email}</p>
                    )}
                  </div>
                  {passwordResetCodeSent && (
                    <>
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        placeholder="Código de recuperación"
                        value={passwordResetCode}
                        onChange={(event) => {
                          setPasswordResetCode(event.target.value.replace(/\D/g, '').slice(0, 6));
                          setPasswordResetError('');
                        }}
                        disabled={loading}
                        className={inputNoIconClass}
                        aria-label="Código de recuperación"
                      />
                      <input
                        type="password"
                        autoComplete="new-password"
                        placeholder="Nueva contraseña"
                        value={formData.password}
                        onChange={(event) => {
                          handleChange('password', event.target.value);
                          setPasswordResetError('');
                        }}
                        disabled={loading}
                        className={inputNoIconClass}
                      />
                      <input
                        type="password"
                        autoComplete="new-password"
                        placeholder="Confirmar nueva contraseña"
                        value={formData.confirmPassword}
                        onChange={(event) => {
                          handleChange('confirmPassword', event.target.value);
                          setPasswordResetError('');
                        }}
                        disabled={loading}
                        className={inputNoIconClass}
                      />
                      <p className="text-xs text-white/75 pl-2">
                        El código vence en 10 minutos. Si no aparece, revisa Spam o Correo no deseado.
                      </p>
                    </>
                  )}
                  {passwordResetError && (
                    <p className="text-xs text-red-300 font-medium pl-2" role="alert">
                      {passwordResetError}
                    </p>
                  )}
                </>
              ) : verificationPending ? (
                <div>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="Código de 6 dígitos"
                    value={verificationCode}
                    onChange={(event) => {
                      setVerificationCode(event.target.value.replace(/\D/g, '').slice(0, 6));
                      setVerificationError('');
                    }}
                    disabled={loading}
                    className={verificationError ? inputNoIconErrorClass : inputNoIconClass}
                    aria-label="Código de verificación"
                  />
                  {verificationError && (
                    <p className="text-xs text-red-300 mt-1 font-medium pl-2" role="alert">
                      {verificationError}
                    </p>
                  )}
                  <p className="text-xs text-white/75 mt-2 pl-2">
                    El código vence en 10 minutos.
                  </p>
                </div>
              ) : (
                <>
              {!isLogin && (
                <>
                  <div>
                    <input
                      type="text"
                      placeholder="Nombres *"
                      value={formData.nombre}
                      onChange={(e) => handleChange('nombre', e.target.value)}
                      onBlur={() => handleBlur('nombre')}
                      disabled={loading}
                      className={errores.nombre ? inputNoIconErrorClass : inputNoIconClass}
                    />
                    {errores.nombre && (
                      <p className="text-xs text-red-300 mt-1 font-medium pl-2">{errores.nombre}</p>
                    )}
                  </div>

                  <div>
                    <input
                      type="text"
                      placeholder="Apellidos"
                      value={formData.apellido}
                      onChange={(e) => handleChange('apellido', e.target.value)}
                      onBlur={() => handleBlur('apellido')}
                      disabled={loading}
                      className={errores.apellido ? inputNoIconErrorClass : inputNoIconClass}
                    />
                    {errores.apellido && (
                      <p className="text-xs text-red-300 mt-1 font-medium pl-2">{errores.apellido}</p>
                    )}
                  </div>

                  <div>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="Cédula de identidad *"
                      value={formData.cedula}
                      onChange={(e) =>
                        handleNumericChange('cedula', e.target.value, true, true, false)
                      }
                      onBlur={() => handleBlur('cedula')}
                      disabled={loading}
                      className={errores.cedula ? inputNoIconErrorClass : inputNoIconClass}
                    />
                    {errores.cedula && (
                      <p className="text-xs text-red-300 mt-1 font-medium pl-2">{errores.cedula}</p>
                    )}
                  </div>

                  {requiereCodigo && (
                    <div>
                      <div className="relative">
                        <input
                          type={showCodigo ? 'text' : 'password'}
                          placeholder="Código de acceso *"
                          value={formData.codigoAcceso}
                          onChange={(e) => handleChange('codigoAcceso', e.target.value)}
                          onBlur={() => handleBlur('codigoAcceso')}
                          disabled={loading}
                          className={errores.codigoAcceso ? inputErrorClass : inputClass}
                          autoComplete="off"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCodigo(!showCodigo)}
                          className="absolute right-5 top-1/2 -translate-y-1/2 text-white/75 hover:text-white transition-colors"
                          tabIndex={-1}
                        >
                          {showCodigo ? (
                            <EyeOff className="w-5 h-5" />
                          ) : (
                            <ShieldCheck className="w-5 h-5" />
                          )}
                        </button>
                      </div>
                      {errores.codigoAcceso && (
                        <p className="text-xs text-red-300 mt-1 font-medium pl-2">{errores.codigoAcceso}</p>
                      )}
                      <p className="text-xs text-white/75 mt-1 pl-2">
                        Requerido para docentes y personal de control
                      </p>
                    </div>
                  )}

                  {userRole === 'student' && (
                    <>
                      <div>
                        <Select
                          value={formData.nivel}
                          onValueChange={(value) => {
                            const nivel = value ?? '';
                            setFormData({ ...formData, nivel, grado: '', seccion: '' });
                            setErrores((prev) => ({ ...prev, nivel: undefined, grado: undefined, seccion: undefined }));
                          }}
                          disabled={loading}
                        >
                          <SelectTrigger className={errores.nivel ? `${inputNoIconErrorClass} flex items-center` : `${inputNoIconClass} flex items-center`}>
                            <SelectValue placeholder="Nivel de estudio *" />
                          </SelectTrigger>
                          <SelectContent>
                            {niveles.map((nivel) => (
                              <SelectItem key={nivel.value} value={nivel.value}>
                                {nivel.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {errores.nivel && (
                          <p className="text-xs text-red-300 mt-1 font-medium pl-2">{errores.nivel}</p>
                        )}
                      </div>

                      <div>
                        <Select
                          value={formData.grado}
                          onValueChange={(value) => handleChange('grado', value)}
                          disabled={loading || !formData.nivel}
                        >
                          <SelectTrigger className={errores.grado ? `${inputNoIconErrorClass} flex items-center` : `${inputNoIconClass} flex items-center`}>
                            <SelectValue placeholder={formData.nivel ? 'Grado/Año *' : 'Primero selecciona un nivel'} />
                          </SelectTrigger>
                          <SelectContent>
                            {getOpcionesGrado().map((grado) => (
                              <SelectItem key={grado.value} value={grado.value}>
                                {grado.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {errores.grado && (
                          <p className="text-xs text-red-300 mt-1 font-medium pl-2">{errores.grado}</p>
                        )}
                      </div>

                      {formData.nivel !== 'preescolar' && (
                        <div>
                          <Select
                            value={formData.seccion}
                            onValueChange={(value) => handleChange('seccion', value)}
                            disabled={loading}
                          >
                            <SelectTrigger className={errores.seccion ? `${inputNoIconErrorClass} flex items-center` : `${inputNoIconClass} flex items-center`}>
                              <SelectValue placeholder="Sección *" />
                            </SelectTrigger>
                            <SelectContent>
                              {secciones.map((seccion) => (
                                <SelectItem key={seccion.value} value={seccion.value}>
                                  {seccion.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {errores.seccion && (
                            <p className="text-xs text-red-300 mt-1 font-medium pl-2">{errores.seccion}</p>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  <div>
                    <input
                      type="text"
                      inputMode="tel"
                      placeholder="Teléfono"
                      value={formData.telefono}
                      onChange={(e) =>
                        handleNumericChange('telefono', e.target.value, false, true, true)
                      }
                      onBlur={() => handleBlur('telefono')}
                      disabled={loading}
                      className={errores.telefono ? inputNoIconErrorClass : inputNoIconClass}
                    />
                    {errores.telefono && (
                      <p className="text-xs text-red-300 mt-1 font-medium pl-2">{errores.telefono}</p>
                    )}
                  </div>
                </>
              )}

              <div>
                <div className="relative">
                  <input
                    type="email"
                    placeholder="Correo electrónico"
                    value={emailActual}
                    onChange={(e) => handleChange('email', e.target.value)}
                    onBlur={() => handleBlur('email')}
                    disabled={loading}
                    className={errores.email ? inputErrorClass : inputClass}
                  />
                  <User className="absolute right-5 top-1/2 -translate-y-1/2 w-5 h-5 text-white/75 pointer-events-none" />
                </div>
                {errores.email && (
                  <p className="text-xs text-red-300 mt-1 font-medium pl-2">{errores.email}</p>
                )}
              </div>

              <div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Contraseña"
                    value={formData.password}
                    onChange={(e) => handleChange('password', e.target.value)}
                    onBlur={() => handleBlur('password')}
                    disabled={loading}
                    className={errores.password ? inputErrorClass : inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-5 top-1/2 -translate-y-1/2 text-white/75 hover:text-white transition-colors"
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>
                {errores.password && (
                  <p className="text-xs text-red-300 mt-1 font-medium pl-2">{errores.password}</p>
                )}
              </div>

              {isLogin && !passwordResetMode && !verificationPending && (
                <div className="-mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setPasswordResetMode(true);
                      setPasswordResetCodeSent(false);
                      setPasswordResetCode('');
                      setPasswordResetError('');
                      setFormData((previous) => ({
                        ...previous,
                        password: '',
                        confirmPassword: '',
                      }));
                    }}
                    className="text-sm font-semibold text-emerald-300 hover:text-emerald-200 underline underline-offset-4"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
              )}

              {!isLogin && (
                <div>
                  <input
                    type="password"
                    placeholder="Confirmar contraseña"
                    value={formData.confirmPassword}
                    onChange={(event) => handleChange('confirmPassword', event.target.value)}
                    onBlur={() => handleBlur('confirmPassword')}
                    disabled={loading}
                    className={errores.confirmPassword ? inputNoIconErrorClass : inputNoIconClass}
                    autoComplete="new-password"
                  />
                  {errores.confirmPassword && (
                    <p className="text-xs text-red-300 mt-1 font-medium pl-2">
                      {errores.confirmPassword}
                    </p>
                  )}
                </div>
              )}

              {isLogin && (
                <div className="flex items-center gap-2 mt-1 pl-2">
                  <label className="flex items-center gap-2.5 cursor-pointer group">
                    <span className="relative flex items-center">
                      <input
                        type="checkbox"
                        checked={rememberMe ?? Boolean(rememberedEmail)}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="peer sr-only"
                      />
                      <span className="w-5 h-5 rounded-md border border-white/30 bg-white/5 backdrop-blur-sm flex items-center justify-center transition-all peer-checked:bg-white/90 peer-checked:border-white/90">
                        {rememberMe && (
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            className="w-3.5 h-3.5 text-[#1a2e26]"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        )}
                      </span>
                    </span>
                    <span className="text-white/90 text-sm font-medium group-hover:text-white transition-colors">
                      Recordarme
                    </span>
                  </label>
                </div>
              )}
                </>
              )}

              {!verificationPending && !passwordResetMode && (
                <div className="mt-2 bg-black/20 p-4 rounded-2xl border border-white/10">
                  <span className="text-white/80 text-sm mb-2 block font-medium">
                    Verificación de seguridad *
                  </span>
                  <div ref={turnstileContainerRef} className="flex justify-center overflow-hidden" />
                  {captchaError && (
                    <p className="mt-2 text-sm text-red-300" role="alert">
                      {captchaError}
                    </p>
                  )}
                </div>
              )}

              <button
                type="submit"
                className="mt-3 w-full h-14 rounded-2xl font-semibold text-base text-[#1a2e26] transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed"
                style={{
                  background: loading
                    ? 'rgba(255,255,255,0.5)'
                    : 'linear-gradient(135deg, #00BB7E, #00d68f)',
                  boxShadow: '0 10px 40px rgba(0,187,126,0.3)',
                  color: '#ffffff'
                }}
              >
                {loading
                  ? 'Procesando...'
                  : passwordResetMode
                    ? passwordResetCodeSent
                      ? 'Cambiar contraseña'
                      : 'Enviar código'
                    : verificationPending
                    ? 'Confirmar código'
                    : isLogin
                      ? 'Iniciar sesión'
                      : 'Crear cuenta'}
              </button>

              <p className="text-center text-white/90 text-sm mt-2 font-medium">
                {passwordResetMode
                  ? '¿Recordaste tu contraseña? '
                  : isLogin
                    ? '¿No tienes una cuenta? '
                    : '¿Ya tienes una cuenta? '}
                <button
                  type="button"
                  onClick={() => {
                    if (passwordResetMode) {
                      setPasswordResetMode(false);
                      setPasswordResetCodeSent(false);
                      setPasswordResetCode('');
                      setPasswordResetError('');
                      setFormData((previous) => ({
                        ...previous,
                        password: '',
                        confirmPassword: '',
                      }));
                      return;
                    }
                    setIsLogin(!isLogin);
                    setVerificationPending(false);
                    setVerificationEmail('');
                    setVerificationCode('');
                    setVerificationError('');
                    setErrores({});
                    resetFormData();
                    resetTurnstile();
                  }}
                  className="text-white hover:text-emerald-400 font-semibold underline-offset-2 hover:underline transition-all"
                >
                  {passwordResetMode ? 'Inicia sesión' : isLogin ? 'Regístrate' : 'Inicia sesión'}
                </button>
              </p>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AuthPage;