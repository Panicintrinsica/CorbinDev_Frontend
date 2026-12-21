import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButton } from '@angular/material/button';
import { AuthService } from '../../../auth/auth.service';

/** The admin section links, for the CV builder's pages. */
@Component({
  selector: 'app-admin-nav',
  imports: [RouterLink, MatButton],
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: 1rem;
    }
    .links {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem;
    }
    a.active {
      color: var(--accent);
      font-weight: 700;
    }
    .pusher {
      flex: 1;
    }
  `,
  template: `
    <div class="links">
      <a mat-button routerLink="/admin/home">Home</a>
      <a mat-button routerLink="/admin/articles">Articles</a>
      <a mat-button routerLink="/admin/projects">Projects</a>
      <a mat-button routerLink="/admin/skills">Skills</a>
      <a mat-button routerLink="/admin/cv" [class.active]="active() === 'cv'">CV</a>
      <a mat-button routerLink="/admin/employment" [class.active]="active() === 'employment'">Employment</a>
      <a mat-button routerLink="/admin/profile">Profile</a>
    </div>
    <div class="pusher"></div>
    <ng-content />
    <button mat-button type="button" (click)="signOut()">Sign out</button>
  `,
})
export class AdminNavComponent {
  private auth = inject(AuthService);
  readonly active = input<'cv' | 'employment' | ''>('');

  async signOut(): Promise<void> {
    await this.auth.logout();
    location.assign('/admin/login');
  }
}
