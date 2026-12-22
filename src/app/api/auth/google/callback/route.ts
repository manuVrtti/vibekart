import { finishSocialLogin } from "@/lib/social-login";

export async function GET(req: Request) {
  return finishSocialLogin("google", req);
}
