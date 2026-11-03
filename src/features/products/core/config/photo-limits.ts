/**
 * Photos a product may have; its one video doesn't count. Matches the
 * backend's maxProductPhotos.
 *
 * Products with variants need room for several photos per colour: the
 * variant and colour-gallery pickers choose from this gallery rather
 * than taking their own uploads.
 */
export const MAX_SIMPLE_IMAGES = 9;
export const MAX_VARIABLE_IMAGES = 40;
