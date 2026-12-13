const mongoose = require('mongoose');
const invalid = () => { throw Object.assign(new Error('Cursor không hợp lệ.'), { statusCode: 400 }); };
function encode(message, field = 'createdAt') {
  return Buffer.from(JSON.stringify({ time: new Date(message[field]).toISOString(), id: String(message._id) })).toString('base64url');
}
function decode(value) {
  try {
    if (typeof value !== 'string' || value.length > 300 || !/^[\w-]+$/.test(value)) return invalid();
    const cursor = JSON.parse(Buffer.from(value, 'base64url').toString());
    if (typeof cursor.time !== 'string' || !Number.isFinite(Date.parse(cursor.time)) || !mongoose.isObjectIdOrHexString(cursor.id)) return invalid();
    return { time: new Date(cursor.time), id: new mongoose.Types.ObjectId(cursor.id) };
  } catch { return invalid(); }
}
function range(value, field = 'createdAt', direction = '$lt') {
  const cursor = decode(value);
  return { $or: [{ [field]: { [direction]: cursor.time } }, { [field]: cursor.time, _id: { [direction]: cursor.id } }] };
}
module.exports = { encode, range };
