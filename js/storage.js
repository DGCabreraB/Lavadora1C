// Capa de datos: guarda lavadas y gastos en el navegador (localStorage)
const Storage = {
  _read() {
    try {
      const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
      const data = raw ? JSON.parse(raw) : {};
      return {
        lavadas: Array.isArray(data.lavadas) ? data.lavadas : [],
        gastos: Array.isArray(data.gastos) ? data.gastos : []
      };
    } catch (e) {
      return { lavadas: [], gastos: [] };
    }
  },

  _write(data) {
    try { localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(data)); } catch (e) {}
  },

  _id() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  },

  list(tipo) {
    return this._read()[tipo] || [];
  },

  add(tipo, registro) {
    const data = this._read();
    data[tipo].push({ id: this._id(), ...registro });
    this._write(data);
  },

  update(tipo, id, cambios) {
    const data = this._read();
    data[tipo] = data[tipo].map(registro =>
      registro.id === id ? { ...registro, ...cambios } : registro
    );
    this._write(data);
  },

  remove(tipo, id) {
    const data = this._read();
    data[tipo] = data[tipo].filter(r => r.id !== id);
    this._write(data);
  }
};
