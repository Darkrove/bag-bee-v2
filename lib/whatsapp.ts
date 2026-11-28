export function createWhatsAppDraftUrl(phone: string, message: string) {
  const digits = phone.replace(/\D/g, "")
  const internationalPhone = digits.length === 10 ? `91${digits}` : digits

  return `https://wa.me/${internationalPhone}?text=${encodeURIComponent(message)}`
}
