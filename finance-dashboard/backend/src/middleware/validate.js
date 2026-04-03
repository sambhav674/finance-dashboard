/**
 * @param {Record<string, { required?: boolean, type?: string, minLength?: number, maxLength?: number, min?: number, max?: number, enum?: string[] }>} schema
 */
export function validate(schema) {
  return (req, res, next) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const details = [];

    for (const [field, rules] of Object.entries(schema)) {
      const val = body[field];
      const has = val !== undefined && val !== null && String(val).trim() !== '';

      if (rules.required && !has) {
        details.push(`${field} is required`);
        continue;
      }
      if (!has && !rules.required) continue;

      if (rules.type === 'string' && typeof val !== 'string') {
        details.push(`${field} must be a string`);
        continue;
      }
      if (rules.type === 'number') {
        const n = typeof val === 'number' ? val : Number(val);
        if (Number.isNaN(n)) {
          details.push(`${field} must be a number`);
          continue;
        }
        if (rules.min !== undefined && n < rules.min) {
          details.push(`${field} must be at least ${rules.min}`);
        }
        if (rules.max !== undefined && n > rules.max) {
          details.push(`${field} must be at most ${rules.max}`);
        }
      }
      if (rules.type === 'email' && typeof val === 'string') {
        const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
        if (!ok) details.push(`${field} must be a valid email`);
      }
      if (rules.minLength && String(val).length < rules.minLength) {
        details.push(`${field} must be at least ${rules.minLength} characters`);
      }
      if (rules.maxLength && String(val).length > rules.maxLength) {
        details.push(`${field} must be at most ${rules.maxLength} characters`);
      }
      if (rules.enum && !rules.enum.includes(val)) {
        details.push(`${field} must be one of: ${rules.enum.join(', ')}`);
      }
    }

    if (details.length) {
      return res.status(400).json({ error: 'Validation failed', details });
    }
    next();
  };
}
