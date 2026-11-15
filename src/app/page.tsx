import LoginForm from "@/features/auth/login/ui/login-form";
import { IS_DEMO } from "@/features/demo/is-demo";
import { DemoEnter } from "@/features/demo/ui/demo-enter";
import AuthShell from "@/shared/ui/auth-shell";

export default function Homepage() {
  return (
    <AuthShell>
      {/* The demo signs visitors straight in, no login. */}
      {IS_DEMO ? <DemoEnter /> : <LoginForm />}
    </AuthShell>
  );
}
