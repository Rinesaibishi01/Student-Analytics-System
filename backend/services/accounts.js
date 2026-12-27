const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { sequelize, User, Student, Professor } = require('../models');
const { HttpError } = require('../middleware/errors');
const { emailBase, matchesName, nextEmail } = require('./emails');

const hash = (plain) => bcrypt.hash(plain, 10);
const temporaryPassword = () => crypto.randomBytes(9).toString('base64url');
const newStudentNumber = () => `ST${crypto.randomInt(100000, 1000000)}`;

// Llogaria dhe profili krijohen bashkë: ose të dyja, ose asnjëra.
// Email-i krijohet nga emri; vetëm skriptat (admini, testet) e japin vetë.
async function createAccount(role, data, plain) {
  const password = plain || temporaryPassword();
  const password_hash = await hash(password);
  return sequelize.transaction(async (transaction) => {
    const { firstname, lastname, email = await nextEmail(data.firstname, data.lastname, transaction), ...profile } = data;
    const user = await User.create({ firstname, lastname, email, password_hash, role }, { transaction });
    const Profile = { student: Student, professor: Professor }[role];
    const row = Profile ? await Profile.create({ ...profile, user_id: user.id }, { transaction }) : null;
    return { user, profile: row, temporaryPassword: plain ? undefined : password };
  });
}

async function updateAccount(Profile, id, data) {
  const row = await Profile.findByPk(id);
  if (!row) throw new HttpError(404, 'Shënimi nuk u gjet.');
  const { firstname, lastname, ...profile } = data;
  return sequelize.transaction(async (transaction) => {
    const user = await User.findByPk(row.user_id, { transaction });
    // Email-i ndryshon vetëm kur ndryshon emri
    const email = matchesName(user.email, emailBase(firstname, lastname)) ? user.email : await nextEmail(firstname, lastname, transaction);
    const emailChanged = email !== user.email;
    await user.update({ firstname, lastname, email }, { transaction });
    await row.update(profile, { transaction });
    return { email, emailChanged };
  });
}

async function deleteAccount(Profile, id) {
  const row = await Profile.findByPk(id);
  if (!row) throw new HttpError(404, 'Shënimi nuk u gjet.');
  // Profili fshihet vetë nga ON DELETE CASCADE
  await User.destroy({ where: { id: row.user_id } });
}

module.exports = { hash, temporaryPassword, createAccount, updateAccount, deleteAccount, newStudentNumber };
