import { ENTERPRISE_BANK_DETAILS } from "../config/plan-tier";

export function EnterpriseBankDetails({
  companyName,
}: {
  companyName?: string;
}) {
  const rows: [string, string][] = [
    ["Bank", ENTERPRISE_BANK_DETAILS.bank],
    ["Branch", ENTERPRISE_BANK_DETAILS.branch],
    ["Account name", ENTERPRISE_BANK_DETAILS.accountName],
    ["Account number", ENTERPRISE_BANK_DETAILS.accountNumber],
    ["TIN", ENTERPRISE_BANK_DETAILS.tin],
  ];

  return (
    <div className="space-y-3 rounded-lg border p-4">
      <p className="text-sm font-semibold">
        Pay by bank transfer
      </p>
      <dl className="space-y-1.5">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between text-sm">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-semibold text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-[13px] text-muted-foreground">
        Use {companyName ? `"${companyName}"` : "your company name"} as the
        payment narration, then email your receipt to{" "}
        <a href="mailto:billing@salescenta.com" className="underline">
          billing@salescenta.com
        </a>{" "}
        to confirm.
      </p>
    </div>
  );
}
