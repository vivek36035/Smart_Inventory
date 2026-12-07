const mongoose = require('mongoose');

/**
 * Runs a database operation inside a MongoDB ACID transaction when connected to
 * a replica set / MongoDB Atlas. If connected to a standalone local MongoDB
 * server (which does not support multi-document transactions), it transparently
 * executes the callback without a session.
 */
const runWithOptionalTransaction = async (workFn) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await workFn(session);
    });
    return result;
  } catch (error) {
    const isStandaloneError =
      error.code === 20 ||
      (error.message &&
        error.message.includes('Transaction numbers are only allowed on a replica set member'));

    if (isStandaloneError) {
      return await workFn(null);
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

module.exports = { runWithOptionalTransaction };
