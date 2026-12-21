import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import type { CvDocumentSummary, CvLayout } from '../../../models/cv.model';
import { AdminCvService } from '../admin-cv.service';
import { AdminNavComponent } from './admin-nav.component';

@Component({
  selector: 'app-admin-cv-list',
  imports: [FormsModule, RouterLink, DatePipe, MatButton, MatIconButton, MatIcon, AdminNavComponent],
  template: `
    <section class="cva-page">
      <app-admin-nav active="cv">
        <a mat-stroked-button routerLink="/admin/cv/basics">Personal details</a>
        <a mat-stroked-button routerLink="/admin/employment">Employment history</a>
      </app-admin-nav>

      @if (error(); as message) {
        <div class="cva-error" role="alert">{{ message }}</div>
      }

      <form class="cva-card create" (ngSubmit)="create()">
        <label class="cva-field grow">
          <span>New version — name it for the company or role</span>
          <input type="text" name="name" placeholder="e.g. Acme — Staff Engineer" [(ngModel)]="newName" />
        </label>
        <label class="cva-field">
          <span>Layout</span>
          <select name="layout" [(ngModel)]="newLayout">
            <option value="resume">Resume — single column</option>
            <option value="cv">CV — two column (Europass style)</option>
          </select>
        </label>
        <button mat-flat-button type="submit" [disabled]="creating()">Create</button>
      </form>

      @if (loading()) {
        <p class="empty">Loading…</p>
      } @else if (rows().length === 0) {
        <p class="empty">No versions yet. Create one above.</p>
      } @else {
        <div class="cva-rows">
          @for (cv of rows(); track cv._id) {
            <div class="cva-row">
              <div class="main">
                <a class="title" [routerLink]="['/admin/cv', cv._id]">{{ cv.name }}</a>
                <span class="sub">
                  {{ cv.layout === 'cv' ? 'CV · two column' : 'Resume · single column' }} · {{ cv.theme }} ·
                  {{ cv.paper === 'a4' ? 'A4' : 'Letter' }} · up to {{ cv.maxPages }}
                  {{ cv.maxPages === 1 ? 'page' : 'pages' }}
                  @if (targetOf(cv); as target) {
                    · for {{ target }}
                  }
                  · edited {{ cv.updatedAt | date: 'mediumDate' }}
                </span>
              </div>

              @if (cv.isPublicCv) {
                <span class="cva-pill good">Public CV</span>
              }

              <div class="actions">
                <a mat-button [routerLink]="['/admin/cv', cv._id]">Edit</a>
                <button mat-button type="button" (click)="duplicate(cv)">Duplicate</button>
                <button mat-button type="button" (click)="togglePublic(cv)">
                  {{ cv.isPublicCv ? 'Unpublish' : 'Make public CV' }}
                </button>
                <button
                  mat-icon-button
                  type="button"
                  [class.confirming]="confirming() === cv._id"
                  [attr.aria-label]="confirming() === cv._id ? 'Confirm deletion of ' + cv.name : 'Delete ' + cv.name"
                  (click)="remove(cv)"
                >
                  <mat-icon>{{ confirming() === cv._id ? 'delete_forever' : 'delete' }}</mat-icon>
                </button>
              </div>
            </div>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .create {
      display: flex;
      align-items: flex-end;
      flex-wrap: wrap;
      gap: 0.75rem 1rem;
      margin-bottom: 1.25rem;
    }
    .grow {
      flex: 1;
      min-width: 14rem;
    }
    .empty {
      opacity: 0.5;
    }
    .confirming {
      color: hsl(10, 90%, 65%);
    }
  `,
})
export class AdminCvListComponent {
  private cvs = inject(AdminCvService);
  private router = inject(Router);

  readonly rows = signal<CvDocumentSummary[]>([]);
  readonly loading = signal(true);
  readonly creating = signal(false);
  readonly error = signal<string | null>(null);
  readonly confirming = signal<string | null>(null);

  newName = '';
  newLayout: CvLayout = 'resume';

  constructor() {
    this.load();
  }

  targetOf(cv: CvDocumentSummary): string {
    return [cv.target?.position, cv.target?.company].filter(Boolean).join(' at ');
  }

  private load(): void {
    this.cvs.list().subscribe({
      next: (rows) => {
        this.rows.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load your versions.');
        this.loading.set(false);
      },
    });
  }

  create(): void {
    const name = this.newName.trim();
    if (!name) {
      this.error.set('Give the version a name first.');
      return;
    }
    this.creating.set(true);
    this.cvs.create({ name, layout: this.newLayout }).subscribe({
      next: (doc) => this.router.navigate(['/admin/cv', doc._id]),
      error: (e) => {
        this.error.set(e?.error?.error ?? 'Could not create the version.');
        this.creating.set(false);
      },
    });
  }

  duplicate(cv: CvDocumentSummary): void {
    this.cvs.copy(cv._id!).subscribe({
      next: () => this.load(),
      error: () => this.error.set('Could not duplicate that version.'),
    });
  }

  togglePublic(cv: CvDocumentSummary): void {
    this.cvs.setPublic(cv._id!, !cv.isPublicCv).subscribe({
      next: () => this.load(),
      error: () => this.error.set('Could not change which version is public.'),
    });
  }

  /** The first click arms the button; a second on the same row deletes. */
  remove(cv: CvDocumentSummary): void {
    if (this.confirming() !== cv._id) {
      this.confirming.set(cv._id!);
      return;
    }
    this.confirming.set(null);
    this.cvs.delete(cv._id!).subscribe({
      next: () => this.rows.update((rows) => rows.filter((r) => r._id !== cv._id)),
      error: () => this.error.set('Could not delete that version.'),
    });
  }
}
