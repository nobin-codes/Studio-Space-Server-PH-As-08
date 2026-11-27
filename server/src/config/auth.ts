import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import { getDB } from "./db.js";

const getBaseURL = () => {
  if (process.env.BETTER_AUTH_URL) {
    const isLocal =
      !process.env.RENDER &&
      !process.env.VERCEL &&
      process.env.NODE_ENV !== "production";
    if (
      isLocal &&
      (process.env.BETTER_AUTH_URL.includes("onrender.com") ||
        process.env.BETTER_AUTH_URL.includes("vercel.app"))
    ) {
      const port = process.env.PORT || 5000;
      return `http://localhost:${port}`;
    }
    return process.env.BETTER_AUTH_URL;
  }
  const port = process.env.PORT || 5000;
  return `http://localhost:${port}`;
};

export const createAuth = () => {
  const isProductionOrCloud =
    process.env.NODE_ENV === "production" ||
    Boolean(process.env.RENDER) ||
    Boolean(process.env.VERCEL);

  return betterAuth({
    database: mongodbAdapter(getDB()),

    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: getBaseURL(),

    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ["google"],
      },
    },

    advanced: {
      useSecureCookies: isProductionOrCloud,
      defaultCookieAttributes: isProductionOrCloud
        ? {
            sameSite: "none",
            secure: true,
          }
        : {
            sameSite: "lax",
            secure: false,
          },
    },

    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
    },

    socialProviders: {
      google: {
        clientId: (process.env.GOOGLE_CLIENT_ID || "").trim(),
        clientSecret: (process.env.GOOGLE_CLIENT_SECRET || "").trim(),
      },
    },

    user: {
      additionalFields: {
        photoURL: {
          type: "string",
          required: false,
          input: true,
        },
      },
    },

    session: {
      cookieCache: {
        enabled: true,
        strategy: "jwt",
      },
    },

    plugins: [
      jwt({
        sessionCookieCache: true,
      }),
    ],

    trustedOrigins: [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "https://studio-space-nu.vercel.app",
      "https://studio-space-hlalvxbrn-kashifakhternobin02-3435.vercel.app",
      ...(process.env.CLIENT_URL ? [process.env.CLIENT_URL] : []),
    ],
  });
};

// Singleton instance to prevent re-initializing Better Auth on every request
export const auth = createAuth();
