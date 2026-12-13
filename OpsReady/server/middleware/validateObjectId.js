const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

function validateObjectId(paramName = 'id') {
  return (req, _res, next) => {
    const value = req.params[paramName];

    if (!mongoose.isObjectIdOrHexString(value)) {
      return next(new AppError(`Invalid ${paramName} identifier.`, 400));
    }

    return next();
  };
}

module.exports = validateObjectId;
