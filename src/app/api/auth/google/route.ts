import { NextResponse } from "next/server";

// "Continue with Google": sends the user to Google's consent screen.
export async function GET() {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID || "your-google-client-id",
    redirect_uri: `${process.env.APP_URL || "http://localhost:3000"}/api/auth/google/callback`,
    response_type: "code",
    scope: [
      "openid",
      "email",
      "profile",
      "https://www.googleapis.com/auth/contacts.readonly",
      "https://www.googleapis.com/auth/drive.readonly",
    ].join(" "),
  });
  return NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
}
