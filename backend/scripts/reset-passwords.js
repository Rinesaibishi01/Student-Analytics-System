// npm run password: u jep llogarive demo fjalëkalimin SEED_PASSWORD nga .env, pa prekur të dhënat e tjera
const { sequelize, User } = require('../models');
const { hash } = require('../services/accounts');
const { demoUserIds } = require('./demo');

(async () => {
  const password = process.env.SEED_PASSWORD || '';
  if (password.length < 8) throw new Error('SEED_PASSWORD te .env duhet të ketë së paku 8 karaktere.');
  const [count] = await User.update(
    { password_hash: await hash(password) },
    { where: { id: await demoUserIds() } },
  );
  console.log(`U ndryshua fjalëkalimi për ${count} llogari demo.`);
  await sequelize.close();
})().catch((err) => {
  console.error('Nuk u ndryshua:', err.message || 'MySQL nuk është i ndezur (ndize nga XAMPP).');
  process.exit(1);
});
