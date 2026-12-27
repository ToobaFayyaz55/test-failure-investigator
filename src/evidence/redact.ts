/**
 * Evidence leaves this computer when a hosted model is used, so secrets are removed when it is collected,
 * not when it is sent. The key stays visible: "password": "[removed]" still shows that the field exists.
 */
const SECRET_KEYS = 'password|current_password|new_password|access_token|refresh_token|token|authorization|api_key|secret|totp_secret|cvv|credit_card_number';

export function redact(text: string): string {
  return text
    .replace(new RegExp(`("(?:${SECRET_KEYS})"\\s*:\\s*)"[^"]*"`, 'gi'), '$1"[removed]"')
    .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]*/g, '[removed token]')
    .replace(/\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}/g, '[removed password hash]')
    .replace(/Bearer\s+[\w.~+/-]+=*/gi, 'Bearer [removed]')
    .replace(/([?&](?:token|access_token|key|api_key)=)[^&\s"]+/gi, '$1[removed]')
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, (email) => (email.endsWith('@example.com') ? email : '[removed email]'));
}
