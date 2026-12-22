export const QUERY_KEYS = {
  auth: {
    all: ["auth"] as const,
    currentUser: () => [...QUERY_KEYS.auth.all, "currentUser"] as const,
    login: () => [...QUERY_KEYS.auth.all, "login"] as const,
  },
  dashboard: {
    all: ["dashboard"] as const,
    stats: () => [...QUERY_KEYS.dashboard.all, "stats"] as const,
  },
  users: {
    all: ["users"] as const,
    list: () => [...QUERY_KEYS.users.all, "list"] as const,
  },
  inventory: {
    all: ["inventory"] as const,
    list: () => [...QUERY_KEYS.inventory.all, "list"] as const,
    modalsByNama: (namaHP: string) =>
      [...QUERY_KEYS.inventory.all, "modalsByNama", namaHP] as const,
  },
  penjualan: {
    all: ["penjualan"] as const,
    list: () => [...QUERY_KEYS.penjualan.all, "list"] as const,
  },
  audit: {
    all: ["audit"] as const,
  },
  customers: {
    all: ["customers"] as const,
    list: () => [...QUERY_KEYS.customers.all, "list"] as const,
    purchases: () => [...QUERY_KEYS.customers.all, "purchases"] as const,
  },
};

export const queryKeys = QUERY_KEYS;
