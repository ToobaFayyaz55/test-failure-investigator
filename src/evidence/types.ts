/** Everything that is known about one failed test. The rules and the agent both work from this. */
export interface Evidence {
  id: string;
  test: {
    title: string;
    file: string;
    line: number;
    project: string;
    timeoutMs: number;
    /** One entry per try: a test that passes on a retry is flaky. */
    attempts: { status: string; durationMs: number; error: string | null }[];
  };
  error: { message: string; snippet: string | null };
  /** null means that no trace was kept, which is different from "no requests were made". */
  network: NetworkRequest[] | null;
  console: string[] | null;
  /** The page as an accessibility tree at the moment of the failure. */
  page: string | null;
  /** The spec file and every project file it imports. */
  sources: Record<string, string>;
  run: {
    total: number;
    passed: number;
    otherFailures: { title: string; project: string; error: string }[];
  };
}

export interface NetworkRequest {
  method: string;
  url: string;
  /** 0 or below means that no answer arrived. */
  status: number;
  failure: string | null;
  durationMs: number;
  requestBody: string | null;
  responseBody: string | null;
}
