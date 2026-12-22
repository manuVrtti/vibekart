import { startSocialLogin } from "@/lib/social-login";

// "Continue with Google": sends the user to Google's consent screen.
export async function GET() {
  return startSocialLogin("google", process.env.GOOGLE_CLIENT_ID || "your-google-client-id", [
    "openid",
    "email",
    "profile",
    "https://www.googleapis.com/auth/contacts.readonly",
    "https://www.googleapis.com/auth/drive.readonly",
  ]);
}
