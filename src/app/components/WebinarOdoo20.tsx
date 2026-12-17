import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Laptop,
} from 'lucide-react';
import { LogoLight, LogoMarkLight } from './LogoLight';
import { applyPageMeta } from '../seo/applyMeta';
import { canonicalUrlForPath } from '../seo/pageMeta';
import { useLanguage } from '../contexts/LanguageContext';
import {
  WEBINAR_EVENT,
  WEBINAR_PATH,
  WEBINAR_SYSTEM_OPTIONS,
} from '../constants/webinarOdoo20';

type FormState = {
  nombre: string;
  email: string;
  empresa: string;
  cargo: string;
  sistema: string;
  marketingOptIn: boolean;
};

const INITIAL: FormState = {
  nombre: '',
  email: '',
  empresa: '',
  cargo: '',
  sistema: '',
  marketingOptIn: false,
};

function pushDataLayer(payload: Record<string, unknown>) {
  const w = window as Window & { dataLayer?: Record<string, unknown>[] };
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push(payload);
}

export function WebinarOdoo20() {
  const { language } = useLanguage();
  const [form, setForm] = useState<FormState>(INITIAL);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);
  const formSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    applyPageMeta({
      title: `${WEBINAR_EVENT.title} | Webinar gratuito`,
      description: WEBINAR_EVENT.subtitle,
      canonicalHref: canonicalUrlForPath(WEBINAR_PATH),
    });
  }, []);

  useEffect(() => {
    if (!turnstileSiteKey || submitted) return;

    const initializeTurnstile = () => {
      const turnstile = (window as any).turnstile;
      if (!turnstile || !turnstileContainerRef.current || turnstileWidgetIdRef.current) return;

      turnstileWidgetIdRef.current = turnstile.render(turnstileContainerRef.current, {
        sitekey: turnstileSiteKey,
        theme: 'light',
        callback: (token: string) => {
          setTurnstileToken(token);
          setErrorMessage('');
        },
        'expired-callback': () => setTurnstileToken(''),
        'error-callback': () => {
          setTurnstileToken('');
          setErrorMessage('Falló la verificación. Intenta de nuevo.');
        },
      });
    };

    if ((window as any).turnstile) {
      initializeTurnstile();
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"]'
    );

    if (existingScript) {
      existingScript.addEventListener('load', initializeTurnstile, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.addEventListener('load', initializeTurnstile, { once: true });
    document.head.appendChild(script);
  }, [turnstileSiteKey, submitted]);

  const scrollToForm = () => {
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!turnstileSiteKey) {
      setErrorMessage('El formulario no está disponible en este momento. Intenta más tarde.');
      return;
    }

    if (!turnstileToken) {
      setErrorMessage('Completa la verificación antes de enviar.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formType: 'webinar-odoo-20',
          language,
          nombre: form.nombre,
          email: form.email,
          empresa: form.empresa,
          cargo: form.cargo,
          sistema: form.sistema,
          marketingOptIn: form.marketingOptIn,
          turnstileToken,
        }),
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok || !payload?.ok) {
        const base = payload?.message || 'No pudimos completar tu inscripción';
        throw new Error(payload?.code ? `${base} (${payload.code})` : base);
      }

      pushDataLayer({
        event: 'webinar_registration',
        webinar_id: 'odoo-20-ia-2027',
        marketing_opt_in: form.marketingOptIn,
      });

      setSubmitted(true);
      setForm(INITIAL);
      setTurnstileToken('');
      const turnstile = (window as any).turnstile;
      if (turnstile && turnstileWidgetIdRef.current) {
        turnstile.reset(turnstileWidgetIdRef.current);
      }
    } catch (error) {
      console.error(error);
      const msg = error instanceof Error ? error.message : '';
      setErrorMessage(
        msg && msg !== 'No pudimos completar tu inscripción'
          ? msg
          : 'No pudimos completar tu inscripción. Intenta de nuevo en un momento.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const fieldClass =
    'w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-600';

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <header className="border-b border-gray-200 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
          <Link to="/" className="flex items-center gap-3" aria-label="Zuma Solutions">
            <LogoMarkLight className="h-8 w-auto md:hidden" />
            <LogoLight className="hidden h-9 w-auto md:block" />
          </Link>
          <div className="flex items-center gap-3 text-sm text-gray-500">
            <span className="font-medium text-gray-700">odoo</span>
            <span className="h-5 w-px bg-gray-200" aria-hidden />
            <span className="font-medium text-gray-700">Briffkase</span>
          </div>
        </div>
      </header>

      <main>
        <section className="bg-gradient-to-br from-orange-50 to-gray-50 px-4 pb-16 pt-12 sm:px-6 sm:pt-16">
          <div className="mx-auto max-w-3xl text-center">
            <p className="mb-5 inline-flex rounded-lg bg-orange-100 px-4 py-1.5 text-xs font-semibold tracking-wide text-orange-800">
              {WEBINAR_EVENT.badge}
            </p>
            <h1 className="text-4xl font-semibold tracking-tight text-gray-900 sm:text-5xl">
              {WEBINAR_EVENT.title}
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-gray-600">
              {WEBINAR_EVENT.subtitle}
            </p>

            <div className="mx-auto mt-10 max-w-xl text-left">
              <h2 className="mb-4 text-center text-lg font-semibold text-gray-900">
                Descubre cómo:
              </h2>
              <ul className="space-y-3">
                {WEBINAR_EVENT.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-gray-700">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-600 text-white">
                      <Check className="h-3.5 w-3.5" strokeWidth={3} />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mx-auto mt-10 grid max-w-2xl gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-gray-200 bg-white px-4 py-5">
                <Calendar className="mx-auto mb-2 h-5 w-5 text-orange-600" />
                <p className="text-sm font-medium text-gray-900">{WEBINAR_EVENT.dateLabel}</p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-white px-4 py-5">
                <Clock className="mx-auto mb-2 h-5 w-5 text-orange-600" />
                <p className="text-sm font-medium text-gray-900">{WEBINAR_EVENT.timeLabel}</p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-white px-4 py-5">
                <Laptop className="mx-auto mb-2 h-5 w-5 text-orange-600" />
                <p className="text-sm font-medium text-gray-900">{WEBINAR_EVENT.formatLabel}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={scrollToForm}
              className="mt-10 inline-flex items-center rounded-lg bg-orange-600 px-8 py-3.5 text-base font-semibold text-white transition-colors hover:bg-orange-700"
            >
              Regístrate gratis →
            </button>
            <p className="mt-4 text-sm text-gray-500">{WEBINAR_EVENT.organizers}</p>
          </div>
        </section>

        <section className="border-t border-gray-200 bg-white px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-4xl">
            <h2 className="mb-10 text-center text-2xl font-semibold text-gray-900">
              Conoce a nuestros ponentes
            </h2>
            <div className="grid gap-8 sm:grid-cols-3">
              {WEBINAR_EVENT.speakers.map((speaker) => (
                <div key={speaker.name} className="text-center">
                  <div className="mx-auto mb-4 h-28 w-28 overflow-hidden rounded-full bg-orange-100 ring-2 ring-orange-100">
                    <img
                      src={speaker.photo}
                      alt={speaker.name}
                      width={112}
                      height={112}
                      className="h-full w-full object-cover object-center"
                      loading="lazy"
                    />
                  </div>
                  <p className="font-semibold text-gray-900">{speaker.name}</p>
                  <p className="mt-1 text-sm text-gray-600">{speaker.role}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          ref={formSectionRef}
          id="inscripcion"
          className="scroll-mt-6 border-t border-gray-200 bg-gray-50 px-4 py-16 sm:px-6"
        >
          <div className="mx-auto max-w-xl">
            {submitted ? (
              <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
                <CheckCircle2 className="mx-auto mb-4 h-14 w-14 text-green-600" />
                <h2 className="text-2xl font-semibold text-gray-900">¡Inscripción confirmada!</h2>
                <p className="mt-3 text-gray-600">
                  Te enviamos un correo de confirmación con los detalles del webinar. Revisa tu
                  bandeja de entrada (y spam, por si acaso).
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-8 text-sm text-orange-600 underline-offset-4 hover:underline"
                >
                  Registrar a otra persona
                </button>
              </div>
            ) : (
              <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
                <div className="mb-8 text-center">
                  <h2 className="text-3xl font-semibold tracking-tight text-gray-900">
                    Reserva tu lugar en nuestro webinar gratuito
                  </h2>
                  <p className="mt-3 text-gray-600">{WEBINAR_EVENT.title}</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  {errorMessage ? (
                    <div className="rounded-lg border border-red-500 bg-red-50 px-4 py-3 text-sm text-red-800">
                      {errorMessage}
                    </div>
                  ) : null}

                  <div>
                    <label htmlFor="nombre" className="mb-2 block text-sm text-gray-700">
                      Nombre y apellido <span className="text-orange-600">*</span>
                    </label>
                    <input
                      id="nombre"
                      name="nombre"
                      required
                      value={form.nombre}
                      onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                      placeholder="Nombre completo"
                      className={fieldClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="email" className="mb-2 block text-sm text-gray-700">
                      Correo electrónico <span className="text-orange-600">*</span>
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="nombre@empresa.com"
                      className={fieldClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="empresa" className="mb-2 block text-sm text-gray-700">
                      Empresa <span className="text-orange-600">*</span>
                    </label>
                    <input
                      id="empresa"
                      name="empresa"
                      required
                      value={form.empresa}
                      onChange={(e) => setForm({ ...form, empresa: e.target.value })}
                      placeholder="Nombre de la empresa"
                      className={fieldClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="cargo" className="mb-2 block text-sm text-gray-700">
                      Cargo o puesto <span className="text-orange-600">*</span>
                    </label>
                    <input
                      id="cargo"
                      name="cargo"
                      required
                      value={form.cargo}
                      onChange={(e) => setForm({ ...form, cargo: e.target.value })}
                      placeholder="Tu cargo"
                      className={fieldClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="sistema" className="mb-2 block text-sm text-gray-700">
                      ¿Qué sistema utiliza actualmente tu empresa?{' '}
                      <span className="text-gray-400">(Opcional)</span>
                    </label>
                    <select
                      id="sistema"
                      name="sistema"
                      value={form.sistema}
                      onChange={(e) => setForm({ ...form, sistema: e.target.value })}
                      className={fieldClass}
                    >
                      <option value="">Seleccionar una opción</option>
                      {WEBINAR_SYSTEM_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <label className="flex cursor-pointer items-start gap-3 text-sm text-gray-600">
                    <input
                      type="checkbox"
                      checked={form.marketingOptIn}
                      onChange={(e) => setForm({ ...form, marketingOptIn: e.target.checked })}
                      className="mt-1 h-4 w-4 rounded border-gray-300 text-orange-600 focus:ring-orange-600"
                    />
                    <span>
                      Deseo recibir información sobre próximos eventos, contenidos y servicios de
                      Briffkase y Zuma Solutions.{' '}
                      <span className="text-gray-400">(Opcional)</span>
                    </span>
                  </label>

                  <p className="text-xs leading-relaxed text-gray-500">
                    Al registrarte, utilizaremos tus datos para gestionar tu inscripción y enviarte
                    información de acceso al webinar, conforme al aviso de privacidad de los
                    organizadores.
                  </p>

                  <div>
                    {turnstileSiteKey ? (
                      <div ref={turnstileContainerRef} />
                    ) : (
                      <p className="text-sm text-red-600">Captcha no configurado.</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !turnstileToken}
                    className="w-full rounded-lg bg-orange-600 px-6 py-3.5 text-base font-semibold text-white transition-colors hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-orange-400"
                  >
                    {submitting ? 'Enviando...' : 'Confirmar mi inscripción'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-gray-200 bg-gray-100 px-4 py-8 text-center text-sm text-gray-600 sm:px-6">
        <p>{WEBINAR_EVENT.organizers}</p>
        <Link to="/" className="mt-2 inline-block text-orange-600 hover:underline">
          Ir a Zuma Solutions
        </Link>
      </footer>
    </div>
  );
}
