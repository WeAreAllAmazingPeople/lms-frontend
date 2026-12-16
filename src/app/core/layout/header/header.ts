import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeService } from '../../services/theme.service';
import { AuthService } from '../../auth/auth.service';
import { BreadcrumbService } from '../breadcrumbs/breadcrumb.service';

@Component({
  imports: [RouterLink],
  selector: 'app-header',
  styleUrl: './header.scss',
  templateUrl: './header.html',
})
export class Header {
  readonly navOpen = input(false);
  readonly menuToggle = output<void>();

  protected readonly themeService = inject(ThemeService);
  protected readonly isDark = computed(() => this.themeService.theme() === 'dark');

  protected readonly auth = inject(AuthService);
  // "Jane Doe" -> "JD"
  protected readonly initials = computed(() =>
    this.auth
      .displayName()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join(''),
  );

  /** Breadcrumb of the current page, shown like a terminal path: ~/lms / Courses / Java. */
  protected readonly crumbs = inject(BreadcrumbService).crumbs;
}
