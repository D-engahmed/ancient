// Copyright (c) 2026 NXG AI Solutions. All rights reserved.
// Proprietary and confidential. Unauthorized copying or distribution prohibited.
//
// Path containment (infrastructure/security).
//
// Ported from the shipped server helper (MIT, Microsoft) and extended to follow
// symlinks: a link inside a workspace must not give access to what is outside it.

import { lstatSync, realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

function isInside(base: string, target: string): boolean {
    const rel = relative(base, target);
    return rel === "" || (rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
}

/**
 * Where `path` really points, including for files that do not exist yet.
 * Returns null for a dangling symlink, because writing to it would follow it.
 */
function realTarget(path: string): string | null {
    try {
        return realpathSync(path);
    } catch {
        try {
            if (lstatSync(path).isSymbolicLink()) return null;
        } catch {
            // Does not exist: resolve the parent and re-attach the name.
        }
        const parent = dirname(path);
        if (parent === path) return path;
        const realParent = realTarget(parent);
        return realParent === null ? null : join(realParent, basename(path));
    }
}

/**
 * Resolves `path` against `cwd` and confirms the result is actually inside
 * `cwd`, both as written and after following symlinks. Returns the resolved
 * absolute path, or null if it escapes.
 *
 * This is a check at one moment. It does not protect against a link that is
 * swapped in between the check and the use.
 */
export function resolveWithinCwd(cwd: string, path: string): string | null {
    const resolvedCwd = resolve(cwd);
    const resolved = resolve(resolvedCwd, path);
    if (!isInside(resolvedCwd, resolved)) return null;

    const realCwd = realTarget(resolvedCwd);
    const realResolved = realTarget(resolved);
    if (realCwd === null || realResolved === null) return null;
    return isInside(realCwd, realResolved) ? resolved : null;
}
