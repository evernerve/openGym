// Text that spills out of its box or the picture is the most common fault, so every tool warns about it.
export async function overflow(page, name, selector) {
  const spills = await page.evaluate((query) => [...document.querySelectorAll(query)]
    .filter((e) => { const r = e.getBoundingClientRect(); return e.scrollWidth > e.clientWidth + 1 || r.right > innerWidth - 20 || r.bottom > innerHeight - 20 || r.left < 20; })
    .map((e) => e.textContent.trim().slice(0, 50)), selector);
  if (spills.length) console.warn(`${name}: text runs over:`, spills);
}
