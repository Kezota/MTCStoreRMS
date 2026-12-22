import {
  Area,
  AreaChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import { formatRupiah } from "@/lib/utils";

interface ChartDataPoint {
  date: string;
  sales: number;
  modal: number;
  profit: number;
  transaksi: number;
}

interface ChartsProps {
  dailySeries: ChartDataPoint[];
  startDate: string;
  endDate: string;
}

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-1.5 sm:p-3 rounded-lg border border-gray-200 shadow-lg">
        <p className="text-xs sm:text-sm font-semibold text-gray-900">
          {payload[0].payload.date}
        </p>
        {payload.map((entry: any, index: number) => (
          <p key={index} style={{ color: entry.color }} className="text-xs">
            {entry.name}:{" "}
            {entry.name === "Transaksi"
              ? entry.value
              : formatRupiah(entry.value)}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export const Charts = ({ dailySeries, startDate, endDate }: ChartsProps) => {
  return (
    <div className="grid grid-cols-2 gap-1.5 sm:gap-3 lg:gap-4">
      {/* Sales & Profit Trend */}
      <div className="bg-white rounded-xl border border-slate-200 min-w-0 p-1.5 sm:p-4 lg:p-5 shadow-sm">
        <h3 className="text-[11px] sm:text-sm lg:text-base font-semibold text-gray-900 mb-1 sm:mb-3">
          Penjualan & Profit
        </h3>
        <p className="hidden sm:block text-xs text-gray-500 mb-2 sm:mb-3">
          {startDate} — {endDate}
        </p>
        <div className="h-44 sm:h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dailySeries}>
              <defs>
                <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#eef2f7" />
              <XAxis
                dataKey="date"
                minTickGap={8}
                tick={{ fontSize: 10 }}
                stroke="#9ca3af"
                tickFormatter={(value: string) =>
                  value.split("-").reverse().slice(0, 2).join("/")
                }
              />
              <YAxis
                width={30}
                tick={{ fontSize: 10 }}
                stroke="#9ca3af"
                tickFormatter={(value) =>
                  `${(value / 1000000).toLocaleString("id-ID", { maximumFractionDigits: 1 })}jt`
                }
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="sales"
                stroke="#3b82f6"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorSales)"
                name="Penjualan"
              />
              <Area
                type="monotone"
                dataKey="profit"
                stroke="#10b981"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorProfit)"
                name="Profit"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Transaction Count */}
      <div className="bg-white rounded-xl border border-slate-200 min-w-0 p-1.5 sm:p-4 lg:p-5 shadow-sm">
        <h3 className="text-[11px] sm:text-sm lg:text-base font-semibold text-gray-900 mb-1 sm:mb-3">
          Transaksi per Hari
        </h3>
        <p className="hidden sm:block text-xs text-gray-500 mb-2 sm:mb-3">
          {startDate} — {endDate}
        </p>
        <div className="h-44 sm:h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dailySeries}>
              <CartesianGrid vertical={false} stroke="#eef2f7" />
              <XAxis
                dataKey="date"
                minTickGap={8}
                tick={{ fontSize: 10 }}
                stroke="#9ca3af"
                tickFormatter={(value: string) =>
                  value.split("-").reverse().slice(0, 2).join("/")
                }
              />
              <YAxis width={20} tick={{ fontSize: 10 }} stroke="#9ca3af" allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar
                dataKey="transaksi"
                fill="#8b5cf6"
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
                name="Transaksi"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
