import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const apiUrl = (process.env.ACCOUNTING_TEST_API_URL ?? '').replace(/\/+$/, '');
const token = process.env.ACCOUNTING_TEST_ACCESS_TOKEN ?? '';
const domainsPath = process.env.ACCOUNTING_TEST_DOMAINS_FILE;

if (!apiUrl || !token) {
  console.error('Set ACCOUNTING_TEST_API_URL and ACCOUNTING_TEST_ACCESS_TOKEN.');
  process.exit(2);
}

const domains = domainsPath
  ? JSON.parse(await readFile(resolve(domainsPath), 'utf8'))
  : {};

async function request(path, init = {}) {
  const started = Date.now();
  const response = await fetch(`${apiUrl}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      ...(init.headers ?? {}),
    },
  });
  const text = await response.text();
  let body;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = { nonJson: true };
  }
  return { response, body, durationMs: Date.now() - started };
}

const run = {
  generatedAt: new Date().toISOString(),
  apiUrl,
  mode: 'READ_ONLY',
  status: null,
  totals: { attempted: 0, passed: 0, failed: 0 },
  probes: [],
};

const status = await request('/accounting/status');
run.status = {
  httpStatus: status.response.status,
  configured: status.body?.configured ?? false,
  writesEnabled: status.body?.writesEnabled ?? null,
  missing: status.body?.missing ?? [],
  baseUrlValid: status.body?.baseUrlValid ?? null,
};

const catalog = await request('/accounting/catalog');
if (!catalog.response.ok || !Array.isArray(catalog.body?.endpoints)) {
  console.error('Could not load accounting catalog:', catalog.response.status, catalog.body);
  process.exit(1);
}

const reads = catalog.body.endpoints.filter((endpoint) => endpoint.kind === 'read');
for (const endpoint of reads) {
  const rowCount = Math.min(endpoint.maxRows ?? 2, 2);
  const probe = await request(`/accounting/reports/${endpoint.operation}`, {
    method: 'POST',
    body: JSON.stringify({
      domain: domains[endpoint.operation] ?? {},
      rowStart: 0,
      rowCount,
    }),
  });
  const result = Array.isArray(probe.body?.Result) ? probe.body.Result : [];
  const passed = probe.response.ok && !probe.body?.ErrorMessage;
  run.totals.attempted += 1;
  run.totals[passed ? 'passed' : 'failed'] += 1;
  run.probes.push({
    operation: endpoint.operation,
    documentedPath: endpoint.path,
    sourcePage: endpoint.sourcePage,
    httpStatus: probe.response.status,
    passed,
    durationMs: probe.durationMs,
    resultCount: result.length,
    sampleKeys: result[0] && typeof result[0] === 'object' ? Object.keys(result[0]).slice(0, 20) : [],
    requestId: probe.body?._meta?.requestId ?? probe.body?.requestId ?? null,
    error: probe.body?.message ?? probe.body?.ErrorMessage ?? probe.body?.upstreamError ?? null,
  });
  console.log(`${passed ? 'PASS' : 'FAIL'} ${endpoint.operation} (${probe.response.status}, ${probe.durationMs}ms)`);
}

const outputDirectory = resolve(process.env.ACCOUNTING_TEST_OUTPUT_DIR ?? 'output');
await mkdir(outputDirectory, { recursive: true });
const file = resolve(outputDirectory, `accounting-server-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
await writeFile(file, `${JSON.stringify(run, null, 2)}\n`, 'utf8');
console.log(`Sanitized report: ${file}`);
console.log(`Passed ${run.totals.passed}/${run.totals.attempted}`);
process.exitCode = run.totals.failed === 0 && run.status.configured ? 0 : 1;
