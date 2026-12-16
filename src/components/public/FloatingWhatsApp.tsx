import { MessageCircle } from 'lucide-react';
import type { WebsiteSettings } from '../../shared/types';
import { isPlaceholderWhatsApp, normalizeWhatsAppNumber } from '../../shared/bookingLogic';

interface FloatingWhatsAppProps {
  settings: WebsiteSettings;
}

export function FloatingWhatsApp({ settings }: FloatingWhatsAppProps) {
  const digits = normalizeWhatsAppNumber(settings.whatsapp_number);
  const text = encodeURIComponent(
    `Halo Admin ${settings.business_name}, saya ingin berkonsultasi mengenai paket wisata / sewa armada.`,
  );
  const href = !isPlaceholderWhatsApp(settings.whatsapp_number)
    ? `https://wa.me/${digits}?text=${text}`
    : `https://wa.me/?text=${text}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title="Konsultasi via WhatsApp Admin"
      aria-label="Konsultasi via WhatsApp"
      className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-30 inline-flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-full text-white shadow-lg border border-white/15 transition-transform hover:scale-105 active:scale-95 no-print"
      style={{ backgroundColor: 'var(--brand-primary)' }}
    >
      <MessageCircle className="w-5 h-5" aria-hidden="true" />
    </a>
  );
}
