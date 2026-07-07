import { ArrowRight } from "lucide-react";

export function useZuriMarkdownComponents(onNavigate: (href: string) => void) {
  return {
    p: ({ children }: { children?: React.ReactNode }) => (
      <p className="mb-2 last:mb-0">{children}</p>
    ),
    ul: ({ children }: { children?: React.ReactNode }) => (
      <ul className="pl-4 mb-2 space-y-1 list-disc last:mb-0">{children}</ul>
    ),
    ol: ({ children }: { children?: React.ReactNode }) => (
      <ol className="pl-4 mb-2 space-y-1 list-decimal last:mb-0">{children}</ol>
    ),
    li: ({ children }: { children?: React.ReactNode }) => (
      <li className="pl-1">{children}</li>
    ),
    strong: ({ children }: { children?: React.ReactNode }) => (
      <strong className="font-semibold">{children}</strong>
    ),
    a: ({ children, href }: { children?: React.ReactNode; href?: string }) => {
      if (href?.startsWith("/")) {
        return (
          <button
            type="button"
            onClick={() => onNavigate(href)}
            className="mt-1 mb-1 inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/5 px-2.5 py-1.5 text-xs font-medium text-primary transition hover:bg-primary/10"
          >
            {children}
            <ArrowRight className="size-3" />
          </button>
        );
      }

      return (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2"
        >
          {children}
        </a>
      );
    },
  };
}
