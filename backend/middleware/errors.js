class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const notFound = (req, res) => res.status(404).json({ message: 'Kjo rrugë nuk ekziston.' });

// Një vend i vetëm për gabimet: përdoruesi merr mesazh të qartë, detajet teknike mbeten në server.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message, details: err.details });
  }
  if (err.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({ message: 'Ky shënim ekziston tashmë.' });
  }
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(409).json({ message: 'Veprimi nuk lejohet: ka të dhëna të lidhura ose lidhja nuk ekziston.' });
  }
  if (err.name === 'SequelizeValidationError') {
    return res.status(400).json({ message: 'Të dhëna të pavlefshme.' });
  }
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'JSON i pavlefshëm.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Skedari është shumë i madh.' });
  console.error(`[${req.method} ${req.path}]`, err);
  return res.status(500).json({ message: 'Ndodhi një gabim në server.' });
};

module.exports = { HttpError, notFound, errorHandler };
