/**
 * Helpers to request optimized versions of Cloudinary images and videos.
 *
 * The database stores the original full-size URL, for example:
 *   https://res.cloudinary.com/<cloud>/image/upload/v123/malaso/gallery/photo.jpg
 *
 * Cloudinary can resize and compress on the fly when transformations are inserted
 * right after "/upload/". Visitors then download a small, modern-format file
 * (WebP/AVIF) instead of a multi-megabyte original.
 *
 * URLs that do not come from Cloudinary are returned untouched.
 */

const UPLOAD_MARKER = '/upload/';

function isCloudinaryUrl(url) {
  return (
    typeof url === 'string' &&
    url.includes('res.cloudinary.com') &&
    url.includes(UPLOAD_MARKER)
  );
}

function withTransformations(url, transformations) {
  return url.replace(UPLOAD_MARKER, `${UPLOAD_MARKER}${transformations}/`);
}

/**
 * Optimized image URL.
 * @param {string} url Original Cloudinary URL
 * @param {{ width?: number, height?: number, crop?: string }} [options]
 */
export function cloudinaryUrl(url, { width, height, crop = 'limit' } = {}) {
  if (!isCloudinaryUrl(url)) return url;

  const parts = ['f_auto', 'q_auto'];
  if (width) parts.push(`w_${width}`);
  if (height) parts.push(`h_${height}`);
  if (width || height) parts.push(`c_${crop}`);

  return withTransformations(url, parts.join(','));
}

/**
 * "srcset" attribute value so the browser picks the right size for the screen.
 * @param {string} url Original Cloudinary URL
 * @param {number[]} widths Widths to generate, e.g. [400, 800, 1200]
 * @returns {string | undefined} undefined when the URL is not a Cloudinary URL
 */
export function cloudinarySrcSet(url, widths) {
  if (!isCloudinaryUrl(url)) return undefined;

  return widths
    .map((width) => `${cloudinaryUrl(url, { width })} ${width}w`)
    .join(', ');
}

/**
 * Still image (first frame) of a Cloudinary video, used as a thumbnail or poster.
 * @param {string} url Original Cloudinary video URL
 * @param {number} [width]
 * @returns {string | null} null when a poster cannot be generated
 */
export function videoPosterUrl(url, width = 800) {
  if (!isCloudinaryUrl(url)) return null;

  const transformed = withTransformations(url, `so_0,f_jpg,q_auto,w_${width},c_limit`);
  return transformed.replace(/\.[a-z0-9]+(\?.*)?$/i, '.jpg$1');
}
