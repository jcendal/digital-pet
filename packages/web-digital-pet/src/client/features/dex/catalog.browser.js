import { button, el, heading, link, list, note, row, stageName, t, text, token } from "./elements.browser.js"

const select = (id, options, value) => {
  const menu = el("select")
  menu.id = id
  for (const [key, label] of options) menu.add(new Option(label, key))
  menu.value = value
  return menu
}
export const catalog = (panel, model, filters, open, render, refresh) => {
  const header = heading(t("dex"), String(model.discovered).padStart(3, "0") + " / " + model.entries.length)
  const search = el("input")
  search.id = "search"
  search.type = "search"
  search.placeholder = text("dexRender.name")
  search.setAttribute("aria-label", text("dexRender.searchDigimonRecords"))
  search.value = filters.search
  const stage = select(
    "stage",
    [
      ["all", text("dexRender.allStages")],
      ...model.stages.map((s) => [String(s.value), stageName({ stage: s.label, stageKey: s.translationKey })]),
    ],
    filters.stage,
  )
  const discovery = select(
    "discovery",
    [
      ["all", text("dexRender.allRecords")],
      ["registered", text("dexRender.owned")],
      ["unknown", text("dexRender.undiscovered")],
    ],
    filters.discovery,
  )
  stage.setAttribute("aria-label", text("dexClient.stage"))
  discovery.setAttribute("aria-label", text("dexRender.discovery"))
  const entries = list()
  entries.id = "entries"
  const empty = note(text("dexClient.noMatchingRecordsChangeYourFiltersToContinue"))
  empty.id = "no-results"
  const main = model.entries.find((e) => e.id === model.currentNodeId)
  const controls = el("div", "dual")
  const form = el("div", "fields", search, stage, discovery)
  const toggle = button("filters", () => {
    filters.open = !filters.open
    updateForm()
    fill()
    if (filters.open) search.focus()
  })
  const find = button(
    "search",
    () => {
      filters.open = true
      updateForm()
      fill()
      search.focus()
    },
    "btn",
    token("glass", t("search")),
  )
  const refreshButton = button("refresh", refresh, "btn", text("dexRender.refresh"))
  refreshButton.id = "refresh"
  const view = button("layout", () => {
    filters.grid = !filters.grid
    fill()
  })
  form.append(el("div", "dual", view, refreshButton))
  const updateForm = () => {
    form.hidden = !filters.open
    toggle.setAttribute("aria-expanded", String(filters.open))
    toggle.textContent = t("filters") + (filters.open ? " −" : " +")
  }
  controls.append(find, toggle)
  const headingRow = heading(t("collection"))
  const all = link(
    "full",
    () => {
      Object.assign(filters, { discovery: "all", open: true, search: "", stage: "all" })
      render()
    },
    model.entries.length,
  )
  let lastItems
  const fill = () => {
    Object.assign(filters, { search: search.value, stage: stage.value, discovery: discovery.value })
    const query = search.value.trim().toLowerCase()
    const pinned = !filters.open && !query && filters.stage === "all" && filters.discovery === "registered"
    const pin = panel.querySelector(".principal")
    if (pin) pin.hidden = !pinned
    const items = model.entries.filter(
      (entry) =>
        (!pinned || entry.id !== main?.id) &&
        (stage.value === "all" || String(entry.stageNumber) === stage.value) &&
        (discovery.value === "all" || entry.discovered === (discovery.value === "registered")) &&
        (!query ||
          (entry.discovered && entry.id.includes(query)) ||
          (entry.discovered && (entry.name + " " + entry.alternateName).toLowerCase().includes(query))),
    )
    empty.hidden = items.length > 0 || pinned
    all.hidden = discovery.value === "all" && !query && stage.value === "all"
    headingRow.hidden = all.hidden
    headingRow.lastElementChild.textContent = String(items.length)
    entries.classList.toggle("grid", filters.grid)
    view.textContent = text(filters.grid ? "dexRender.list" : "dexRender.grid")
    // Opening the controls or switching layout does not change the collection.
    if (lastItems?.length === items.length && items.every((entry, i) => entry === lastItems[i])) return
    lastItems = items
    entries.replaceChildren(
      ...items.map((entry) => {
        const item = row(
          entry,
          entry.discovered ? entry.name : "???",
          stageName(entry),
          () => open(entry.id),
          entry.discovered ? entry.id : "",
        )
        item.classList.add("entry")
        if (entry.discovered) item.dataset.id = entry.id
        item.setAttribute(
          "aria-label",
          entry.discovered
            ? [entry.id, entry.name, stageName(entry)].join(", ")
            : [text("dexClient.undiscovered"), stageName(entry)].join(", "),
        )
        return item
      }),
    )
  }
  search.oninput = stage.onchange = discovery.onchange = fill
  entries.onkeydown = (event) => {
    const buttons = Array.from(entries.children),
      i = buttons.indexOf(event.target)
    const cols = filters.grid ? Number(getComputedStyle(entries).gridTemplateColumns.split(" ").length) : 1
    const next = {
      Home: 0,
      End: buttons.length - 1,
      ArrowLeft: i - 1,
      ArrowRight: i + 1,
      ArrowUp: i - cols,
      ArrowDown: i + cols,
    }[event.key]
    if (next !== undefined) {
      event.preventDefault()
      buttons[next]?.focus()
    }
  }
  panel.append(header, controls, form)
  if (main?.discovered)
    panel.append(
      el(
        "div",
        "route-list principal",
        row(main, main.name, t("mine") + " · " + stageName(main), () => open(main.id), main.id),
      ),
    )
  panel.append(el("div", "", headingRow, entries, empty), all)
  updateForm()
  fill()
}
