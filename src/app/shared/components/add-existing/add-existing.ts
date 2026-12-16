import { Component, computed, input, output, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ErrorMessage } from '../error-message/error-message';

export interface NamedItem {
  id: string;
  name: string;
}

let nextId = 0;

/**
 * "Add existing ..." on a parent page (course, module, submodule): a coach picks an item from the
 * library that is not linked yet, and it is linked to the parent. Emits `added` afterwards, so the
 * parent page can load its children again.
 */
@Component({
  selector: 'app-add-existing',
  imports: [ErrorMessage],
  templateUrl: './add-existing.html',
  styleUrl: './add-existing.scss',
})
export class AddExisting {
  /** What is added, in the singular: 'module', 'submodule', 'codelab'. */
  readonly kind = input.required<string>();
  /** Loads the library to pick from; called each time the picker opens. */
  readonly options = input.required<() => Observable<NamedItem[]>>();
  /** Links the chosen item to the parent. */
  readonly link = input.required<(id: string) => Observable<unknown>>();
  /** The children the parent already has; they are not offered. */
  readonly excludeIds = input<readonly string[]>([]);

  readonly added = output<NamedItem>();

  protected readonly selectId = `add-existing-${nextId++}`;
  protected readonly open = signal(false);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly selectedId = signal('');
  protected readonly error = signal<HttpErrorResponse | null>(null);
  private readonly library = signal<NamedItem[]>([]);

  protected readonly available = computed(() => {
    const taken = new Set(this.excludeIds());
    return this.library().filter((item) => !taken.has(item.id));
  });

  protected openPicker(): void {
    this.open.set(true);
    this.loading.set(true);
    this.error.set(null);
    this.options()().subscribe({
      next: (items) => {
        this.library.set(items);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
  }

  protected close(): void {
    this.open.set(false);
    this.selectedId.set('');
    this.error.set(null);
  }

  protected add(): void {
    const item = this.available().find((i) => i.id === this.selectedId());
    if (!item || this.saving()) return;

    this.saving.set(true);
    this.error.set(null);
    this.link()(item.id).subscribe({
      next: () => {
        this.saving.set(false);
        this.close();
        this.added.emit(item);
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.error.set(error);
      },
    });
  }
}
