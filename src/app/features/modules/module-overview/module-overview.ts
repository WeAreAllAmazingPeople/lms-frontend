import { Component, inject, input, OnInit, signal } from '@angular/core';
import { ModuleService } from '../module.service';
import { SubmoduleService } from '../../submodules/submodule.service';
import { Module } from '../module.model';
import { Submodule } from '../../submodules/submodule.model';
import { HttpErrorResponse } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { ErrorMessage } from '../../../shared/components/error-message/error-message';
import { RouterLink } from '@angular/router';

@Component({
  imports: [ErrorMessage, RouterLink],
  selector: 'app-module-overview',
  styleUrl: '../course-modules/course-modules.scss',
  templateUrl: './module-overview.html',
})
export class ModuleOverview implements OnInit {
  private readonly moduleService = inject(ModuleService);
  private readonly submoduleService = inject(SubmoduleService);

  // Filled with route parameter moduleId
  readonly moduleId = input.required<string>();

  protected readonly module = signal<Module | null>(null);
  protected readonly submodules = signal<Submodule[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<HttpErrorResponse | null>(null);

  ngOnInit(): void {
    forkJoin({
      module: this.moduleService.getModule(this.moduleId()),
      submodules: this.submoduleService.getSubmodulesForModule(this.moduleId()),
    }).subscribe({
      next: ({ module, submodules }) => {
        this.module.set(module);
        this.submodules.set(submodules);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.error.set(error);
        this.loading.set(false);
      },
    });
  }
}
