import { jsPDF } from 'jspdf';
import type { BookingItem, Locale, WebsiteSettings } from '../shared/types';
import { formatRupiah, isPlaceholderWhatsApp, normalizeWhatsAppNumber } from '../shared/bookingLogic';
import { resolveAssetUrl } from './assets';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = resolveAssetUrl(src);
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = String(text || '-').split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.length > 0 ? lines : ['-'];
}

/**
 * Renders a crisp A4 portrait (1240x1754) official booking voucher canvas
 * used both for live modal preview and lossless PNG/JPG/PDF downloads.
 */
export async function renderBookingVoucherCanvas(
  booking: BookingItem,
  settings: WebsiteSettings,
  locale: Locale = 'id',
): Promise<HTMLCanvasElement> {
  const W = 1240;
  const H = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context tidak tersedia.');

  const primary = settings.brand_primary_color || '#163A2B';
  const accent = settings.brand_accent_color || '#D96B27';
  const isEn = locale === 'en';

  // Clean paper background
  ctx.fillStyle = '#FAF9F6';
  ctx.fillRect(0, 0, W, H);

  // Outer card frame
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, 56, 56, W - 112, H - 112, 24);
  ctx.fill();
  ctx.strokeStyle = '#E2DDD3';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Header brand banner
  ctx.save();
  drawRoundedRect(ctx, 56, 56, W - 112, 236, 24);
  ctx.clip();
  ctx.fillStyle = primary;
  ctx.fillRect(56, 56, W - 112, 236);
  // Subtle geometric sunrise accent arc
  ctx.fillStyle = 'rgba(217, 107, 39, 0.22)';
  ctx.beginPath();
  ctx.arc(W - 140, 280, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Accent bar below header
  ctx.fillStyle = accent;
  ctx.fillRect(56, 288, W - 112, 6);

  // Logo image inside clean rounded white badge
  const logoImg = await loadImage(settings.logo_url);
  if (logoImg) {
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, 104, 104, 132, 132, 18);
    ctx.fill();
    const pad = 10;
    const scale = Math.min((132 - pad * 2) / logoImg.width, (132 - pad * 2) / logoImg.height);
    const dw = logoImg.width * scale;
    const dh = logoImg.height * scale;
    ctx.drawImage(logoImg, 104 + (132 - dw) / 2, 104 + (132 - dh) / 2, dw, dh);
  }

  const brandTextX = logoImg ? 264 : 104;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(settings.business_name || 'Panorama Trip', brandTextX, 158);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.font = '500 22px "Manrope", system-ui, sans-serif';
  ctx.fillText(settings.tagline || 'Explore Nature. Enjoy The Journey.', brandTextX, 198);

  ctx.fillStyle = '#F7C59F';
  ctx.font = '700 20px "IBM Plex Mono", monospace';
  ctx.fillText(
    isEn ? 'OFFICIAL RESERVATION E-VOUCHER' : 'BUKTI RESERVASI RESMI (E-VOUCHER)',
    brandTextX,
    240,
  );

  // Booking Code & Status Highlight Box
  ctx.fillStyle = '#F5F1E8';
  drawRoundedRect(ctx, 104, 336, W - 208, 162, 16);
  ctx.fill();
  ctx.strokeStyle = '#E5DFD2';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#6B726E';
  ctx.font = '600 20px "Manrope", system-ui, sans-serif';
  ctx.fillText(isEn ? 'UNIQUE BOOKING CODE' : 'KODE BOOKING UNIK', 140, 382);

  ctx.fillStyle = primary;
  ctx.font = '700 48px "IBM Plex Mono", monospace';
  ctx.fillText(booking.Kode_Booking, 140, 444);

  ctx.fillStyle = '#4B5550';
  ctx.font = '500 19px "Manrope", system-ui, sans-serif';
  ctx.fillText(
    `${isEn ? 'Booked on' : 'Tanggal Pesan'}: ${(booking.Tanggal_Booking || '').slice(0, 10)}`,
    140,
    478,
  );

  // Right status labels
  ctx.textAlign = 'right';
  ctx.fillStyle = '#6B726E';
  ctx.font = '600 18px "Manrope", system-ui, sans-serif';
  ctx.fillText(isEn ? 'BOOKING STATUS' : 'STATUS BOOKING', W - 140, 382);
  ctx.fillStyle = accent;
  ctx.font = '700 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(booking.Status_Booking, W - 140, 422);
  ctx.fillStyle = '#141917';
  ctx.font = '600 20px "Manrope", system-ui, sans-serif';
  ctx.fillText(
    `${isEn ? 'Payment' : 'Pembayaran'}: ${booking.Status_Pembayaran}`,
    W - 140,
    464,
  );
  ctx.textAlign = 'left';

  // Section 1: Customer & Trip Details
  let y = 556;
  ctx.fillStyle = primary;
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(isEn ? 'Guest & Trip Details' : 'Detail Pelanggan & Perjalanan', 104, y);
  y += 22;
  ctx.strokeStyle = '#E5E1D8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(104, y);
  ctx.lineTo(W - 104, y);
  ctx.stroke();

  const detailRows: Array<[string, string, string, string]> = [
    [
      isEn ? 'Guest Name' : 'Nama Pelanggan',
      booking.Nama_Pelanggan,
      'WhatsApp',
      `+${booking.WhatsApp}`,
    ],
    [
      'Email',
      booking.Email || '-',
      isEn ? 'Travel Date' : 'Tanggal Perjalanan',
      booking.Tanggal_Perjalanan,
    ],
    [
      isEn ? 'Service Category' : 'Kategori Layanan',
      `${booking.Kategori}${booking.Sub_Kategori ? ` · ${booking.Sub_Kategori}` : ''}`,
      isEn ? 'Participants / Qty' : 'Peserta / Kuantitas',
      `${booking.Jumlah_Peserta} ${isEn ? 'guests' : 'orang'} · ${booking.Kuantitas}x`,
    ],
  ];

  y += 42;
  for (const [l1, v1, l2, v2] of detailRows) {
    ctx.fillStyle = '#6B726E';
    ctx.font = '600 18px "Manrope", system-ui, sans-serif';
    ctx.fillText(l1, 104, y);
    ctx.fillText(l2, W / 2 + 24, y);

    ctx.fillStyle = '#141917';
    ctx.font = '700 24px "Manrope", system-ui, sans-serif';
    const leftLines = wrapTextLines(ctx, v1, W / 2 - 140);
    const rightLines = wrapTextLines(ctx, v2, W / 2 - 140);
    leftLines.slice(0, 2).forEach((ln, idx) => ctx.fillText(ln, 104, y + 34 + idx * 30));
    rightLines.slice(0, 2).forEach((ln, idx) => ctx.fillText(ln, W / 2 + 24, y + 34 + idx * 30));

    y += 102;
  }

  // Selected Product full-width row
  ctx.fillStyle = '#6B726E';
  ctx.font = '600 18px "Manrope", system-ui, sans-serif';
  ctx.fillText(isEn ? 'Selected Package / Unit' : 'Paket Wisata / Armada Dipilih', 104, y);
  ctx.fillStyle = '#141917';
  ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
  const prodLines = wrapTextLines(ctx, booking.Nama_Produk, W - 208);
  prodLines.slice(0, 2).forEach((ln, idx) => ctx.fillText(ln, 104, y + 38 + idx * 36));
  y += 44 + prodLines.slice(0, 2).length * 36 + 22;

  if (booking.Permintaan_Khusus || booking.Catatan) {
    ctx.fillStyle = '#FAF9F6';
    drawRoundedRect(ctx, 104, y, W - 208, 130, 14);
    ctx.fill();
    ctx.strokeStyle = '#E5E1D8';
    ctx.stroke();

    ctx.fillStyle = '#6B726E';
    ctx.font = '600 18px "Manrope", system-ui, sans-serif';
    ctx.fillText(
      isEn ? 'Special Requests & Notes' : 'Permintaan Khusus & Catatan',
      132,
      y + 36,
    );
    ctx.fillStyle = '#2B332F';
    ctx.font = '500 21px "Manrope", system-ui, sans-serif';
    const combined = [booking.Permintaan_Khusus, booking.Catatan].filter(Boolean).join(' — ');
    const noteLines = wrapTextLines(ctx, combined, W - 264);
    noteLines.slice(0, 2).forEach((ln, idx) => ctx.fillText(ln, 132, y + 72 + idx * 30));
    y += 162;
  }

  // Cost Summary Box
  y = Math.max(y + 12, 1140);
  ctx.fillStyle = '#141917';
  drawRoundedRect(ctx, 104, y, W - 208, 224, 18);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = '600 20px "Manrope", system-ui, sans-serif';
  ctx.fillText(isEn ? 'Unit Rate' : 'Harga Satuan', 142, y + 54);
  ctx.fillText(isEn ? 'Quantity' : 'Kuantitas', 142, y + 96);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 22px "IBM Plex Mono", monospace';
  ctx.fillText(formatRupiah(booking.Harga), W - 142, y + 54);
  ctx.fillText(`${booking.Kuantitas}x`, W - 142, y + 96);
  ctx.textAlign = 'left';

  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(142, y + 124);
  ctx.lineTo(W - 142, y + 124);
  ctx.stroke();

  ctx.fillStyle = '#F7C59F';
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(isEn ? 'ESTIMATED TOTAL' : 'TOTAL ESTIMASI BIAYA', 142, y + 178);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 42px "IBM Plex Mono", monospace';
  ctx.fillText(formatRupiah(booking.Total), W - 142, y + 182);
  ctx.textAlign = 'left';

  // Verification Notice & Contact Footer
  const footerY = 1438;
  ctx.fillStyle = '#5B635F';
  ctx.font = '500 19px "Manrope", system-ui, sans-serif';
  const disclaimer = isEn
    ? 'Note: Please present this booking voucher during schedule & payment confirmation via our official WhatsApp admin. Reservations are finalized once payment is verified.'
    : 'Catatan: Tunjukkan bukti booking ini saat konfirmasi jadwal & pembayaran melalui WhatsApp admin resmi kami. Reservasi dinyatakan lunas setelah diverifikasi admin.';
  const dLines = wrapTextLines(ctx, disclaimer, W - 208);
  dLines.forEach((ln, idx) => ctx.fillText(ln, 104, footerY + idx * 28));

  ctx.strokeStyle = '#E5E1D8';
  ctx.beginPath();
  ctx.moveTo(104, 1554);
  ctx.lineTo(W - 104, 1554);
  ctx.stroke();

  const waDigits = normalizeWhatsAppNumber(settings.whatsapp_number);
  const waText = !isPlaceholderWhatsApp(settings.whatsapp_number)
    ? `WhatsApp: +${waDigits}`
    : 'WhatsApp Admin';
  ctx.fillStyle = '#141917';
  ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(settings.business_name || 'Panorama Trip', 104, 1598);
  ctx.fillStyle = '#5B635F';
  ctx.font = '500 18px "Manrope", system-ui, sans-serif';
  ctx.fillText(`${waText}  ·  ${settings.email || ''}  ·  ${settings.operating_hours || ''}`, 104, 1632);
  ctx.fillText(settings.address || '', 104, 1662);

  return canvas;
}

function triggerFileDownload(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function downloadVoucherPng(canvas: HTMLCanvasElement, bookingCode: string): void {
  triggerFileDownload(canvas.toDataURL('image/png'), `Panorama-Trip-${bookingCode}.png`);
}

export function downloadVoucherJpg(canvas: HTMLCanvasElement, bookingCode: string): void {
  triggerFileDownload(canvas.toDataURL('image/jpeg', 0.94), `Panorama-Trip-${bookingCode}.jpg`);
}

export function downloadVoucherPdf(canvas: HTMLCanvasElement, bookingCode: string): void {
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const imgData = canvas.toDataURL('image/jpeg', 0.95);
  pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297);
  pdf.save(`Panorama-Trip-${bookingCode}.pdf`);
}
