import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import type { Employment } from '../../../models/cv.model';
import { formatRange } from '../../cv/render/format';
import { AdminCvService } from '../admin-cv.service';
import { AdminNavComponent } from './admin-nav.component';

@Component({
  selector: 'app-admin-employment-list',
  imports: [RouterLink, MatButton, MatIconButton, MatIcon, AdminNavComponent],
  template: `
    <section class="cva-page">
      <app-admin-nav active="employment">
        <a mat-stroked-button routerLink="/admin/cv">CV versions</a>
        <a mat-flat-button routerLink="/admin/employment/new">New job</a>
      </app-admin-nav>

      <p class="note">
        Every CV and resume version draws its experience from here. Write each job once; each version chooses which
        jobs to show and can swap in its own bullets.
      </p>

      @if (error(); as message) {
        <div class="cva-error" role="alert">{{ message }}</div>
      }

      @if (loading()) {
        <p>Loading…</p>
      } @else if (rows().length === 0) {
        <p class="note">No jobs yet.</p>
      } @else {
        <div class="cva-rows">
          @for (job of rows(); track job._id) {
            <div class="cva-row">
              <div class="main">
                <a class="title" [routerLink]="['/admin/employment', job._id]">{{ job.position }} · {{ job.company }}</a>
                <span class="sub">
                  {{ range(job) }}
                  @if (job.location) {
                    · {{ job.location }}
                  }
                  · {{ job.highlights.length }} {{ job.highlights.length === 1 ? 'bullet' : 'bullets' }}
                </span>
              </div>
              <span class="cva-pill" [class.good]="job.isPublic">{{ job.isPublic ? 'public' : 'private' }}</span>
              <div class="actions">
                <a mat-button [routerLink]="['/admin/employment', job._id]">Edit</a>
                <button
                  mat-icon-button
                  type="button"
                  [class.confirming]="confirming() === job._id"
                  [attr.aria-label]="confirming() === job._id ? 'Confirm deletion' : 'Delete ' + job.company"
                  (click)="remove(job)"
                >
                  <mat-icon>{{ confirming() === job._id ? 'delete_forever' : 'delete' }}</mat-icon>
                </button>
              </div>
            </div>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .note {
      opacity: 0.6;
      font-family: var(--uiFont), sans-serif;
      font-size: 0.85rem;
    }
    .confirming {
      color: hsl(10, 90%, 65%);
    }
  `,
})
export class AdminEmploymentListComponent {
  private cvs = inject(AdminCvService);

  readonly rows = signal<Employment[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly confirming = signal<string | null>(null);

  constructor() {
    this.cvs.employment().subscribe({
      next: (rows) => {
        this.rows.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load employment history.');
        this.loading.set(false);
      },
    });
  }

  range(job: Employment): string {
    return formatRange(job.startDate, job.endDate, job.isCurrent);
  }

  /** The first click arms the button; a second on the same row deletes. */
  remove(job: Employment): void {
    if (this.confirming() !== job._id) {
      this.confirming.set(job._id!);
      return;
    }
    this.confirming.set(null);
    this.cvs.deleteJob(job._id!).subscribe({
      next: () => this.rows.update((rows) => rows.filter((r) => r._id !== job._id)),
      error: () => this.error.set('Could not delete that job.'),
    });
  }
}
