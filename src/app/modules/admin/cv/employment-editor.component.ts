import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButton } from '@angular/material/button';
import { NgSelectComponent } from '@ng-select/ng-select';
import { emptyEmployment, type EmploymentDraft } from '../../../models/cv.model';
import type { SkillTag } from '../../../models/skill.model';
import { AdminSkillService } from '../admin-skill.service';
import { AdminCvService } from '../admin-cv.service';
import { AdminNavComponent } from './admin-nav.component';

@Component({
  selector: 'app-admin-employment-editor',
  imports: [FormsModule, RouterLink, MatButton, NgSelectComponent, AdminNavComponent],
  template: `
    <section class="cva-page">
      <app-admin-nav active="employment">
        <a mat-button routerLink="/admin/employment">← Employment</a>
        @if (dirty()) {
          <span class="state">Unsaved changes</span>
        }
        <button mat-flat-button type="button" [disabled]="saving()" (click)="save()">
          {{ saving() ? 'Saving…' : 'Save' }}
        </button>
      </app-admin-nav>

      @if (error(); as message) {
        <div class="cva-error" role="alert">{{ message }}</div>
      }

      @if (loading()) {
        <p>Loading…</p>
      } @else {
        @let j = draft();
        <div class="cva-grid">
          <label class="cva-field">
            <span>Position *</span>
            <input type="text" [ngModel]="j.position" (ngModelChange)="set('position', $event)" />
          </label>
          <label class="cva-field">
            <span>Company *</span>
            <input type="text" [ngModel]="j.company" (ngModelChange)="set('company', $event)" />
          </label>
          <label class="cva-field">
            <span>Location</span>
            <input type="text" [ngModel]="j.location" (ngModelChange)="set('location', $event)" />
          </label>
          <label class="cva-field">
            <span>Company link</span>
            <input type="url" [ngModel]="j.url" (ngModelChange)="set('url', $event)" />
          </label>
          <label class="cva-field">
            <span>Start * (YYYY-MM)</span>
            <input type="text" placeholder="2021-03" [ngModel]="j.startDate" (ngModelChange)="set('startDate', $event)" />
          </label>
          <label class="cva-field">
            <span>End (YYYY-MM)</span>
            <input
              type="text"
              placeholder="2023-08"
              [disabled]="j.isCurrent"
              [ngModel]="j.endDate"
              (ngModelChange)="set('endDate', $event)"
            />
          </label>
          <div class="checks">
            <label class="cva-check">
              <input type="checkbox" [checked]="j.isCurrent" (change)="set('isCurrent', $any($event.target).checked)" />
              I still work here
            </label>
            <label class="cva-check">
              <input type="checkbox" [checked]="j.isPublic" (change)="set('isPublic', $any($event.target).checked)" />
              Show on the public CV
            </label>
          </div>

          <label class="cva-field wide">
            <span>Summary (markdown, optional) — a sentence or two under the job title</span>
            <textarea rows="3" [ngModel]="j.summary" (ngModelChange)="set('summary', $event)"></textarea>
          </label>

          <label class="cva-field wide">
            <span>Bullet points — one per line (markdown allowed)</span>
            <textarea rows="9" [ngModel]="bullets()" (ngModelChange)="bullets.set($event)"></textarea>
            <span class="hint">A version can replace these with its own wording.</span>
          </label>

          <div class="cva-field wide">
            <span>Skills used</span>
            <ng-select
              [items]="skills()"
              [multiple]="true"
              bindLabel="name"
              bindValue="_id"
              placeholder="Select skills…"
              [ngModel]="j.skills"
              (ngModelChange)="set('skills', $event)"
            ></ng-select>
          </div>
        </div>
      }
    </section>
  `,
  styles: `
    .checks {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      justify-content: center;
    }
    .state {
      font-family: var(--uiFont), sans-serif;
      font-size: 0.75rem;
      color: var(--secondary);
    }
  `,
})
export class AdminEmploymentEditorComponent {
  private cvs = inject(AdminCvService);
  private skillService = inject(AdminSkillService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly id = signal<string | null>(null);
  readonly draft = signal<EmploymentDraft>(emptyEmployment());
  /** The bullets as typed, so a trailing newline survives; split on save. */
  readonly bullets = signal('');
  readonly skills = signal<SkillTag[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  private readonly snapshot = signal(this.serialize(emptyEmployment(), ''));

  readonly dirty = computed(() => this.serialize(this.draft(), this.bullets()) !== this.snapshot());

  constructor() {
    this.skillService.listIds().subscribe({ next: (s) => this.skills.set(s), error: () => {} });

    const id = this.route.snapshot.paramMap.get('id');
    if (id && id !== 'new') {
      this.id.set(id);
      this.loading.set(true);
      this.cvs.job(id).subscribe({
        next: (job) => {
          const { _id, skills, ...rest } = job;
          const draft: EmploymentDraft = { ...emptyEmployment(), ...rest, skills: skills.map((s) => s._id!) };
          const bullets = job.highlights.join('\n');
          this.draft.set(draft);
          this.bullets.set(bullets);
          this.snapshot.set(this.serialize(draft, bullets));
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Could not load that job.');
          this.loading.set(false);
        },
      });
    }
  }

  private serialize(draft: EmploymentDraft, bullets: string): string {
    return JSON.stringify([draft, bullets]);
  }

  set<K extends keyof EmploymentDraft>(key: K, value: EmploymentDraft[K]): void {
    this.draft.update((d) => ({ ...d, [key]: value }));
  }

  save(): void {
    const body: EmploymentDraft = {
      ...this.draft(),
      endDate: this.draft().isCurrent ? '' : this.draft().endDate,
      highlights: this.bullets()
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    };

    this.saving.set(true);
    this.error.set(null);

    const request = this.id() ? this.cvs.updateJob(this.id()!, body) : this.cvs.createJob(body);
    request.subscribe({
      next: () => this.router.navigate(['/admin/employment']),
      error: (e) => {
        this.error.set(e?.error?.error ?? 'Could not save.');
        this.saving.set(false);
      },
    });
  }
}
