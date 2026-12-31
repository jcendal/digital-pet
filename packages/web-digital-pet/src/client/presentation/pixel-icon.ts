import "./pixel-icon.css"

// A single path per shade keeps the pixel grid intact when switching themes.
export const pixelIcon = (rows: readonly string[], className: string) => {
  const ns = "http://www.w3.org/2000/svg"
  const svg = document.createElementNS(ns, "svg")
  const width = rows[0]?.length ?? 0
  svg.setAttribute("class", "pixel-icon " + className)
  svg.setAttribute("viewBox", `0 0 ${width} ${rows.length}`)
  svg.setAttribute("width", String(width))
  svg.setAttribute("height", String(rows.length))
  svg.setAttribute("aria-hidden", "true")
  svg.setAttribute("shape-rendering", "crispEdges")
  const paths = new Map<string, string>()
  rows.forEach((row, y) => {
    for (const [x, shade] of Array.from(row).entries()) {
      if (shade !== ".") paths.set(shade, (paths.get(shade) ?? "") + `M${x} ${y}h1v1h-1Z`)
    }
  })
  for (const [shade, d] of paths) {
    const path = document.createElementNS(ns, "path")
    path.setAttribute("d", d)
    path.setAttribute("fill", `var(--pixel-${shade})`)
    svg.append(path)
  }
  return svg
}
