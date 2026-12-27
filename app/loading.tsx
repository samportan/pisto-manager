import { Splash } from "@/components/splash";

/** First paint while the server checks the session: never a white screen. */
export default function Loading() {
  return <Splash />;
}
