import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/explore", "/u/"],
      disallow: [
        "/api/",
        "/auth/",
        "/login",
        "/profile",
        "/settings",
        "/messages",
        "/notifications",
        "/creator-studio",
      ],
    },
  };
}
