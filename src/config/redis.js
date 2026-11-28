const redis = require('ioredis');

const cacheInstace = new redis(process.env.REDIS_URI);

module.exports = cacheInstace;