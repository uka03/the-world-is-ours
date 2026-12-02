import { RegisterForm } from "./register-form";
export const metadata = { title: "Start your journey · The World Is Ours" };
export default function RegisterPage() {
  return (
    <>
      <h1 className="text-[44px]">Start your journey</h1>
      <p className="mt-2 text-muted">One shared workspace for the two of you.</p>
      <RegisterForm />
    </>
  );
}
