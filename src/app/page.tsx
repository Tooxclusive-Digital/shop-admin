import LoginForm from "@/features/auth/login/ui/login-form";
import AuthShell from "@/shared/ui/auth-shell";

export default function Homepage() {
  return (
    <AuthShell>
      <LoginForm />
    </AuthShell>
  );
}
