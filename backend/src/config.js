import 'dotenv/config';

const env = process.env;
const isProd = env.NODE_ENV === 'production';

function secret(name, devFallback) {
  const v = env[name];
  if (v) return v;
  if (isProd) throw new Error(`${name} must be set in production`);
  return devFallback;
}

export const config = {
  env: env.NODE_ENV || 'development',
  isProd,
  isTest: env.NODE_ENV === 'test',
  port: Number(env.PORT) || 4000,
  dbFile: env.DB_FILE || './data/nook.db',
  logDir: env.LOG_DIR || './logs',
  logLevel: env.LOG_LEVEL || 'info',
  clientOrigin: env.CLIENT_ORIGIN || 'http://localhost:5173',
  jwtAccessSecret: secret('JWT_ACCESS_SECRET', 'dev-only-access-secret-change-me'),
  accessTtl: env.ACCESS_TTL || '15m',
  refreshTtlDays: Number(env.REFRESH_TTL_DAYS) || 30,
  bcryptRounds: Number(env.BCRYPT_ROUNDS) || 12,
  maxLoginAttempts: 5,
  lockMinutes: 15,
  taxRate: Number(env.TAX_RATE ?? 0.08),
  openHour: Number(env.OPEN_HOUR ?? 8),
  closeHour: Number(env.CLOSE_HOUR ?? 22),
  utcOffsetMin: Number(env.UTC_OFFSET_MIN ?? 300),
  pointsPerHour: 10,
  redeemPoints: 200,
};
