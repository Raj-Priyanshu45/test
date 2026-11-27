const configured = import.meta.env.VITE_REQUEST_ENDPOINT?.trim();
export const netlifyForms = !configured && import.meta.env.VITE_NETLIFY_FORMS === 'true';
export const endpoint = configured || (netlifyForms ? '/' : '');
