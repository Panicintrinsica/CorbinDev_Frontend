import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { emptyBasics, newId, type CvBasics } from '../../../models/cv.model';
import { AdminCvService } from '../admin-cv.service';
import { AdminNavComponent } from './admin-nav.component';

const CONTACT_TYPES = [
  'email',
  'phone',
  'website',
  'linkedin',
  'github',
  'mastodon',
  'bluesky',
  'twitch',
  'youtube',
  'instagram',
  'pixelfed',
  'other',
];

/**
 * The details every version shares: who you are, how to reach you, schooling,
 * certifications and languages. Edited once here, used by all versions.
 */
@Component({
  selector: 'app-admin-cv-basics',
  imports: [FormsModule, RouterLink, MatButton, MatIconButton, MatIcon, AdminNavComponent],
  templateUrl: './cv-basics.component.html',
  styles: `
    .head {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: 1rem;
    }
    .head h1 {
      margin: 0;
      font-size: 1.4rem;
    }
    .pusher {
      flex: 1;
    }
    .state {
      font-family: var(--uiFont), sans-serif;
      font-size: 0.75rem;
      opacity: 0.6;
    }
    .state.unsaved {
      color: var(--secondary);
      opacity: 0.9;
    }
    section.block {
      margin-bottom: 1.75rem;
    }
    section.block > h2 {
      margin: 0 0 0.6rem;
      font-size: 1rem;
    }
    .note {
      margin: 0 0 0.75rem;
      opacity: 0.6;
      font-family: var(--uiFont), sans-serif;
      font-size: 0.8rem;
    }
    .row-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
      gap: 0.6rem 0.9rem;
      padding-right: 2rem;
    }
    .add {
      align-self: flex-start;
    }
  `,
})
export class AdminCvBasicsComponent {
  private cvs = inject(AdminCvService);

  readonly types = CONTACT_TYPES;
  readonly basics = signal<CvBasics>(emptyBasics());
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly savedAt = signal<Date | null>(null);
  private readonly snapshot = signal(JSON.stringify(emptyBasics()));
  readonly dirty = computed(() => JSON.stringify(this.basics()) !== this.snapshot());

  constructor() {
    this.cvs.basics().subscribe({
      next: (basics) => {
        this.basics.set(basics);
        this.snapshot.set(JSON.stringify(basics));
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load your details.');
        this.loading.set(false);
      },
    });
  }

  set<K extends keyof CvBasics>(key: K, value: CvBasics[K]): void {
    this.basics.update((b) => ({ ...b, [key]: value }));
  }

  /** Edits one row of a list by id. */
  edit<K extends 'contacts' | 'languages' | 'education' | 'certifications'>(
    key: K,
    id: string,
    changes: Partial<CvBasics[K][number]>,
  ): void {
    this.basics.update((b) => ({
      ...b,
      [key]: (b[key] as Array<{ id: string }>).map((row) => (row.id === id ? { ...row, ...changes } : row)),
    }));
  }

  remove(key: 'contacts' | 'languages' | 'education' | 'certifications', id: string): void {
    this.basics.update((b) => ({ ...b, [key]: (b[key] as Array<{ id: string }>).filter((row) => row.id !== id) }));
  }

  addContact(): void {
    this.set('contacts', [
      ...this.basics().contacts,
      { id: newId(), type: 'email', label: '', value: '', url: '', isPublic: false },
    ]);
  }

  addLanguage(): void {
    this.set('languages', [...this.basics().languages, { id: newId(), name: '', level: '' }]);
  }

  addEducation(): void {
    this.set('education', [
      ...this.basics().education,
      {
        id: newId(),
        school: '',
        degree: '',
        field: '',
        location: '',
        startDate: '',
        endDate: '',
        gpa: '',
        notes: '',
        isPublic: true,
      },
    ]);
  }

  addCertification(): void {
    this.set('certifications', [
      ...this.basics().certifications,
      { id: newId(), name: '', issuer: '', date: '', url: '', isPublic: true },
    ]);
  }

  save(): void {
    this.saving.set(true);
    this.error.set(null);
    this.cvs.saveBasics(this.basics()).subscribe({
      next: (saved) => {
        this.basics.set(saved);
        this.snapshot.set(JSON.stringify(saved));
        this.savedAt.set(new Date());
        this.saving.set(false);
      },
      error: (e) => {
        this.error.set(e?.error?.error ?? 'Could not save.');
        this.saving.set(false);
      },
    });
  }
}
