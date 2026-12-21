import { WHATSAPP_NUMBER } from './constants';

/**
 * Generate a WhatsApp deep link with a pre-filled message.
 * @param message - The message text to pre-fill (will be URL-encoded)
 * @returns A full `wa.me` URL string
 * @example getWhatsAppLink("Hello, I want to book a consultation")
 * // "https://wa.me/+201080044424?text=Hello%2C%20I%20want%20to%20book%20a%20consultation"
 */
export function getWhatsAppLink(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
