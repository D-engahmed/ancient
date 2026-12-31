// Copyright (c) 2026 NXG AI Solutions. All rights reserved.
// Proprietary and confidential. Unauthorized copying or distribution prohibited.
//
// Environment for child processes (infrastructure/security).
//
// Processes started on behalf of a model or a project config must not inherit
// the server's environment, which holds database URLs and provider keys.
//
// This reduces accidental exposure. It is NOT a sandbox: a process running as
// the same OS user can still read files, and on Linux can read
// /proc/<pid>/environ of its parent. Do not grant `exec` to untrusted callers.

const BASE_NAMES = new Set([
    "PATH", "HOME", "USER", "LOGNAME", "SHELL", "LANG", "LANGUAGE", "TERM", "TZ",
    "TMPDIR", "TMP", "TEMP",
    // Windows
    "SYSTEMROOT", "SYSTEMDRIVE", "WINDIR", "COMSPEC", "PATHEXT", "USERPROFILE",
    "HOMEDRIVE", "HOMEPATH", "APPDATA", "LOCALAPPDATA", "PROGRAMDATA",
    "PROGRAMFILES", "PROGRAMFILES(X86)", "NUMBER_OF_PROCESSORS", "PROCESSOR_ARCHITECTURE",
]);

/**
 * Build the environment for a child process: a fixed allowlist, plus any names
 * the operator lists in `ANCIENT_CHILD_ENV_PASSTHROUGH` (comma-separated), plus
 * `extra` values supplied by the caller.
 */
export function childEnv(
    extra: Record<string, string> = {},
    source: Record<string, string | undefined> = process.env,
): Record<string, string> {
    const passthrough = new Set(
        (source.ANCIENT_CHILD_ENV_PASSTHROUGH ?? "")
            .split(",")
            .map((name) => name.trim().toUpperCase())
            .filter(Boolean),
    );
    const env: Record<string, string> = {};
    for (const [name, value] of Object.entries(source)) {
        if (value === undefined) continue;
        const key = name.toUpperCase(); // Windows names are case-insensitive ("Path")
        if (BASE_NAMES.has(key) || key.startsWith("LC_") || passthrough.has(key)) {
            env[name] = value;
        }
    }
    return { ...env, ...extra };
}
