// Cálculos y utilidades del resumen
const Resumen = {
  hoy() {
    const d = new Date();
    const mes = String(d.getMonth() + 1).padStart(2, "0");
    const dia = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${mes}-${dia}`;
  },

  // Filtra registros por periodo: "hoy", "mes" o "todo"
  filtrar(registros, periodo) {
    const hoy = this.hoy();
    if (periodo === "hoy") return registros.filter(r => r.fecha === hoy);
    if (periodo === "mes") return registros.filter(r => r.fecha.slice(0, 7) === hoy.slice(0, 7));
    return registros;
  },

  suma(registros) {
    return registros.reduce((total, r) => {
      if (typeof r.monto === "number") return total + r.monto;
      if (typeof r.total === "number") return total + r.total;
      return total;
    }, 0);
  },

  calcular(periodo) {
    const lavadasConfirmadas = (Storage.list("lavadas") || []).filter(r =>
      r.estado === undefined || r.estado === "confirmado" || r.estado === "pagado"
    );
    const lavadas = this.filtrar(lavadasConfirmadas, periodo);
    const gastos = this.filtrar(Storage.list("gastos") || [], periodo);
    const ingresos = this.suma(lavadas);
    const gastado = this.suma(gastos);
    return {
      lavadas, gastos,
      cantidad: lavadas.length,
      ingresos,
      gastado,
      ganancia: ingresos - gastado
    };
  },

  dinero(valor) {
    return new Intl.NumberFormat(CONFIG.LOCALE, {
      style: "currency", currency: CONFIG.CURRENCY, maximumFractionDigits: 0
    }).format(valor);
  },

  fechaLegible(iso) {
    const [y, m, d] = String(iso).split("-").map(Number);
    if (!y || !m || !d) return iso;
    return new Date(y, m - 1, d).toLocaleDateString(CONFIG.LOCALE, {
      day: "numeric", month: "short", year: "numeric"
    });
  }
};
