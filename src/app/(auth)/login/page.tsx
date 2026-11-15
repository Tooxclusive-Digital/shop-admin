import LoginForm from "@/features/auth/login/ui/login-form";
import { IS_DEMO } from "@/features/demo/is-demo";
import { DemoEnter } from "@/features/demo/ui/demo-enter";

const page = () => {
  // The demo signs visitors straight in, no login.
  return IS_DEMO ? <DemoEnter /> : <LoginForm />;
};

export default page;
