import type { ReactNode } from "react";

/**
 * How an answer's markdown reads on the assistant's page: an editorial
 * column, links in the text rather than buttons. Links into the admin
 * ("/sales/orders/…") open in place; anything else opens a new tab.
 */
export function useAssistantMarkdownComponents(
  onNavigate: (href: string) => void,
) {
  return {
    p: ({ children }: { children?: ReactNode }) => (
      <p className="mb-3 last:mb-0">{children}</p>
    ),
    ul: ({ children }: { children?: ReactNode }) => (
      <ul className="mb-3 list-disc space-y-1.5 pl-5 last:mb-0 marker:text-muted-foreground">
        {children}
      </ul>
    ),
    ol: ({ children }: { children?: ReactNode }) => (
      <ol className="mb-3 list-decimal space-y-1.5 pl-5 last:mb-0 marker:text-muted-foreground">
        {children}
      </ol>
    ),
    li: ({ children }: { children?: ReactNode }) => (
      <li className="pl-1">{children}</li>
    ),
    strong: ({ children }: { children?: ReactNode }) => (
      <strong className="font-semibold text-foreground">{children}</strong>
    ),
    h1: ({ children }: { children?: ReactNode }) => (
      <h3 className="mb-2 mt-4 text-base font-semibold first:mt-0">
        {children}
      </h3>
    ),
    h2: ({ children }: { children?: ReactNode }) => (
      <h3 className="mb-2 mt-4 text-base font-semibold first:mt-0">
        {children}
      </h3>
    ),
    h3: ({ children }: { children?: ReactNode }) => (
      <h4 className="mb-1.5 mt-3 font-semibold first:mt-0">{children}</h4>
    ),
    code: ({ children }: { children?: ReactNode }) => (
      <code className="rounded-md bg-muted px-1.5 py-0.5 text-[0.9em]">
        {children}
      </code>
    ),
    a: ({ children, href }: { children?: ReactNode; href?: string }) => {
      const linkClass =
        "font-medium text-primary underline decoration-primary/30 underline-offset-[3px] transition-colors hover:decoration-primary";

      if (href?.startsWith("/")) {
        return (
          <a
            href={href}
            onClick={(e) => {
              // A plain click stays in the admin; cmd/ctrl-click still
              // opens a new tab like any link.
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) {
                return;
              }
              e.preventDefault();
              onNavigate(href);
            }}
            className={linkClass}
          >
            {children}
          </a>
        );
      }

      return (
        <a href={href} target="_blank" rel="noreferrer" className={linkClass}>
          {children}
        </a>
      );
    },
  };
}
