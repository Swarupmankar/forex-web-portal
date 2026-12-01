// Demo switch for the Xnoma feature screens (read-only access, marketing and copy accounts).
// Off unless NEXT_PUBLIC_DEMO_FEATURES=true at build time; when off, every demo path is dead code.
// Demo sessions use mock data on the browser's simulated practice engine and never call the server.
export const DEMO_FEATURES = process.env.NEXT_PUBLIC_DEMO_FEATURES === 'true';
