import LoginForm from "./login-form";
export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return <LoginForm notAuthorized={(await searchParams).error === "not-authorized"} />;
}
