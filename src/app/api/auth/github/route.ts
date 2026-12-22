import { startSocialLogin } from "@/lib/social-login";

// "Continue with GitHub": sends the user to GitHub's consent screen.
export async function GET() {
  return startSocialLogin("github", process.env.GITHUB_CLIENT_ID || "your-github-client-id", ["read:user", "user:email"]);
}
