const { version } = require('./package.json');
const app = require('./app');
const { port } = require('./config/env');
const { sequelize } = require('./models');
const events = require('./services/events');

async function main() {
  await sequelize.authenticate();
  await sequelize.sync();
  let mode = 'direkt';
  try {
    mode = await events.start();
  } catch (err) {
    console.error('Kafka nuk u lidh, vazhdohet pa të:', err.message);
    await events.stop();
  }
  // Express 5 e kalon gabimin te ky funksion, p.sh. kur porti është i zënë
  const server = app.listen(port, (err) => {
    if (err) {
      console.error(err.code === 'EADDRINUSE'
        ? `Porti ${port} është i zënë: një server i vjetër është ende ndezur. Kliko dy herë NISE-PROJEKTIN.bat, që e mbyll dhe e nis të riun.`
        : `Serveri nuk u nis: ${err.message}`);
      process.exit(1);
    }
    console.log(`Serveri punon në http://localhost:${port} (versioni ${version}, ngjarjet: ${mode})`);
  });
  const shutdown = () => server.close(async () => {
    await events.stop();
    await sequelize.close();
    process.exit(0);
  });
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Serveri nuk u nis:', err.message);
  console.error('Kontrollo që MySQL të jetë i ndezur dhe që "npm run setup" të jetë ekzekutuar.');
  process.exit(1);
});
