// Shared across a user's tabs and reconnects. Use a shared store for multiple server instances.
const windows = new Map();
const timer = setInterval(() => {
  const now = Date.now();
  for (const [key, value] of windows) if (now - value.start >= 60000) windows.delete(key);
}, 60000);
timer.unref();
module.exports = userId => {
  const key = String(userId), now = Date.now();
  let window = windows.get(key);
  if (!window || now - window.start >= 60000) {
    window = { start: now, count: 0 };
    windows.set(key, window);
  }
  if (++window.count > 180) throw Object.assign(new Error('Bạn thao tác quá nhanh. Vui lòng thử lại sau.'), { statusCode: 429 });
};
