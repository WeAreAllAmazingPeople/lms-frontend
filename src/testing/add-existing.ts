/** Opens "Add existing ...", picks `id` from the library and submits. */
export async function addExisting(
  el: HTMLElement,
  fixture: { whenStable: () => Promise<unknown> },
  flushLibrary: () => void,
  id: string,
) {
  const open = Array.from(el.querySelectorAll('app-add-existing button')).find((b) =>
    b.textContent?.includes('Add existing'),
  ) as HTMLButtonElement;
  open.click();
  await fixture.whenStable();
  flushLibrary();
  await fixture.whenStable();
  const select = el.querySelector('app-add-existing select') as HTMLSelectElement;
  select.value = id;
  select.dispatchEvent(new Event('change'));
  await fixture.whenStable();
  el.querySelector('app-add-existing form')!.dispatchEvent(new Event('submit'));
  await fixture.whenStable();
}
