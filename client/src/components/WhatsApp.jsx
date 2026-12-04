import { CONTACT } from '../utils';

export const whatsappLink = (message) => `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(message)}`;

export const WhatsAppIcon = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2a10 10 0 0 0-8.6 15.100L2 22l5-1.300A10 10 0 1 0 12 2zm0 18.200a8.200 8.200 0 0 1-4.200-1.200l-.3-.2-3 .8.800-2.900-.2-.3A8.200 8.200 0 1 1 12 20.200zm4.500-6.100c-.2-.1-1.5-.7-1.700-.8-.2-.1-.4-.1-.6.100l-.8 1c-.1.200-.3.200-.5.100-.7-.3-1.400-.7-2-1.200-.5-.5-1-1.100-1.400-1.700-.1-.2 0-.4.100-.5l.4-.4.200-.4c.1-.2 0-.3 0-.4l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.100-.7.300-.2.300-.9.9-.9 2.100s.9 2.500 1 2.600c.1.2 1.800 2.700 4.300 3.800 1.600.7 2.200.7 3 .6.5-.1 1.5-.6 1.700-1.200.2-.6.2-1.100.100-1.200 0-.1-.2-.2-.5-.3z" />
  </svg>
);

/** Floating chat button on every shop page. */
export default function WhatsAppButton() {
  if (!CONTACT.whatsapp) return null;
  return (
    <a className="wa-float" href={whatsappLink("Hello Minahkin's Closet, I have a question.")} target="_blank" rel="noreferrer" aria-label="Chat with us on WhatsApp">
      <WhatsAppIcon />
    </a>
  );
}
