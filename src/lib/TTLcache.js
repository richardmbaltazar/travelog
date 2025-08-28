class TTLCache {
  constructor() {
    this.map = new Map();
  }

  set(key, value, expiresMs, validMs = 0) {
    const expiresAt = Date.now() + expiresMs;
    const validAt = Date.now() + validMs;
    this.map.set(key, { value, expiresAt, validAt });
  }

  async get(key) {
    const item = this.map.get(key);
    if (!item) {
      return null;
    }
    if (Date.now() > item.expiresAt) {
      this.map.delete(key);
      return null;
    }
    if (Date.now() < item.validAt) {
      const waitTime = item.validAt - Date.now();
      await new Promise((resolve) => setTimeout(resolve, waitTime));
    }
    return item.value;
  }
}

export const MapsPageToken = new TTLCache();
