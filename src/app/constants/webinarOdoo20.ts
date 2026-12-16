/** Campaign: Odoo 20 + IA webinar (Briffkase x Zuma Solutions). */

export const WEBINAR_PATH = '/webinar-odoo-20';

export const WEBINAR_EVENT = {
  badge: 'WEBINAR GRATUITO',
  title: 'Odoo 20 + IA: tu empresa lista para 2027',
  subtitle: 'Tecnología, contabilidad inteligente y preparación para la NIIF 18.',
  dateLabel: '2 de febrero de 2027',
  timeLabel: '2:00 p. m.',
  formatLabel: 'Modalidad virtual',
  organizers: 'Briffkase x Zuma Solutions',
  highlights: [
    'Integrar tus procesos empresariales con Odoo.',
    'Preparar tu contabilidad y reportería para los nuevos desafíos de 2027.',
    'Aplicar las funcionalidades de IA de Odoo 20 para optimizar la gestión empresarial.',
  ],
  speakers: [
    {
      name: 'Christian Flores',
      role: 'Consultor Experto Odoo',
      initials: 'CF',
      photo: '/christian_flores.jpg',
    },
    {
      name: 'Edgar Alcázar',
      role: 'Director de Tecnología, Zuma Solutions',
      initials: 'EA',
      photo: '/edgar_alcazar.png',
    },
    {
      name: 'Javier Zúñiga',
      role: 'Gerente General, Briffkase',
      initials: 'JZ',
      photo: '/javier_zuniga.png',
    },
  ],
} as const;

export const WEBINAR_SYSTEM_OPTIONS = [
  { value: 'odoo', label: 'Odoo' },
  { value: 'sap', label: 'SAP' },
  { value: 'dynamics', label: 'Microsoft Dynamics / Business Central' },
  { value: 'quickbooks', label: 'QuickBooks u otro contable' },
  { value: 'excel', label: 'Excel / procesos manuales' },
  { value: 'otro', label: 'Otro ERP / sistema' },
  { value: 'ninguno', label: 'Ninguno / no aplica' },
] as const;

/**
 * Participant confirmation email. Replace with marketing's final copy if they send a different doc.
 */
export function webinarConfirmationEmail(nombre: string) {
  const first = nombre.trim().split(/\s+/)[0] || 'hola';
  const subject = `Confirmación de inscripción | ${WEBINAR_EVENT.title}`;
  const text = [
    `Hola ${first},`,
    '',
    '¡Gracias por registrarte!',
    '',
    `Tu inscripción al webinar gratuito "${WEBINAR_EVENT.title}" quedó confirmada.`,
    '',
    `Fecha: ${WEBINAR_EVENT.dateLabel}`,
    `Hora: ${WEBINAR_EVENT.timeLabel} (hora de Costa Rica)`,
    `Modalidad: ${WEBINAR_EVENT.formatLabel}`,
    '',
    'Te enviaremos el enlace de acceso y los recordatorios a este correo antes del evento.',
    '',
    'Si tienes alguna duda, responde a este mensaje.',
    '',
    `Organizan: ${WEBINAR_EVENT.organizers}`,
    '',
    'Nos vemos en el webinar.',
  ].join('\n');

  return { subject, text };
}
