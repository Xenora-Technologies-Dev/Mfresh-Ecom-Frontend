import { NextResponse } from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Storefront is public by default. Only buyer/seller dashboards and the
// onboarding flow require an authenticated (and eventually onboarded) user.
const isProtectedRoute = createRouteMatcher([
  "/buyer(.*)",
  "/seller(.*)",
  "/onboarding(.*)",
]);

export default clerkMiddleware(
  async (auth, req) => {
    // Old links and Clerk's default /sign-in path go to our login page (F29).
    if (req.nextUrl.pathname === "/sign-in" || req.nextUrl.pathname.startsWith("/sign-in/")) {
      const url = req.nextUrl.clone();
      url.pathname = "/login";
      return NextResponse.redirect(url, 308);
    }
    if (isProtectedRoute(req)) {
      await auth.protect();
    }
  },
  {
    // Unauthenticated visits to protected pages land on our login page with
    // ?redirect_url, not Clerk's hosted page (journey F28/F29).
    signInUrl: "/login",
    signUpUrl: "/sign-up",
  },
);

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for Clerk's auto-proxy path
    "/__clerk/:path*",
    "/(api|trpc)(.*)",
  ],
};
