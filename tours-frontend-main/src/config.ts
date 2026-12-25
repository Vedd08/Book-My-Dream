// The backend address (Render) comes from VITE_API_URL in Vercel. Local dev uses the Vite proxy.
export const API_URL = import.meta.env.VITE_API_URL || '';

export const getImageUrl = (path: string | undefined) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  if (path.startsWith('uploads/') || path.startsWith('uploads\\')) return `${API_URL}/${path.replace('\\', '/')}`;
  if (path.startsWith('/uploads/')) return `${API_URL}${path}`;
  return path;
};