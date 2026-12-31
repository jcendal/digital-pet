const paths = {
  fusion: "M0 1H4V3H6V5H10V3H12V1H16V7H14V9H12V11H10V13H9V15H7V13H6V11H4V9H2V7H0ZM7 7H9V8H10V10H9V11H7V10H6V8H7Z",
  strength:
    "M0 5H2V3H3V2H5V3H6V7H10V3H11V2H13V3H14V5H16V11H14V13H13V14H11V13H10V9H6V13H5V14H3V13H2V11H0ZM3 4H4V12H3ZM12 4H13V12H12Z",
  evasion:
    "M0 2h5v2H0ZM1 6h3v2H1ZM6 4h4V3h3V2h3v4h-2v1h-4v1h4v1h-2v1H8v1h3v1H9v2H5v1H2v-1H1v-3h2V9h1V7h2ZM7 5v1H6v2h1V7h1V6h3V5Z",
  check: "M0 5H2V7H4V9H6V7H8V5H10V3H12V1H14V5H12V7H10V9H8V11H6V13H4V11H2V9H0Z",
  back: "M10 1h2v3h-2v2H8v2H6v1h2v2h2v2h2v3h-2v-2H8v-2H6v-2H4V7h2V5h2V3h2Z",
  next: "M4 1h2v2h2v2h2v2h2v3h-2v2H8v2H6v2H4v-3h2v-2h2V9h2V8H8V6H6V4H4Z",
  heart: "M1 3h2V1h4v2h2V1h4v2h2v6h-2v2h-2v2H9v2H7v-2H5v-2H3V9H1z",
  flag: "M2 1h2v1h4v1h5V2h2v8h-2v1H8v-1H4v5H2z",
  lock: "M5 0h6v2h2v5h2v9H1V7h2V2h2zm0 7h6V2H5zm2 2v4h2V9Z",
  map: "M0 3h2V2h2V1h2v1h2v1h2V2h2V1h4v13h-3v1h-3v1H8v-1H6v-1H4v1H0zm2 2v7h2V4zm5 0v7h2V5zm5-1v8h2V3h-2Z",
  shell:
    "M6 0h4v1H6ZM4 1h2v2H4ZM10 1h2v2h-2ZM3 3h1v2H3ZM12 3h1v2h-1ZM2 5h1v3H2ZM13 5h1v3h-1ZM1 8h1v4H1ZM14 8h1v4h-1ZM2 12h1v2H2ZM13 12h1v2h-1ZM3 14h2v1H3ZM11 14h2v1h-2ZM5 15h6v1H5ZM7 6h2v2h2v2H9v2H7v-2H5V8h2Z",
  glass: "M3 1h7v2h2v7h-1v1h2v2h2v2h-3v-2h-2v-2H3v-1H1V3h2zm1 2v1H3v5h6V8h1V3z",
}

export const svg = (d: string, cls: string) => {
  const ns = "http://www.w3.org/2000/svg"
  const image = document.createElementNS(ns, "svg")
  image.setAttribute("class", cls)
  image.setAttribute("viewBox", "0 0 16 16")
  image.setAttribute("aria-hidden", "true")
  const path = document.createElementNS(ns, "path")
  path.setAttribute("d", d)
  path.setAttribute("fill", "currentColor")
  path.setAttribute("fill-rule", "evenodd")
  image.append(path)
  return image
}
export const symbol = (key: keyof typeof paths) => svg(paths[key], "symbol " + key)
