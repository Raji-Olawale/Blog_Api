export const rateLimitConfig = {
  general: {
    windowMs: 15 * 60 * 1000,
    limit: 100,
  },
  login: {
    windowMs: 15 * 60 * 1000,
    limit: 10,
  },
  register: {
    windowMs: 60 * 60 * 1000,
    limit: 5,
  },
  password: {
    windowMs: 15 * 60 * 1000,
    limit: 10,
  },
} as const;
