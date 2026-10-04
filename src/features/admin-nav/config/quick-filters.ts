import {
  CircleAlert,
  CirclePause,
  CreditCard,
  FileText,
  MessageSquare,
  type LucideIcon,
} from "lucide-react";

export interface QuickFilter {
  label: string;
  description: string;
  href: string;
  /** An icon, not an emoji: emoji were the only colour in an otherwise
   * neutral menu and rendered differently on every platform. */
  icon: LucideIcon;
}

export const QUICK_FILTERS: QuickFilter[] = [
  {
    label: "Lay-buy orders",
    description: "Orders being paid in instalments",
    href: "/sales/orders?status=lay_buy",
    icon: CreditCard,
  },
  {
    label: "Orders on hold",
    description: "Unpaid orders waiting for payment",
    href: "/sales/orders?status=on_hold",
    icon: CirclePause,
  },
  {
    label: "Overdue invoices",
    description: "Invoices past their due date",
    href: "/sales/invoices?status=overdue",
    icon: CircleAlert,
  },
  {
    label: "Unpaid invoices",
    description: "Issued invoices with outstanding balance",
    href: "/sales/invoices?status=issued",
    icon: FileText,
  },
  {
    label: "New quote requests",
    description: "Quotes waiting to be reviewed",
    href: "/sales/rfqs?status=new",
    icon: MessageSquare,
  },
];
