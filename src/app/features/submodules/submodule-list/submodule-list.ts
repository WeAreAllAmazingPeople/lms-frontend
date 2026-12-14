import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';
import { SubmoduleService } from '../submodule.service';
import { LOADING, loadSignal, toLoadState } from '../../../shared/data/load-state';
import { ModuleService } from '../../modules/module.service';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';

/**
 * SUB-3: all sub-modules (coaches only), with a filter on the name and on the module
 * they are linked to. Opened from the "see all" card on the dashboard.
 */
@Component({
  selector: 'app-submodule-list',
  imports: [RouterLink, ErrorMessage],
  templateUrl: './submodule-list.html',
  styleUrl: '../../../shared/styles/overview-page.scss',
})
export class SubmoduleList {
  private readonly submoduleService = inject(SubmoduleService);

  protected readonly search = signal('');
  protected readonly moduleId = signal('');

  protected readonly modules = loadSignal(inject(ModuleService).getModules());


  protected readonly state = toSignal(
    toObservable(this.moduleId).pipe(
      switchMap((moduleId) =>
        toLoadState(
          moduleId
            ? this.submoduleService.getSubmodulesForModule(moduleId)
            : this.submoduleService.getSubmodules(),
        ),
      ),
    ),
    { initialValue: LOADING },
  );


  protected readonly submodules = computed(() => {
    const search = this.search().trim().toLowerCase();
    return (this.state().data ?? []).filter((s) => s.name.toLowerCase().includes(search));
  });


  protected readonly filtered = computed(() => !!this.search().trim() || !!this.moduleId());
}
