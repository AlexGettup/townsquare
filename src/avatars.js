// Pictures players can choose for their seat: square images in
// assets/avatars, named by their id (animal-01.webp…). Only free pictures made by
// people (public domain), see assets/avatars/SOURCES.md.
const images = require.context("./assets/avatars", false, /\.webp$/);

/** Ids of every picture, in number order (animal-99 before animal-100) */
export const AVATARS = images
  .keys()
  .map((key) => key.replace(/^\.\/(.*)\.webp$/, "$1"))
  .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));

/**
 * URL of a picture, or "" if there is no such one (an old or unknown id)
 * @param id
 */
export const avatarUrl = (id) =>
  id && AVATARS.includes(id) ? images(`./${id}.webp`) : "";

/** The picker's sections, by id prefix (their titles are in modals.avatar) */
export const AVATAR_SECTIONS = ["animal", "museum", "people"]
  .map((id) => ({
    id,
    avatars: AVATARS.filter((avatar) => avatar.startsWith(`${id}-`)),
  }))
  .filter((section) => section.avatars.length);
