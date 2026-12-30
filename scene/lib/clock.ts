/** Pont entre l'horloge unique (GSAP) et le rendu 3D : la scène se branche ici quand elle est prête. */
export const frames: { render: ((ms: number, dt: number) => void) | null; gl: { render: unknown } | null } = { render: null, gl: null };
