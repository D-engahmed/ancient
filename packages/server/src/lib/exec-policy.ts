// Copyright (c) 2026 NXG AI Solutions. All rights reserved.
// Proprietary and confidential. Unauthorized copying or distribution prohibited.
//
// Server execution policy: the operator, not the request, decides what this
// server may do and where.
//
//   ANCIENT_EXEC_ALLOW       comma list of write,exec,network,scope. Unset = read-only.
//   ANCIENT_WORKSPACE_ROOTS  directories clients may work in, separated by the
//                            OS path delimiter. Unset = the server's own directory.
//
// A client's `allow` can only pre-approve categories the operator already
// permits. It can never add one.

import { realpathSync } from "node:fs";
import { delimiter, isAbsolute, relative, sep } from "node:path";
import { ApprovalPolicy, type ApprovalRule, type RiskCategory } from "@ANCIENT/infrastructure/security";

const CATEGORIES: readonly RiskCategory[] = ["read", "write", "exec", "network", "scope"];

export function serverAllows(category: RiskCategory): boolean {
    if (category === "read") return true;
    return (process.env.ANCIENT_EXEC_ALLOW ?? "")
        .split(",")
        .map((entry) => entry.trim().toLowerCase())
        .includes(category);
}

/**
 * read: allowed. Not permitted by the operator: denied. Permitted and listed by
 * the client: allowed. Permitted but not listed: ask the client for consent.
 */
export function buildApprovalPolicy(requested: readonly RiskCategory[] | undefined): ApprovalPolicy {
    const rules: ApprovalRule[] = CATEGORIES.map((category) => ({
        category,
        decision:
            category === "read" ? "allow"
            : !serverAllows(category) ? "deny"
            : requested?.includes(category) ? "allow"
            : "require-consent",
    }));
    return new ApprovalPolicy(rules);
}

function canonical(path: string): string | null {
    try {
        return realpathSync(path);
    } catch {
        return null;
    }
}

export function isWorkspaceAllowed(cwd: string): boolean {
    const target = canonical(cwd);
    if (!target) return false;
    const configured = (process.env.ANCIENT_WORKSPACE_ROOTS ?? "").split(delimiter).filter(Boolean);
    const roots = configured.length > 0 ? configured : [process.cwd()];
    return roots.some((root) => {
        const base = canonical(root);
        if (!base) return false;
        const rel = relative(base, target);
        return rel === "" || (rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
    });
}

export class WorkspaceNotAllowedError extends Error {
    constructor() {
        super("That directory is not an allowed workspace on this server. Set ANCIENT_WORKSPACE_ROOTS to permit it.");
        this.name = "WorkspaceNotAllowedError";
    }
}

export function assertWorkspaceAllowed(cwd: string | null | undefined): void {
    if (cwd && !isWorkspaceAllowed(cwd)) throw new WorkspaceNotAllowedError();
}
