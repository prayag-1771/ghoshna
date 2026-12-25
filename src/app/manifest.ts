import type { MetadataRoute } from "next";

/** Lets a phone put the page on its home screen, next to the camera and the torch. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ghoshna",
    short_name: "Ghoshna",
    description: "Try the announcement before the crowd hears it.",
    start_url: "/places",
    display: "standalone",
    background_color: "#171611",
    theme_color: "#171611",
    icons: [192, 512].flatMap((size) =>
      (["any", "maskable"] as const).map((purpose) => ({ src: `/icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png", purpose })),
    ),
  };
}
