import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SpotList",
    short_name: "SpotList",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f4f6",
    theme_color: "#4f46e5",
    icons: [192, 512].map((size) => ({ src: `/icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png", purpose: "any" })),
  };
}
