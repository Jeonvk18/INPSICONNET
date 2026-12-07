import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

// Carga .env si existe (Node >= 20.12). No falla si no está.
try {
  process.loadEnvFile(path.join(root, '.env'));
} catch {
  // sin .env: se usan los valores por defecto
}

export const config = {
  root,
  port: Number(process.env.PORT || 3000),
  host: process.env.HOST || 'localhost',
  databaseFile: process.env.DATABASE_FILE || path.join(root, 'data', 'inpsiconnet.db'),
  sessionTtlHours: Number(process.env.SESSION_TTL_HOURS || 8),
  isProduction: process.env.NODE_ENV === 'production',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@inpsiconnet.org',
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin1234!',
  adminName: process.env.ADMIN_NAME || 'Administrador',
};
