interface ImportMeta {
  dirname?: string;
}

declare const process: {
  env: Record<string, string | undefined>;
  platform: string;
  arch: string;
  version: string;
  execPath: string;
  pid: number;
  getuid?: () => number;
};

declare const Buffer: {
  from(input: string, encoding?: string): { toString(encoding?: string): string };
};

declare module "node:fs" {
  const fs: any;
  export default fs;
}

declare module "node:fs/promises" {
  const fsp: any;
  export default fsp;
}

declare module "node:path" {
  const path: any;
  export default path;
}

declare module "node:os" {
  const os: any;
  export default os;
}

declare module "node:http" {
  const http: any;
  export default http;
}

declare module "node:child_process" {
  export const execFile: any;
  export const spawn: any;
}

declare module "node:crypto" {
  const crypto: any;
  export default crypto;
}
