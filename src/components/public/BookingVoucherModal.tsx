import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, FileImage, FileText, Printer, X } from 'lucide-react';
import type { BookingItem, WebsiteSettings } from '../../shared/types';
import { useI18n } from '../../shared/i18n';
import {
  downloadVoucherJpg,
  downloadVoucherPdf,
  downloadVoucherPng,
  renderBookingVoucherCanvas,
} from '../../utils/voucherExport';

interface BookingVoucherModalProps {
  booking: BookingItem | null;
  settings: WebsiteSettings;
  onClose: () => void;
  onNotify?: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function BookingVoucherModal({
  booking,
  settings,
  onClose,
  onNotify,
}: BookingVoucherModalProps) {
  const { locale, t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [rendering, setRendering] = useState(false);

  useEffect(() => {
    if (!booking) return;
    let active = true;
    setRendering(true);
    renderBookingVoucherCanvas(booking, settings, locale)
      .then((canvas) => {
        if (!active) return;
        canvasRef.current = canvas;
        setPreviewUrl(canvas.toDataURL('image/png'));
      })
      .catch(() => {
        if (active && onNotify) {
          onNotify('error', 'Gagal merender pratinjau voucher booking.');
        }
      })
      .finally(() => {
        if (active) setRendering(false);
      });
    return () => {
      active = false;
    };
  }, [booking, settings, locale, onNotify]);

  if (!booking) return null;

  const handleDownload = (format: 'pdf' | 'png' | 'jpg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      if (format === 'pdf') downloadVoucherPdf(canvas, booking.Kode_Booking);
      if (format === 'png') downloadVoucherPng(canvas, booking.Kode_Booking);
      if (format === 'jpg') downloadVoucherJpg(canvas, booking.Kode_Booking);
      onNotify?.(
        'success',
        locale === 'en'
          ? `Booking voucher downloaded as ${format.toUpperCase()}.`
          : `Bukti booking berhasil diunduh (${format.toUpperCase()}).`,
      );
    } catch {
      onNotify?.('error', 'Gagal mengunduh file bukti booking.');
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="voucher-modal-title"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-5 no-print"
    >
      <div className="bg-white dark:bg-[#151C19] border border-neutral-200 dark:border-[#26322D] rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-neutral-200 dark:border-[#26322D] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="voucher-modal-title"
              className="font-display text-sm sm:text-lg font-bold text-[#141917] dark:text-[#F2F5F3] truncate"
            >
              {t('booking.voucherModalTitle')}
            </h2>
            <p className="text-[11px] sm:text-xs text-neutral-500 dark:text-neutral-400 truncate">
              {t('booking.voucherModalSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau voucher"
            className="w-9 h-9 rounded-lg border border-neutral-200 dark:border-[#2C3A34] flex items-center justify-center text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-[#1E2824] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Canvas Preview */}
        <div className="flex-1 overflow-y-auto bg-[#EFE9DF]/60 dark:bg-[#0D1210] p-3 sm:p-6 flex items-start justify-center">
          {rendering || !previewUrl ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-[var(--brand-primary)] dark:border-emerald-400 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                {locale === 'en' ? 'Rendering booking voucher...' : 'Menyiapkan pratinjau e-Voucher...'}
              </p>
            </div>
          ) : (
            <img
              data-testid="voucher-preview-image"
              src={previewUrl}
              alt={`Bukti Booking ${booking.Kode_Booking}`}
              className="w-full max-w-[540px] h-auto rounded-xl shadow-lg border border-neutral-200 dark:border-[#26322D]"
            />
          )}
        </div>

        {/* Action Download Bar (PDF / PNG / JPG / Print) */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-t border-neutral-200 dark:border-[#26322D] bg-white dark:bg-[#151C19] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3">
          <div className="grid grid-cols-3 sm:flex items-center gap-2">
            <button
              type="button"
              disabled={!previewUrl}
              onClick={() => handleDownload('pdf')}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-white rounded-lg hover:opacity-95 disabled:opacity-40 whitespace-nowrap"
              style={{ backgroundColor: 'var(--brand-accent)' }}
            >
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="sm:hidden">PDF</span>
              <span className="hidden sm:inline">{t('booking.downloadPdf')}</span>
            </button>
            <button
              type="button"
              disabled={!previewUrl}
              onClick={() => handleDownload('png')}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-white rounded-lg hover:opacity-95 disabled:opacity-40 whitespace-nowrap"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <FileImage className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="sm:hidden">PNG</span>
              <span className="hidden sm:inline">{t('booking.downloadPng')}</span>
            </button>
            <button
              type="button"
              disabled={!previewUrl}
              onClick={() => handleDownload('jpg')}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#141917] dark:text-[#F2F5F3] border border-neutral-300 dark:border-[#2F3E38] hover:bg-neutral-100 dark:hover:bg-[#1E2824] rounded-lg disabled:opacity-40 whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="sm:hidden">JPG</span>
              <span className="hidden sm:inline">{t('booking.downloadJpg')}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:text-[#141917] dark:hover:text-white whitespace-nowrap"
          >
            <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
            Print
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
