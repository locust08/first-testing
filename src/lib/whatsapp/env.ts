export function getWhatsAppPhoneNumber(): string | null {
  const value = process.env.NEXT_PUBLIC_WHATSAPP_PHONE_NUMBER?.trim();
  return value && value.length > 0 ? value : null;
}
