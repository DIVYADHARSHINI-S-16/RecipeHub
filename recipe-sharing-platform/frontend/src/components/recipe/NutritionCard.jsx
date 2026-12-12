import { FiActivity } from "react-icons/fi";

const NutritionCard = ({ nutrition }) => {
  if (!nutrition || nutrition.calories <= 0) return null;

  const { calories, protein, carbs, fat } = nutrition;
  const macroCalories = protein * 4 + carbs * 4 + fat * 9 || 1;
  const proteinPct = Math.round(((protein * 4) / macroCalories) * 100);
  const carbsPct = Math.round(((carbs * 4) / macroCalories) * 100);
  const fatPct = Math.max(0, 100 - proteinPct - carbsPct);

  const stats = [
    { label: "Calories", value: `${calories}`, unit: "kcal", accent: "text-primary-600" },
    { label: "Protein", value: `${protein}g`, unit: `${proteinPct}%`, accent: "text-emerald-600 dark:text-emerald-400" },
    { label: "Carbs", value: `${carbs}g`, unit: `${carbsPct}%`, accent: "text-amber-600 dark:text-amber-400" },
    { label: "Fat", value: `${fat}g`, unit: `${fatPct}%`, accent: "text-rose-600 dark:text-rose-400" },
  ];

  return (
    <div className="print:shadow-none print:border print:border-gray-300 print:bg-white bg-white dark:bg-gray-800 rounded-2xl shadow-md p-5 mt-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="print:text-black text-base font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
          <FiActivity className="text-primary-600" /> Nutrition Facts
        </h2>
        <span className="text-xs text-gray-400 dark:text-gray-500">Est. per serving</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-xl bg-gray-50 dark:bg-gray-900/70 px-3 py-2.5 text-center border border-gray-100 dark:border-gray-700/60"
          >
            <p className={`text-lg font-bold ${s.accent}`}>{s.value}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {s.label} <span className="text-[11px] opacity-75">({s.unit})</span>
            </p>
          </div>
        ))}
      </div>

      {/* Macro Breakdown Bar */}
      <div className="mt-4">
        <div className="w-full h-2 rounded-full overflow-hidden flex bg-gray-200 dark:bg-gray-700">
          <div className="bg-emerald-500 h-full" style={{ width: `${proteinPct}%` }} title={`Protein ${proteinPct}%`} />
          <div className="bg-amber-500 h-full" style={{ width: `${carbsPct}%` }} title={`Carbs ${carbsPct}%`} />
          <div className="bg-rose-500 h-full" style={{ width: `${fatPct}%` }} title={`Fat ${fatPct}%`} />
        </div>
        <div className="flex justify-between text-[11px] text-gray-400 dark:text-gray-500 mt-1.5">
          <span>Protein {proteinPct}%</span>
          <span>Carbs {carbsPct}%</span>
          <span>Fat {fatPct}%</span>
        </div>
      </div>
    </div>
  );
};

export default NutritionCard;
