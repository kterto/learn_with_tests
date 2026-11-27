// Lets TypeScript accept Vite's `?raw` imports (the harness source).
declare module "*.py?raw" {
  const source: string;
  export default source;
}
