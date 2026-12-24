// Tarjeta reutilizable para mostrar estadísticas numéricas
export function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white dark:bg-gray-900/70 backdrop-blur border border-gray-200 dark:border-gray-800 rounded-2xl p-4 shadow-xl shadow-gray-200/40 dark:shadow-black/40">
      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
        {label}
      </p>
      <p className="text-4xl font-bold bg-gradient-to-br from-pink-600 to-rose-600 dark:from-pink-400 dark:to-rose-400 bg-clip-text text-transparent">
        {value.toLocaleString("es-AR")}
      </p>
    </div>
  );
}
