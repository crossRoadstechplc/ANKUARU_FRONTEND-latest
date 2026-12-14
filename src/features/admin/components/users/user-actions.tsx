import { MoreHorizontal } from "lucide-react";
import { useState } from "react";

import type { AdminUser } from "@/features/admin/api/admin.api";
import type { UserChange } from "@/features/admin/hooks/use-admin-users";
import {
  isStaffRole,
  STAFF_ROLE_DESCRIPTIONS,
  STAFF_ROLE_LABELS,
  STAFF_ROLES,
} from "@/features/admin/lib/roles";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";

import { ClaimProfileDialog, type ClaimMode } from "./claim-profile-dialog";
import { useLanguage } from "@/shared/i18n/use-language";

type Confirmation = { change: UserChange; title: string; description: string; action: string };

/** The actions an admin can take on one account; risky ones ask first. */
export function UserActions({
  user,
  isSelf,
  pending,
  canManageStaff = false,
  onChange,
  onNotice,
}: {
  user: AdminUser;
  /** The signed-in admin's own row: no suspending or demoting yourself. */
  isSelf: boolean;
  pending: boolean;
  /** Super admins change staff roles; only they may act on staff accounts. */
  canManageStaff?: boolean;
  onChange: (change: UserChange) => void;
  /** Reports the outcome of a claim action, which may remove this row. */
  onNotice?: ((message: string) => void) | undefined;
}) {
  const { t } = useLanguage();
  const [confirming, setConfirming] = useState<Confirmation | null>(null);
  const [claimMode, setClaimMode] = useState<ClaimMode | null>(null);
  const name = user.display_name;
  const suspended = user.status === "Suspended";
  const staff = isStaffRole(user.account_role);
  // Staff accounts are managed by super admins only.
  const canManageAccount = !staff || canManageStaff;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={pending}
          aria-label={t("adm.actionsFor", { name })}
          className="grid h-8 w-8 place-items-center rounded-lg text-t-muted hover:bg-t-bg disabled:opacity-50"
        >
          <MoreHorizontal className="h-4 w-4" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="theme-digital admin-console w-52">
          {canManageAccount ? (
            <>
              <DropdownMenuItem
                onSelect={() => onChange({ kind: "verified", verified: !user.verified })}
              >
                {user.verified ? t("adm.removeVerification") : t("adm.markAsVerified")}
              </DropdownMenuItem>
              {user.status === "Pending" && (
                <DropdownMenuItem onSelect={() => onChange({ kind: "status", status: "Active" })}>
                  Activate {user.has_account ? "account" : "profile"}
                </DropdownMenuItem>
              )}
            </>
          ) : (
            <DropdownMenuItem disabled>
              {t("adm.onlyASuperAdminCan")}
            </DropdownMenuItem>
          )}
          {!user.has_account && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setClaimMode("phone")}>
                {user.claim_phone ? t("adm.changeClaimPhone") : t("adm.setClaimPhone2")}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setClaimMode("link")}>
                {t("adm.linkToExistingAccount")}
              </DropdownMenuItem>
            </>
          )}
          {!isSelf && (canManageStaff || canManageAccount) && (
            <>
              <DropdownMenuSeparator />
              {canManageStaff && user.has_account && !suspended && (
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>{t("adm.staffRole")}</DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="theme-digital admin-console w-52">
                    <DropdownMenuRadioGroup
                      value={user.account_role ?? "user"}
                      onValueChange={(value) => {
                        if (value === user.account_role) return;
                        if (value === "user") {
                          setConfirming({
                            change: { kind: "revoke-staff" },
                            title: t("adm.removeStaffFor", { name }),
                            description:
                              t("adm.keepTradingLoseConsole"),
                            action: t("adm.removeStaffAccess"),
                          });
                          return;
                        }
                        if (!isStaffRole(value)) return;
                        setConfirming({
                          change: { kind: "staff-role", role: value },
                          title: t("adm.makeRoleQ", { name, role: STAFF_ROLE_LABELS[value] }),
                          description: STAFF_ROLE_DESCRIPTIONS[value],
                          action: t("adm.makeRole", { role: STAFF_ROLE_LABELS[value] }),
                        });
                      }}
                    >
                      <DropdownMenuRadioItem value="user">{t("adm.noStaffRole")}</DropdownMenuRadioItem>
                      {STAFF_ROLES.map((role) => (
                        <DropdownMenuRadioItem key={role} value={role}>
                          {STAFF_ROLE_LABELS[role]}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              )}
              {canManageAccount &&
                (suspended ? (
                  <DropdownMenuItem onSelect={() => onChange({ kind: "status", status: "Active" })}>
                    Restore {user.has_account ? "account" : "profile"}
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem
                    className="text-red-700 focus:text-red-700"
                    onSelect={() =>
                      setConfirming({
                        change: { kind: "status", status: "Suspended" },
                        title: t("adm.suspendQ", { name }),
                        description: user.has_account
                          ? t("adm.theyAreSignedOutEverywhere")
                          : t("adm.thisImportedProfileWillBe"),
                        action: t("adm.suspend"),
                      })
                    }
                  >
                    Suspend {user.has_account ? "account" : "profile"}
                  </DropdownMenuItem>
                ))}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {!user.has_account && (
        <ClaimProfileDialog
          user={user}
          mode={claimMode}
          onClose={() => setClaimMode(null)}
          onDone={(message) => onNotice?.(message)}
        />
      )}

      <AlertDialog open={confirming !== null} onOpenChange={(open) => !open && setConfirming(null)}>
        <AlertDialogContent className="theme-digital admin-console">
          <AlertDialogHeader>
            <AlertDialogTitle>{confirming?.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirming?.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => confirming && onChange(confirming.change)}>
              {confirming?.action}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
