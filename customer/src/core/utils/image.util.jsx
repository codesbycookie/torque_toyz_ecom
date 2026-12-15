/**
 * Injects Cloudinary auto-format, auto-quality, and responsive width transforms
 * into `res.cloudinary.com` image URLs while leaving other URLs untouched.
 */
export function optimizeImageUrl(
  url,
  { width, height, quality = "auto", crop = "limit" } = {}
) {
  if (!url || typeof url !== "string") return url || "";
  if (!url.includes("res.cloudinary.com") || !url.includes("/image/upload/")) {
    return url;
  }

  const parts = url.split("/image/upload/");
  if (parts.length !== 2) return url;

  const [prefix, rest] = parts;
  // Avoid double-injecting if transforms are already present
  if (/^(f_|q_|w_|h_|c_)/.test(rest)) {
    return url;
  }

  const transforms = [`f_auto`, `q_${quality}`];
  if (width) transforms.push(`w_${width}`);
  if (height) transforms.push(`h_${height}`);
  if (width || height) transforms.push(`c_${crop}`);

  return `${prefix}/image/upload/${transforms.join(",")}/${rest}`;
}
