import { Component, computed, HostListener, inject, isDevMode, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Header } from './header/header';
import { Footer } from './footer/footer';
import { ErrorMessage } from '../../shared/components/error-message/error-message';
import { CurrentUserService } from '../user/current-user.service';
import { AuthService } from '../auth/auth.service';

interface NavItem {
  label: string;
  path: string;
  icon: string; // bootstrap-icons class
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Header, Footer, ErrorMessage],
  templateUrl: './layout.html',
  styleUrl: './layout.scss',
})
export class Layout {
  protected readonly navOpen = signal(false);
  protected readonly currentUser = inject(CurrentUserService);
  private readonly auth = inject(AuthService);

  /** Shown in the sidebar footer: a production build says "production", `ng serve` says "development". */
  protected readonly envName = isDevMode() ? 'development' : 'production';

  /**
   * The nav items for this user: classes first (coaches teach them, students follow one),
   * then courses. Logged-out visitors only see the courses.
   */
  protected readonly navGroups = computed<NavGroup[]>(() => {
    const items: NavItem[] = [];
    if (this.auth.isCoach()) {
      items.push({ label: 'Dashboard', path: '/dashboard', icon: 'bi-grid-1x2' });
    }
    if (this.auth.isLoggedIn()) {
      items.push({
        label: this.auth.isCoach() ? 'My Classes' : 'My Class(es)',
        path: '/my-classes',
        icon: 'bi-people',
      });
    }
    items.push({ label: 'Courses', path: '/courses', icon: 'bi-journal-code' });
    return [{ label: 'learn', items }];
  });

  toggleNav(): void {
    this.navOpen.update((open) => !open);
  }

  closeNav(): void {
    this.navOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeNav();
  }
}
