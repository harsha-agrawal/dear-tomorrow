/** Project identity and links. One place to change if the repository moves. */
export const AUTHOR = 'Harsha Agrawal'
export const AUTHOR_URL = 'https://github.com/harsha-agrawal'
export const REPO_URL = 'https://github.com/harsha-agrawal/dear-tomorrow'
export const ISSUES_URL = `${REPO_URL}/issues`
export const LICENSE_URL = `${REPO_URL}/blob/main/LICENSE`

/** Optional canonical site address, set at build time (for example your pages.dev address). */
export const SITE_URL: string = (import.meta.env.VITE_SITE_URL as string | undefined) ?? ''

export const TAGLINE = "For the life you're still becoming."
export const SECOND_TAGLINE = 'A little corner of the internet for the person you’re becoming.'
