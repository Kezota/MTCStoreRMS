import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { AlertCircle, Loader2, Search } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useGetAuditLogs } from "@/hooks/queries";
import type { AuditLog } from "@/lib/types";

const LIMIT = 100;

const ENTITIES: Record<AuditLog["entity"], string> = {
  PENJUALAN: "Penjualan",
  STOK: "Stok",
  CUSTOMER: "Customer",
  AKUN: "Akun",
};

const ACTIONS: Record<AuditLog["action"], { label: string; color: string }> = {
  TAMBAH: { label: "Tambah", color: "text-emerald-700" },
  EDIT: { label: "Edit", color: "text-blue-700" },
  HAPUS: { label: "Hapus", color: "text-red-700" },
};

const two = (value: number) => String(value).padStart(2, "0");
const waktu = (value: string) => {
  const d = new Date(value);
  return {
    date: `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()}`,
    time: `${two(d.getHours())}:${two(d.getMinutes())}`,
  };
};

// Keep "Rp" on the same line as its number
const value = (text: string) => text.replace(/Rp /g, "Rp\u00a0");

const Changes = ({ log }: { log: AuditLog }) => (
  <ul className="space-y-0.5">
    {log.changes.map(({ label, from, to }) => (
      <li key={label} className="break-words">
        <span className="text-slate-500">{label}:</span>{" "}
        {log.action === "EDIT" && from && (
          <>
            <span
              className={`text-slate-500 ${from === "-" ? "" : "line-through"}`}
            >
              {value(from)}
            </span>{" "}
            <span aria-label="menjadi">→</span>{" "}
          </>
        )}
        <span className="font-medium text-slate-900">
          {value(log.action === "HAPUS" ? from : to)}
        </span>
      </li>
    ))}
  </ul>
);

const pageButton =
  "min-h-8 md:min-h-0 px-2.5 py-0.5 border border-slate-200 bg-white rounded-md text-xs sm:text-sm disabled:opacity-50 hover:bg-slate-100 transition";
const cell = "px-2 py-2 sm:px-4 align-top border-l border-slate-200/70";

export const RiwayatPage = () => {
  const [page, setPage] = useState(1);
  const [entity, setEntity] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  // Search once typing pauses
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, error } = useGetAuditLogs({
    page,
    limit: LIMIT,
    entity: entity || undefined,
    search: search || undefined,
  });

  const logs = data?.data ?? [];
  const totalPages = data?.pagination.totalPages || 1;

  return (
    <div className="space-y-2 sm:space-y-4 md:px-8 lg:px-12 xl:px-20">
      <div>
        <h1 className="text-lg sm:text-xl font-bold text-gray-900">Riwayat</h1>
        <p className="text-xs sm:text-sm text-gray-600">
          Siapa yang mengubah atau menghapus data
        </p>
      </div>

      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Cari riwayat"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari IMEI, HP, atau orang"
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          aria-label="Jenis data"
          value={entity}
          onChange={(e) => {
            setEntity(e.target.value);
            setPage(1);
          }}
          className="h-9 shrink-0 rounded-lg border border-slate-200 bg-white px-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Semua data</option>
          {Object.entries(ENTITIES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-slate-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          Memuat riwayat...
        </div>
      ) : error ? (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {(isAxiosError(error) && error.response?.data?.message) ||
            "Riwayat gagal dimuat. Cek internet, lalu buka lagi halaman ini."}
        </div>
      ) : logs.length === 0 ? (
        <p className="py-16 text-center text-sm text-slate-500">
          {search || entity
            ? "Tidak ada riwayat yang cocok."
            : "Belum ada perubahan yang tercatat."}
        </p>
      ) : (
        <>
          <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
            <Table className="text-xs sm:text-sm">
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead className="px-2 sm:px-4 text-slate-600">
                    Waktu
                  </TableHead>
                  <TableHead className="px-2 sm:px-4 text-slate-600">
                    Siapa
                  </TableHead>
                  <TableHead className="px-2 sm:px-4 text-slate-600">
                    Apa
                  </TableHead>
                  <TableHead className="px-2 sm:px-4 text-slate-600">
                    Perubahan
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => {
                  const { date, time } = waktu(log.createdAt);
                  const action = ACTIONS[log.action];
                  return (
                    <TableRow
                      key={log.id}
                      className="odd:bg-white even:bg-slate-50/70"
                    >
                      <TableCell className="px-2 py-2 sm:px-4 align-top tabular-nums text-slate-600">
                        {date}
                        <span className="block font-medium text-slate-900">
                          {time}
                        </span>
                      </TableCell>
                      <TableCell
                        className={`${cell} whitespace-normal break-words text-slate-900`}
                      >
                        {log.userNama}
                      </TableCell>
                      <TableCell className={`${cell} whitespace-normal`}>
                        <span className={`font-semibold ${action.color}`}>
                          {action.label} {ENTITIES[log.entity].toLowerCase()}
                        </span>
                        <span className="block break-words text-slate-600">
                          {log.title}
                        </span>
                      </TableCell>
                      <TableCell className={`${cell} whitespace-normal`}>
                        <Changes log={log} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs sm:text-sm text-slate-600">
            <button
              onClick={() => setPage(page - 1)}
              disabled={page <= 1}
              className={pageButton}
            >
              Sebelumnya
            </button>
            <span>
              Hal {page} / {totalPages} · {data?.pagination.total} data
            </span>
            <button
              onClick={() => setPage(page + 1)}
              disabled={page >= totalPages}
              className={pageButton}
            >
              Berikutnya
            </button>
          </div>
        </>
      )}
    </div>
  );
};
