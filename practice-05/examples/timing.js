import { createApiClient } from "../src/api-client.js";

const baseUrl = process.env.API_URL ?? "http://127.0.0.1:5505/api";
const client = createApiClient({ baseUrl });
const wait = () => client.requestJson("/debug/delay", { query: { ms: 150 } });

await client.requestJson("/health");
for (let run = 1; run <= 3; run++) {
  const start = performance.now();
  await wait();
  await wait();
  const middle = performance.now();
  await Promise.all([wait(), wait()]);
  const end = performance.now();
  console.log(run, "Последовательно, мс:", (middle - start).toFixed(1),
    "Параллельно, мс:", (end - middle).toFixed(1));
}
