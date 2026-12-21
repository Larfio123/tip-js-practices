function describe(result) {
  if (result.status === "fulfilled") return { ok: true, value: result.value };
  const reason = result.reason;
  return {
    ok: false,
    error: {
      kind: reason?.kind ?? "unknown",
      status: reason?.status ?? null,
      code: reason?.code ?? null,
      message: reason?.message ?? String(reason),
    },
  };
}

export async function loadPartialData(api, filters = {}) {
  const [tasks, categories] = await Promise.allSettled([
    api.getTasks(filters), api.getCategories(),
  ]);
  return { tasks: describe(tasks), categories: describe(categories) };
}
