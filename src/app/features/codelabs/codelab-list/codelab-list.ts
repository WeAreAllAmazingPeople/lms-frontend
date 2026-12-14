import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';
import { loadSignal } from '../../../shared/data/load-state';
import { CodelabService } from '../codelab.service';

/**
 * All codelabs (coaches only), with a filter on the name. Opened from the "see all" card on the
 * dashboard; each codelab opens its detail page.
 */
@Component({
  selector: 'app-codelab-list',
  imports: [RouterLink, ErrorMessage],
  templateUrl: './codelab-list.html',
  styleUrl: '../../../shared/styles/overview-page.scss',
})
export class CodelabList {
  protected readonly search = signal('');

  protected readonly state = loadSignal(inject(CodelabService).getCodelabs());

  protected readonly codelabs = computed(() => {
    const search = this.search().trim().toLowerCase();
    return (this.state().data ?? []).filter((c) => c.name.toLowerCase().includes(search));
  });
}
