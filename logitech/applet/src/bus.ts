/** D-Bus through `busctl`: systemd's, in /usr, so the sandbox has it. */

export type Refusal = 'missing' | 'denied' | 'refused';

export class BusError extends Error {
  constructor(
    message: string,
    readonly refusal: Refusal,
  ) {
    super(message);
  }
}

export interface BusctlResult {
  code: number;
  stdout: string;
  stderr: string;
}

export type Bus = 'system' | 'user';
/** Calls one method: where, its signature and its values, as `busctl call` takes them. */
export type BusctlRunner = (bus: Bus, call: readonly string[]) => Promise<BusctlResult>;

const TIMEOUT_S = 5;

export const runBusctl: BusctlRunner = async (bus, call) => {
  const options = [`--${bus}`, `--timeout=${TIMEOUT_S}`, '--json=short'];
  // Without `--`, busctl takes a negative number among the values for an option.
  const child = Bun.spawn(['busctl', ...options, '--', 'call', ...call], {
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const [code, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ]);
  return { code, stdout, stderr };
};

/** The first value of an answer (`{"type":"s","data":["…"]}`), or null. */
export function firstValue(stdout: string): unknown {
  try {
    const answer: unknown = JSON.parse(stdout);
    if (typeof answer !== 'object' || answer === null || !('data' in answer)) return null;
    return Array.isArray(answer.data) ? (answer.data[0] ?? null) : null;
  } catch {
    return null;
  }
}

export function busError(stderr: string): BusError {
  const words = stderr.trim().replace(/^Call failed: /, '') || 'The call failed.';
  if (/not authorized|access denied|AccessDenied|NotAuthorized/i.test(words)) {
    return new BusError(words, 'denied');
  }
  if (/was not provided by any|ServiceUnknown|not activatable|Failed to connect/i.test(words)) {
    return new BusError(words, 'missing');
  }
  return new BusError(words, 'refused');
}
