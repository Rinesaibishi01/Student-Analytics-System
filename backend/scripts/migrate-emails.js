// Kalon llogaritë ekzistuese te formati emri.mbiemri@studentix.net. Fjalëkalimet nuk preken; mund të përsëritet pa rrezik.
const { Op } = require('sequelize');
const { sequelize, User } = require('../models');
const { emailBase, matchesName, nextEmail } = require('../services/emails');
const { ADMIN } = require('./demo');

module.exports = async function migrateEmails() {
  let count = 0;
  await sequelize.transaction(async (transaction) => {
    const [admins] = await User.update({ email: ADMIN }, { where: { email: 'admin@studentix.test', role: 'admin' }, transaction });
    count += admins;
    const users = await User.findAll({ where: { role: { [Op.in]: ['student', 'professor'] } }, order: [['id', 'ASC']], transaction });
    for (const user of users) {
      let base;
      try {
        base = emailBase(user.firstname, user.lastname);
      } catch {
        console.log(`Pa ndryshim (emri nuk ka shkronja latine): ${user.email}`);
        continue;
      }
      if (matchesName(user.email, base)) continue;
      const email = await nextEmail(user.firstname, user.lastname, transaction);
      console.log(`${user.email} -> ${email}`);
      await user.update({ email }, { transaction });
      count += 1;
    }
  });
  if (count) console.log(`U ndryshuan ${count} email-a në formatin emri.mbiemri@studentix.net.`);
  return count;
};
