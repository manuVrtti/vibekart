import { finishSocialLogin } from "@/lib/social-login";

export async function GET(req: Request) {
  return finishSocialLogin("github", req);
}
