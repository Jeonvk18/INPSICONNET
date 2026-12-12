import { app } from './src/app.js';
import { config } from './src/config.js';
import { db } from './src/db.js';

const server = app.listen(config.port, config.host, () => {
  console.log(`\n  INPSICONNET`);
  console.log(`  Sitio:    http://${config.host}:${config.port}/`);
  console.log(`  Admin:    http://${config.host}:${config.port}/admin`);
  console.log(`  API:      http://${config.host}:${config.port}/api/salud`);
  console.log(`  Entorno:  ${config.isProduction ? 'producción' : 'desarrollo'}\n`);

  if (config.isProduction && process.env.TRUST_PROXY !== '1') {
    console.warn(
      '  Aviso: TRUST_PROXY no está activo. Detrás de un proxy inverso, req.ip será la IP del\n' +
        '  proxy y los límites de intentos se compartirán entre todos los usuarios.\n'
    );
  }
});

function cerrar(senal) {
  console.log(`\n${senal}: cerrando servidor…`);
  server.close(() => {
    try {
      db.close();
    } catch {
      // ya cerrada
    }
    process.exit(0);
  });
  // Si alguna conexión no se cierra, forzar a los 5 segundos.
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on('SIGINT', () => cerrar('SIGINT'));
process.on('SIGTERM', () => cerrar('SIGTERM'));
