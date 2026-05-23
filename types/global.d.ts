// Side-effect CSS imports usados pelo App Router (`import './globals.css'`).
// Next.js processa CSS via webpack/turbopack; o tsc precisa apenas saber
// que o módulo existe.
declare module '*.css';
declare module '*.scss';
declare module '*.module.css' {
  const classes: { readonly [key: string]: string };
  export default classes;
}
declare module '*.module.scss' {
  const classes: { readonly [key: string]: string };
  export default classes;
}
