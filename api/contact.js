import { buffer as readStreamBuffer } from 'node:stream/consumers';

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const RESEND_EMAILS_URL = 'https://api.resend.com/emails';

const SISTEMA_LABELS_ES = {
  odoo: 'Odoo',
  sap: 'SAP',
  dynamics: 'Microsoft Dynamics / Business Central',
  quickbooks: 'QuickBooks u otro contable',
  excel: 'Excel / procesos manuales',
  otro: 'Otro ERP / sistema',
  ninguno: 'Ninguno / no aplica',
};

/** Plain Node `http` has no `res.status().json()`; Vercel adds helpers. Use this everywhere. */
function json(res, status, data) {
  res.statusCode = status;
  if (!res.getHeader('Content-Type')) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
  }
  res.end(JSON.stringify(data));
}

/**
 * Vercel may leave the body on the stream, set req.body to {}, or parse JSON.
 * Prefer a non-empty parsed object; otherwise read the full stream once.
 */
async function readJsonBody(req) {
  if (req.body != null && typeof req.body === 'object' && !Buffer.isBuffer(req.body) && !Array.isArray(req.body)) {
    const keys = Object.keys(req.body);
    if (keys.length > 0) return req.body;
  }
  if (typeof req.body === 'string' && req.body.length > 0) {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  if (Buffer.isBuffer(req.body) && req.body.length > 0) {
    try {
      return JSON.parse(req.body.toString('utf8'));
    } catch {
      return {};
    }
  }
  try {
    const raw = await readStreamBuffer(req);
    const s = raw.toString('utf8');
    return s ? JSON.parse(s) : {};
  } catch {
    return {};
  }
}

function sanitize(value, maxLength = 2000) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function sanitizeStringArray(value, maxItems = 24, maxEach = 64) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((x) => typeof x === 'string')
    .slice(0, maxItems)
    .map((s) => s.trim().slice(0, maxEach))
    .filter(Boolean);
}

function normalizeClientLanguage(value) {
  const raw = sanitize(value, 16).toLowerCase();
  if (raw === 'en_us' || raw === 'en-us' || raw === 'en') return 'en_US';
  return 'es_CR';
}

async function verifyTurnstile({ token, secret }) {
  const body = new URLSearchParams({
    secret,
    response: token,
  });

  const response = await fetch(TURNSTILE_VERIFY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  if (!response.ok) {
    return { success: false, reason: 'verification_request_failed' };
  }

  const result = await response.json();
  return {
    success: Boolean(result?.success),
    reason: result?.['error-codes']?.join(',') || undefined,
  };
}

async function sendWithResend({ apiKey, from, to, subject, text, replyTo }) {
  const response = await fetch(RESEND_EMAILS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      text,
      reply_to: replyTo || undefined,
    }),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = payload?.message || payload?.error || 'resend_send_failed';
    return { success: false, message };
  }

  return { success: true };
}

function submittedAtLabel() {
  return new Date().toLocaleString('es-CR', { timeZone: 'America/Costa_Rica' });
}

function buildZumaWebinarNotification({
  nombre,
  email,
  empresa,
  cargo,
  sistema,
  marketingOptIn,
}) {
  const sistemaLabel = SISTEMA_LABELS_ES[sistema] || sistema || 'N/D';
  return {
    subject: `[Webinar Odoo 20] ${nombre} / ${empresa}`,
    text: [
      'Nueva inscripción al webinar (Odoo 20 + IA)',
      '',
      `Nombre: ${nombre}`,
      `Correo: ${email}`,
      `Empresa: ${empresa}`,
      `Cargo: ${cargo}`,
      `Sistema actual: ${sistemaLabel}`,
      `Acepta comunicaciones de marketing: ${marketingOptIn ? 'sí' : 'no'}`,
      '',
      `Enviado: ${submittedAtLabel()}`,
    ].join('\n'),
  };
}

function buildZumaConsultaNotification(fields) {
  const {
    nombre,
    email,
    telefono,
    empresa,
    industria,
    empleados,
    currentErp,
    erpName,
    serviciosInteres,
    timeline,
    presupuesto,
    notas,
  } = fields;

  const erpLine =
    currentErp === 'yes' && erpName
      ? `sí (${erpName})`
      : currentErp === 'yes'
        ? 'sí'
        : currentErp === 'no'
          ? 'no'
          : currentErp || 'N/D';

  return {
    subject: `[Zuma Consulta gratuita] ${nombre} / ${empresa}`,
    text: [
      'Nuevo lead de consulta gratuita',
      '',
      `Nombre: ${nombre}`,
      `Correo: ${email}`,
      `Teléfono: ${telefono || 'N/D'}`,
      `Empresa: ${empresa}`,
      `Industria: ${industria || 'N/D'}`,
      `Empleados: ${empleados || 'N/D'}`,
      `ERP actual: ${erpLine}`,
      `Servicios de interés: ${serviciosInteres.length ? serviciosInteres.join(', ') : 'N/D'}`,
      `Plazo: ${timeline || 'N/D'}`,
      `Presupuesto: ${presupuesto || 'N/D'}`,
      '',
      'Notas:',
      notas || 'N/D',
      '',
      `Enviado: ${submittedAtLabel()}`,
    ].join('\n'),
  };
}

function buildZumaContactNotification({ nombre, email, empresa, telefono, servicio, mensaje }) {
  return {
    subject: `[Zuma Contacto] ${nombre}${servicio ? ` - ${servicio}` : ''}`,
    text: [
      'Nuevo mensaje del formulario de contacto',
      '',
      `Nombre: ${nombre}`,
      `Correo: ${email}`,
      `Empresa: ${empresa || 'N/D'}`,
      `Teléfono: ${telefono || 'N/D'}`,
      `Servicio: ${servicio || 'N/D'}`,
      '',
      'Mensaje:',
      mensaje,
      '',
      `Enviado: ${submittedAtLabel()}`,
    ].join('\n'),
  };
}

function buildWebinarClientConfirmation(nombre, clientLanguage) {
  const first = nombre.trim().split(/\s+/)[0] || (clientLanguage === 'en_US' ? 'there' : 'hola');
  const title = 'Odoo 20 + IA: tu empresa lista para 2027';

  if (clientLanguage === 'en_US') {
    return {
      subject: `Registration confirmation | ${title}`,
      text: [
        `Hi ${first},`,
        '',
        'Thank you for registering!',
        '',
        `Your registration for the free webinar "${title}" is confirmed.`,
        '',
        'Date: February 2, 2027',
        'Time: 2:00 p.m. (Costa Rica time)',
        'Format: Virtual',
        '',
        'We will send the access link and reminders to this email before the event.',
        '',
        'If you have any questions, just reply to this message.',
        '',
        'Organized by: Briffkase x Zuma Solutions',
        '',
        'See you at the webinar.',
      ].join('\n'),
    };
  }

  return {
    subject: `Confirmación de inscripción | ${title}`,
    text: [
      `Hola ${first},`,
      '',
      '¡Gracias por registrarte!',
      '',
      `Tu inscripción al webinar gratuito "${title}" quedó confirmada.`,
      '',
      'Fecha: 2 de febrero de 2027',
      'Hora: 2:00 p. m. (hora de Costa Rica)',
      'Modalidad: Virtual',
      '',
      'Te enviaremos el enlace de acceso y los recordatorios a este correo antes del evento.',
      '',
      'Si tienes alguna duda, responde a este mensaje.',
      '',
      'Organizan: Briffkase x Zuma Solutions',
      '',
      'Nos vemos en el webinar.',
    ].join('\n'),
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return json(res, 405, { ok: false, message: 'Method not allowed' });
  }

  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  const resendApiKey = process.env.RESEND_API_KEY;
  const resendFrom = process.env.RESEND_FROM;
  const notificationEmail = process.env.FORM_NOTIFICATION_EMAIL;

  if (!turnstileSecret || !resendApiKey || !resendFrom || !notificationEmail) {
    return json(res, 500, { ok: false, message: 'Server is not configured' });
  }

  const body = await readJsonBody(req);

  const formType = sanitize(body.formType, 48) || 'contact';
  const isConsulta = formType === 'consulta-gratuita';
  const isWebinar = formType === 'webinar-odoo-20';
  const clientLanguage = normalizeClientLanguage(body.language);

  const nombre = sanitize(body.nombre, 120);
  const email = sanitize(body.email, 160);
  const empresa = sanitize(body.empresa, 160);
  const telefono = sanitize(body.telefono, 60);
  const servicio = sanitize(body.servicio, 120);
  const mensaje = sanitize(body.mensaje, 4000);
  const cargo = sanitize(body.cargo, 160);
  const sistema = sanitize(body.sistema, 80);
  const marketingOptIn = Boolean(body.marketingOptIn);
  // Response tokens are often 1–3k+ chars; truncating breaks siteverify (invalid-input-response).
  const turnstileToken = sanitize(body.turnstileToken, 32768);

  const industria = sanitize(body.industria, 80);
  const empleados = sanitize(body.empleados, 40);
  const currentErp = sanitize(body.currentErp, 8);
  const erpName = sanitize(body.erpName, 120);
  const serviciosInteres = sanitizeStringArray(body.serviciosInteres);
  const timeline = sanitize(body.timeline, 40);
  const presupuesto = sanitize(body.presupuesto, 40);
  const notas = sanitize(body.notas, 4000);

  if (isWebinar) {
    if (!nombre || !email || !empresa || !cargo || !turnstileToken) {
      return json(res, 400, { ok: false, message: 'Missing required fields' });
    }
  } else if (isConsulta) {
    if (!nombre || !email || !empresa || !turnstileToken) {
      return json(res, 400, { ok: false, message: 'Missing required fields' });
    }
  } else if (!nombre || !email || !mensaje || !turnstileToken) {
    return json(res, 400, { ok: false, message: 'Missing required fields' });
  }

  const verification = await verifyTurnstile({
    token: turnstileToken,
    secret: turnstileSecret,
  });

  if (!verification.success) {
    return json(res, 400, {
      ok: false,
      message: 'Captcha verification failed',
      code: verification.reason,
    });
  }

  let notification;
  if (isWebinar) {
    notification = buildZumaWebinarNotification({
      nombre,
      email,
      empresa,
      cargo,
      sistema,
      marketingOptIn,
    });
  } else if (isConsulta) {
    notification = buildZumaConsultaNotification({
      nombre,
      email,
      telefono,
      empresa,
      industria,
      empleados,
      currentErp,
      erpName,
      serviciosInteres,
      timeline,
      presupuesto,
      notas,
    });
  } else {
    notification = buildZumaContactNotification({
      nombre,
      email,
      empresa,
      telefono,
      servicio,
      mensaje,
    });
  }

  const sent = await sendWithResend({
    apiKey: resendApiKey,
    from: resendFrom,
    to: notificationEmail,
    subject: notification.subject,
    text: notification.text,
    replyTo: email,
  });

  if (!sent.success) {
    return json(res, 502, {
      ok: false,
      message: sent.message || 'Failed to send email',
    });
  }

  if (isWebinar) {
    const confirm = buildWebinarClientConfirmation(nombre, clientLanguage);
    const confirmed = await sendWithResend({
      apiKey: resendApiKey,
      from: resendFrom,
      to: email,
      subject: confirm.subject,
      text: confirm.text,
      replyTo: notificationEmail,
    });

    if (!confirmed.success) {
      return json(res, 502, {
        ok: false,
        message: confirmed.message || 'Failed to send confirmation email',
      });
    }
  }

  return json(res, 200, { ok: true });
}
