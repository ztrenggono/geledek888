const units = {
  ms: 1,
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000
};

const ttlToMs = (ttl) => {
  if (!ttl) return 0;
  if (!Number.isNaN(Number(ttl))) {
    return Number(ttl);
  }
  const match = ttl.match(/^(\d+)(ms|s|m|h|d)$/i);
  if (!match) {
    throw new Error(`Invalid TTL format: ${ttl}`);
  }
  const [, value, unit] = match;
  return Number(value) * units[unit.toLowerCase()];
};

module.exports = {
  ttlToMs
};
