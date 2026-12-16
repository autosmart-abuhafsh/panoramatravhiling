import { MapPin, Phone, Mail, Clock, ExternalLink, Lock } from 'lucide-react';
import type { WebsiteSettings } from '../../shared/types';
import { isPlaceholderWhatsApp, normalizeWhatsAppNumber } from '../../shared/bookingLogic';
import { useI18n } from '../../shared/i18n';
import { BrandMark } from '../ui/BrandMark';
import type { PublicRoute } from './Navbar';

interface FooterProps {
  settings: WebsiteSettings;
  onNavigate: (route: PublicRoute) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  const { locale, t } = useI18n();
  const waDigits = normalizeWhatsAppNumber(settings.whatsapp_number);
  const waHref = !isPlaceholderWhatsApp(settings.whatsapp_number)
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        `Halo ${settings.business_name}, saya ingin berkonsultasi mengenai perjalanan wisata.`,
      )}`
    : null;

  return (
    <footer className="relative z-10 bg-[#141917] dark:bg-[#090D0B] text-[#FAF9F6] border-t border-neutral-800 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-24 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8">
          {/* Brand & Summary */}
          <div className="lg:col-span-4 space-y-4 min-w-0">
            <BrandMark
              businessName={settings.business_name}
              logoUrl={settings.logo_url}
              inverted
              heightClass="h-9 sm:h-10"
            />
            <p className="text-sm text-neutral-300 leading-relaxed max-w-sm break-words">
              {settings.footer_info || settings.tagline}
            </p>
            <p className="text-xs text-neutral-400 tracking-wide">{settings.tagline}</p>
          </div>

          {/* Navigation */}
          <div className="lg:col-span-3 space-y-3 min-w-0">
            <h3 className="font-display text-sm font-bold text-white">{t('footer.explore')}</h3>
            <ul className="space-y-2 text-sm text-neutral-300">
              {(
                [
                  ['paket-wisata', t('nav.packages')],
                  ['rental', locale === 'en' ? 'Jeep, Bike & Trail Rental' : 'Sewa Jeep, Sepeda & Trail'],
                  ['adventure', locale === 'en' ? 'Hiking & Adventure' : 'Hiking & Adventure'],
                  ['kuliner', locale === 'en' ? 'Culinary Trip' : 'Culinary Trip'],
                  ['galeri', t('nav.gallery')],
                  ['booking', locale === 'en' ? 'Online Booking & Status' : 'Reservasi & Cek Status'],
                ] as Array<[PublicRoute, string]>
              ).map(([route, label]) => (
                <li key={route}>
                  <button
                    type="button"
                    onClick={() => onNavigate(route)}
                    className="hover:text-white transition-colors text-left py-0.5"
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-3 space-y-3 min-w-0">
            <h3 className="font-display text-sm font-bold text-white">{t('footer.contactOps')}</h3>
            <ul className="space-y-2.5 text-sm text-neutral-300">
              <li className="flex items-start gap-2.5 min-w-0">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-neutral-400" aria-hidden="true" />
                <span className="min-w-0 break-words">{settings.address}</span>
              </li>
              <li className="flex items-start gap-2.5 min-w-0">
                <Phone className="w-4 h-4 shrink-0 mt-0.5 text-neutral-400" aria-hidden="true" />
                {waHref ? (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white underline decoration-neutral-600 underline-offset-4 break-all"
                  >
                    WhatsApp: +{waDigits}
                  </a>
                ) : (
                  <span className="min-w-0 break-words">
                    {locale === 'en' ? 'WhatsApp not configured yet' : 'WhatsApp belum diatur (perbarui di Admin)'}
                  </span>
                )}
              </li>
              {settings.email && (
                <li className="flex items-start gap-2.5 min-w-0">
                  <Mail className="w-4 h-4 shrink-0 mt-0.5 text-neutral-400" aria-hidden="true" />
                  <span className="min-w-0 break-all">{settings.email}</span>
                </li>
              )}
              <li className="flex items-start gap-2.5 min-w-0">
                <Clock className="w-4 h-4 shrink-0 mt-0.5 text-neutral-400" aria-hidden="true" />
                <span className="min-w-0 break-words">{settings.operating_hours}</span>
              </li>
            </ul>
          </div>

          {/* Social & Company */}
          <div className="lg:col-span-2 space-y-3 min-w-0">
            <h3 className="font-display text-sm font-bold text-white">{t('footer.info')}</h3>
            <ul className="space-y-2 text-sm text-neutral-300">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('tentang-kami')}
                  className="hover:text-white transition-colors py-0.5"
                >
                  {t('nav.about')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('kontak')}
                  className="hover:text-white transition-colors py-0.5"
                >
                  {t('nav.contact')}
                </button>
              </li>
              {settings.instagram_url && (
                <li>
                  <a
                    href={settings.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-white transition-colors py-0.5"
                  >
                    Instagram <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </li>
              )}
              {settings.facebook_url && (
                <li>
                  <a
                    href={settings.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-white transition-colors py-0.5"
                  >
                    Facebook <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-neutral-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-neutral-400">
          <p className="break-words">
            © {new Date().getFullYear()} {settings.business_name}. {t('footer.rights')}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="inline-flex items-center gap-1.5 text-neutral-300 hover:text-white transition-colors whitespace-nowrap py-1"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            {t('footer.adminPortal')}
          </button>
        </div>
      </div>
    </footer>
  );
}
