"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, X } from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Button } from "@/shared/ui/button";
import { H3, P } from "@/shared/ui/typography";
import { rememberReturnPath } from "@/features/auth/return-path";

type ConsentInfo = {
  client: { id: string; name: string };
  company: { id: string; name: string };
  canApprove: boolean;
  connection: { connectedAt: string; connectedBy: string | null } | null;
};

const errorMessage = (err: unknown, fallback: string) => {
  const e = err as {
    response?: { data?: { message?: string | string[] } };
  };
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(" ") : (m ?? fallback);
};

/**
 * Where CentaHR sends an owner to approve its connection
 * (workspace/docs/unification/phase-2-api.md), usually in a popup. It
 * says what CentaHR will be able to do, then Allow or Deny sends the
 * browser back to CentaHR. Someone signed out is sent to sign in and
 * brought back here with CentaHR's query intact; someone who isn't the
 * owner is told to ask them. A link SalesCenta doesn't recognise gets an
 * error and goes nowhere.
 */
export function ConnectCentahr({
  clientId,
  redirectUri,
  state,
}: {
  clientId: string;
  redirectUri: string;
  state: string;
}) {
  const router = useRouter();
  const axios = useAxiosAuth();
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status !== "unauthenticated") return;
    rememberReturnPath(`${window.location.pathname}${window.location.search}`);
    router.replace("/");
  }, [status, router]);

  const info = useQuery({
    queryKey: ["integrations", "centahr", "consent", clientId, redirectUri],
    enabled: status === "authenticated",
    retry: false,
    queryFn: async () => {
      const res = await axios.get("/api/integrations/centahr/consent", {
        params: { client_id: clientId, redirect_uri: redirectUri },
      });
      return res.data?.data as ConsentInfo;
    },
  });

  const decide = useMutation({
    mutationFn: async (allow: boolean) => {
      const res = await axios.post("/api/integrations/centahr/consent", {
        client_id: clientId,
        redirect_uri: redirectUri,
        state,
        allow,
      });
      return res.data?.data?.redirectTo as string;
    },
    onSuccess: (url) => {
      if (url) window.location.assign(url);
    },
    onError: (err) =>
      toast.error(errorMessage(err, "That didn't go through. Try again.")),
  });

  const switchAccount = async () => {
    rememberReturnPath(`${window.location.pathname}${window.location.search}`);
    await signOut({ callbackUrl: "/" });
  };

  if (status !== "authenticated" || info.isLoading) {
    return (
      <section className="w-full p-4 text-center">
        <P className="text-textSecondary">Loading…</P>
      </section>
    );
  }

  if (info.isError || !info.data) {
    return (
      <section className="w-full space-y-2 p-4 text-center">
        <H3 className="text-2xl font-semibold">This link can&apos;t be used</H3>
        <P className="text-textSecondary">
          {errorMessage(
            info.error,
            "Close this window and start again from CentaHR.",
          )}
        </P>
      </section>
    );
  }

  const { client, company, canApprove, connection } = info.data;
  const signedInAs =
    [session?.user?.firstName, session?.user?.lastName]
      .filter(Boolean)
      .join(" ") || session?.user?.email;

  if (!canApprove) {
    return (
      <section className="w-full space-y-6 p-4">
        <div className="space-y-2 text-center">
          <H3 className="text-2xl font-semibold">
            Ask the owner to connect {client.name}
          </H3>
          <P className="text-textSecondary">
            Only the account owner of {company.name} can connect {client.name}{" "}
            to SalesCenta. You&apos;re signed in as {signedInAs}.
          </P>
        </div>
        <div className="flex justify-center">
          <Button type="button" variant="clean" onClick={switchAccount}>
            Use a different account
          </Button>
        </div>
      </section>
    );
  }

  const can = [
    "See your team, stores and roles.",
    "Invite the people HR gives SalesCenta access, and change someone's role or stores once you confirm it in CentaHR.",
    "Switch off someone who leaves, on the day they go, and hand their open deals and follow-ups to their manager.",
    "Read each person's deals won and follow-ups done, for their targets.",
  ];
  const cannot = [
    "See your customers, orders or payments.",
    "Change the account owner.",
  ];

  return (
    <section className="w-full space-y-8 p-4">
      <div className="space-y-2 text-center">
        <H3 className="text-2xl font-semibold">
          Allow {client.name} to manage staff access for {company.name}?
        </H3>
        <P className="text-textSecondary">
          So access follows HR: people get SalesCenta when they&apos;re hired
          and lose it the day they leave.
        </P>
      </div>

      <div className="space-y-5 text-sm">
        <div className="space-y-2">
          <p className="font-semibold">{client.name} will be able to</p>
          <ul className="space-y-2">
            {can.map((line) => (
              <li key={line} className="flex gap-2">
                <Check
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden
                />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-2">
          <p className="font-semibold">It can&apos;t</p>
          <ul className="space-y-2">
            {cannot.map((line) => (
              <li key={line} className="flex gap-2">
                <X
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden
                />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
        {connection ? (
          <p className="text-muted-foreground">
            {client.name} is already connected
            {connection.connectedBy ? ` by ${connection.connectedBy}` : ""}.
            Allowing again replaces that connection.
          </p>
        ) : null}
        <p className="text-muted-foreground">
          You can disconnect it any time in Settings → Integrations.
        </p>
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="clean"
          size="default"
          onClick={() => decide.mutate(false)}
          disabled={decide.isPending}
        >
          Deny
        </Button>
        <Button
          type="button"
          size="default"
          onClick={() => decide.mutate(true)}
          disabled={decide.isPending}
        >
          {decide.isPending ? "Connecting…" : "Allow"}
        </Button>
      </div>
    </section>
  );
}
