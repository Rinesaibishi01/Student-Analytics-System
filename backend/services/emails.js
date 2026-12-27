// Email-i zyrtar krijohet nga emri: emri.mbiemri@studentix.net. Kur emri përsëritet shtohet numër: arta.gashi2@…
const { Op } = require('sequelize');
const { User } = require('../models');
const { HttpError } = require('../middleware/errors');

const DOMAIN = 'studentix.net';
// Shkronjat që NFD nuk i ndan në shkronjë + shenjë
const SPECIAL = { đ: 'd', ł: 'l', ø: 'o', ß: 'ss', æ: 'ae', œ: 'oe', ı: 'i' };

// "Përparim" → "perparim", "Ç" → "c"; hapësirat dhe shenjat hiqen
const slug = (value) => value.toLowerCase().replace(/[đłøßæœı]/g, (c) => SPECIAL[c])
  .normalize('NFD').replace(/[^a-z]/g, '').slice(0, 45);

function emailBase(firstname, lastname) {
  const parts = [slug(firstname), slug(lastname)];
  if (parts.includes('')) throw new HttpError(400, 'Emri dhe mbiemri duhet të kenë shkronja latine, që të krijohet email-i.');
  return parts.join('.');
}

// A i përgjigjet email-i emrit (me ose pa numër në fund)?
const matchesName = (email, base) => new RegExp(`^${base.replace('.', '\\.')}\\d*@${DOMAIN.replace('.', '\\.')}$`).test(email);

async function nextEmail(firstname, lastname, transaction) {
  const base = emailBase(firstname, lastname);
  const rows = await User.findAll({ attributes: ['email'], where: { email: { [Op.like]: `${base}%@${DOMAIN}` } }, transaction });
  const taken = new Set(rows.map((r) => r.email));
  let email = `${base}@${DOMAIN}`;
  for (let n = 2; taken.has(email); n += 1) email = `${base}${n}@${DOMAIN}`;
  return email;
}

module.exports = { DOMAIN, slug, emailBase, matchesName, nextEmail };
