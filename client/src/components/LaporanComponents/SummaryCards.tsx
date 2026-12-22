import type { ReactNode } from "react";
import { CalendarDays, Sun } from "lucide-react";
import { formatRupiah } from "@/lib/utils";

interface SummaryData {
  totalSales: number;
  totalModal: number;
  totalGross: number;
  totalProfit: number;
  totalTransaksi: number;
  totalBarangMasuk: number;
  totalDiskon: number;
  todaySales: number;
  todayGross: number;
  todayProfit: number;
  todayModal: number;
  todayTransaksi: number;
  cashTotal: number;
  transferTotal: number;
  transferBNITotal: number;
  transferBRITotal: number;
  transferMandiriTotal: number;
  todayCashTotal: number;
  todayTransferTotal: number;
  todayTransferBNITotal: number;
  todayTransferBRITotal: number;
  todayTransferMandiriTotal: number;
}

interface YearSummaryData {
  totalSales: number;
  totalModal: number;
  totalGross: number;
  totalProfit: number;
  totalTransaksi: number;
  totalBarangMasuk: number;
  cashTotal: number;
  transferTotal: number;
  transferBNITotal: number;
  transferBRITotal: number;
  transferMandiriTotal: number;
}

interface SummaryCardsProps {
  summary: SummaryData;
  yearSummary: YearSummaryData;
  // Name of the period picked in the filter, e.g. "30 Hari"
  periodName: string;
}

// Light tile for the "Ringkasan Periode" card
const Tile = ({
  label,
  value,
  dot,
  highlight = false,
}: {
  label: string;
  value: string;
  dot: string;
  highlight?: boolean;
}) => (
  <div
    className={`rounded-lg border p-2.5 sm:p-3 ${
      highlight
        ? "border-emerald-200 bg-emerald-50"
        : "border-slate-200 bg-slate-50/60"
    }`}
  >
    <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
      <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
      {label}
    </p>
    <p
      className={`mt-1 text-sm sm:text-base font-semibold break-words ${
        highlight ? "text-emerald-700" : "text-slate-900"
      }`}
    >
      {value}
    </p>
  </div>
);

const GroupTitle = ({ children }: { children: ReactNode }) => (
  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
    {children}
  </p>
);

// Translucent tile for the coloured cards
const GlassTile = ({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) => (
  <div className="rounded-lg bg-white/10 p-2.5 ring-1 ring-white/15">
    <p className="text-xs opacity-80">{label}</p>
    <p className={`mt-0.5 text-sm ${strong ? "font-bold" : "font-semibold"}`}>
      {value}
    </p>
  </div>
);

const Row = ({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) => (
  <div className="flex items-center justify-between gap-2 py-1.5 text-sm">
    <span className="opacity-75">{label}</span>
    <span className={strong ? "font-bold" : "font-semibold"}>{value}</span>
  </div>
);

// Only the period picked in the filter is tinted, so the eye finds it
const COLUMNS = [
  { head: "", cell: "" },
  { head: "!bg-amber-200", cell: "bg-amber-50" },
  { head: "", cell: "" },
];

// Phones: the three summaries side by side in one table, amounts in rupiah
const SummaryTable = ({
  summary: s,
  yearSummary: y,
  periodName,
}: SummaryCardsProps) => {
  const headings = [
    ["Hari ini", ""],
    [periodName, "pilihan"],
    ["Tahun ini", ""],
  ];
  const groups: [string, [string, number | null, number, number][]][] = [
    [
      "Uang (Rp)",
      [
        ["Pemasukan", s.todaySales, s.totalSales, y.totalSales],
        ["Modal", s.todayModal, s.totalModal, y.totalModal],
        ["Laba Kotor", s.todayGross, s.totalGross, y.totalGross],
        ["Laba Bersih", s.todayProfit, s.totalProfit, y.totalProfit],
      ],
    ],
    [
      "Dibayar pakai (Rp)",
      [
        ["Cash", s.todayCashTotal, s.cashTotal, y.cashTotal],
        ["TF BNI", s.todayTransferBNITotal, s.transferBNITotal, y.transferBNITotal],
        ["TF BRI", s.todayTransferBRITotal, s.transferBRITotal, y.transferBRITotal],
        ["TF Mandiri", s.todayTransferMandiriTotal, s.transferMandiriTotal, y.transferMandiriTotal],
        ["Total TF", s.todayTransferTotal, s.transferTotal, y.transferTotal],
      ],
    ],
    [
      "Jumlah HP",
      [
        ["Terjual", s.todayTransaksi, s.totalTransaksi, y.totalTransaksi],
        ["Masuk", null, s.totalBarangMasuk, y.totalBarangMasuk],
      ],
    ],
  ];

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white md:hidden">
      <table className="w-full text-[11px] tabular-nums">
        <thead>
          <tr>
            <th></th>
            {headings.map(([title, note], i) => (
              <th
                key={i}
                className={`px-1.5 py-1.5 text-right text-xs font-bold leading-tight text-slate-800 last:pr-2 ${COLUMNS[i].head}`}
              >
                {title}
                {note && (
                  <span className="block text-[10px] font-medium opacity-80">
                    {note}
                  </span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        {groups.map(([title, rows]) => (
          <tbody key={title}>
            <tr>
              <th
                colSpan={4}
                className="border-y border-slate-200 bg-slate-100 px-2 py-1 text-left text-[10px] font-semibold uppercase tracking-wide text-slate-500"
              >
                {title}
              </th>
            </tr>
            {rows.map(([label, ...values]) => {
              const strong = label === "Laba Bersih" || label === "Total TF";
              return (
                <tr key={label} className="border-b border-slate-100">
                  <th
                    className={`whitespace-nowrap px-2 py-1.5 text-left ${
                      strong
                        ? "font-bold text-slate-900"
                        : "font-medium text-slate-600"
                    }`}
                  >
                    {label}
                  </th>
                  {values.map((value, i) => (
                    <td
                      key={i}
                      className={`whitespace-nowrap px-1.5 py-1.5 text-right last:pr-2 ${
                        strong ? "font-bold" : ""
                      } ${COLUMNS[i].cell} ${
                        label === "Laba Bersih"
                          ? "text-emerald-700"
                          : "text-slate-900"
                      }`}
                    >
                      {value === null
                        ? "–"
                        : value.toLocaleString("id-ID")}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
    </div>
  );
};

export const SummaryCards = (props: SummaryCardsProps) => {
  const { summary, yearSummary } = props;
  return (
    <>
    <SummaryTable {...props} />
    <div className="hidden md:grid grid-cols-1 lg:grid-cols-3 gap-2 sm:gap-3 lg:gap-4">
      {/* Ringkasan Periode */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 lg:p-5 shadow-sm">
        <h3 className="text-sm lg:text-base font-semibold text-slate-900 mb-3">
          Ringkasan Periode
        </h3>
        <div className="space-y-3">
          <div>
            <GroupTitle>Keuangan</GroupTitle>
            <div className="grid grid-cols-2 gap-2">
              <Tile
                label="Pemasukan"
                value={formatRupiah(summary.totalSales)}
                dot="bg-blue-500"
              />
              <Tile
                label="Total Modal"
                value={formatRupiah(summary.totalModal)}
                dot="bg-orange-400"
              />
              <Tile
                label="Laba Kotor"
                value={formatRupiah(summary.totalGross)}
                dot="bg-purple-500"
              />
              <Tile
                label="Laba Bersih"
                value={formatRupiah(summary.totalProfit)}
                dot="bg-emerald-500"
                highlight
              />
            </div>
          </div>
          <div>
            <GroupTitle>Aktivitas</GroupTitle>
            <div className="grid grid-cols-2 gap-2">
              <Tile
                label="Transaksi"
                value={`${summary.totalTransaksi} transaksi`}
                dot="bg-slate-400"
              />
              <Tile
                label="Barang Masuk"
                value={`${summary.totalBarangMasuk} barang`}
                dot="bg-indigo-500"
              />
            </div>
          </div>
          <div>
            <GroupTitle>Pembayaran</GroupTitle>
            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 px-3">
              <Row label="Cash" value={formatRupiah(summary.cashTotal)} />
              <Row
                label="Transfer BNI"
                value={formatRupiah(summary.transferBNITotal)}
              />
              <Row
                label="Transfer BRI"
                value={formatRupiah(summary.transferBRITotal)}
              />
              <Row
                label="Transfer Mandiri"
                value={formatRupiah(summary.transferMandiriTotal)}
              />
              <Row
                label="Total Transfer"
                value={formatRupiah(summary.transferTotal)}
                strong
              />
            </div>
          </div>
        </div>
      </div>

      {/* Hari Ini */}
      <div className="flex flex-col bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-xl p-3 sm:p-4 lg:p-5 shadow-md">
        <h3 className="flex items-center gap-2 text-sm lg:text-base font-semibold">
          <Sun className="h-4 w-4 text-amber-300" />
          Hari Ini
        </h3>
        <p className="mt-3 text-xs text-blue-100">Pemasukan</p>
        <p className="text-2xl lg:text-3xl font-bold">
          {formatRupiah(summary.todaySales)}
        </p>
        <p className="text-xs text-blue-100">
          {summary.todayTransaksi} transaksi
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <GlassTile
            label="Total Modal"
            value={formatRupiah(summary.todayModal)}
          />
          <GlassTile
            label="Laba Kotor"
            value={formatRupiah(summary.todayGross)}
          />
          <div className="col-span-2">
            <GlassTile
              label="Laba Bersih"
              value={formatRupiah(summary.todayProfit)}
              strong
            />
          </div>
        </div>

        <div className="mt-auto pt-4">
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-blue-100/80">
            Pembayaran
          </p>
          <div className="divide-y divide-white/15 rounded-lg bg-white/10 px-3 ring-1 ring-white/15">
            <Row label="Cash" value={formatRupiah(summary.todayCashTotal)} />
            <Row
              label="Transfer BNI"
              value={formatRupiah(summary.todayTransferBNITotal)}
            />
            <Row
              label="Transfer BRI"
              value={formatRupiah(summary.todayTransferBRITotal)}
            />
            <Row
              label="Transfer Mandiri"
              value={formatRupiah(summary.todayTransferMandiriTotal)}
            />
            <Row
              label="Total Transfer"
              value={formatRupiah(summary.todayTransferTotal)}
              strong
            />
          </div>
        </div>
      </div>

      {/* Ringkasan Tahun Ini */}
      <div className="flex flex-col bg-gradient-to-br from-slate-900 to-slate-700 text-white rounded-xl p-3 sm:p-4 lg:p-5 shadow-md">
        <h3 className="flex items-center gap-2 text-sm lg:text-base font-semibold">
          <CalendarDays className="h-4 w-4 text-emerald-300" />
          Ringkasan Tahun Ini
        </h3>
        <p className="mt-3 text-xs text-slate-300">Pemasukan</p>
        <p className="text-2xl lg:text-3xl font-bold">
          {formatRupiah(yearSummary.totalSales)}
        </p>
        <p className="text-xs text-slate-300">
          {yearSummary.totalTransaksi} transaksi ·{" "}
          {yearSummary.totalBarangMasuk} barang masuk
        </p>

        <div className="mt-4 divide-y divide-white/10 rounded-lg bg-white/5 px-3 ring-1 ring-white/10">
          <Row label="Total Modal" value={formatRupiah(yearSummary.totalModal)} />
          <Row label="Laba Kotor" value={formatRupiah(yearSummary.totalGross)} />
          <div className="text-emerald-300">
            <Row
              label="Laba Bersih"
              value={formatRupiah(yearSummary.totalProfit)}
              strong
            />
          </div>
        </div>

        <div className="mt-auto pt-4">
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Pembayaran
          </p>
          <div className="divide-y divide-white/10 rounded-lg bg-white/5 px-3 ring-1 ring-white/10">
            <Row label="Cash" value={formatRupiah(yearSummary.cashTotal)} />
            <Row
              label="Transfer BNI"
              value={formatRupiah(yearSummary.transferBNITotal)}
            />
            <Row
              label="Transfer BRI"
              value={formatRupiah(yearSummary.transferBRITotal)}
            />
            <Row
              label="Transfer Mandiri"
              value={formatRupiah(yearSummary.transferMandiriTotal)}
            />
            <Row
              label="Total Transfer"
              value={formatRupiah(yearSummary.transferTotal)}
              strong
            />
          </div>
        </div>
      </div>
    </div>
    </>
  );
};
