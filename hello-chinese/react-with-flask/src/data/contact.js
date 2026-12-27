export function validEmail(email) {
  const [local, domain, extra] = email.split("@");
  if (email.length > 254 || !local || local.length > 64 || !domain || extra !== undefined) return false;
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local) || /^\.|\.\.|\.$/.test(local)) return false;
  return domain.includes(".") && domain.split(".").every(part =>
    /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part)
  );
}

export function validPhone(number) {
  const phone = number.trim().replace(/[\u00a0\u202f\u3000]/g, " ");
  const digits = phone.replace(/\D/g, "").length;
  return /^\+?[0-9 ().-]+$/.test(phone) && digits >= 7 && digits <= 15;
}
