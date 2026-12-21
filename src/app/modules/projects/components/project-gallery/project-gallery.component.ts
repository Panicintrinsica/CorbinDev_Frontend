import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { resolveMediaUrl } from '../../../../services/media.service';
import { GalleryItem, thumbnailOf } from '../../../../models/gallery.model';
import { youTubeThumbnail } from '../../../../util/youtube';
import { GalleryLightboxComponent } from './gallery-lightbox.component';

/**
 * A project's gallery: a grid of equally sized thumbnail cards, each with its caption. Choosing
 * one opens it large over a dimmed page (see `GalleryLightboxComponent`).
 *
 * The grid only ever loads the thumbnail rung; the full-size file is requested when
 * the lightbox opens, and a YouTube embed is not created at all until then, so a
 * gallery of videos costs a single small still per item.
 */
@Component({
  selector: 'app-project-gallery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (items().length > 0) {
      <ul class="gallery" aria-label="Project gallery">
        @for (item of items(); track $index) {
          <li>
            <button type="button" (click)="open($index)" [attr.aria-label]="'View: ' + item.caption">
              <img
                [src]="thumb(item).url"
                [attr.width]="thumb(item).width ?? null"
                [attr.height]="thumb(item).height ?? null"
                [alt]="item.caption"
                loading="lazy"
                decoding="async"
              />
              @if (item.type === 'video') {
                <span class="play" aria-hidden="true">▶</span>
              }
            </button>
            <p class="caption">{{ item.caption }}</p>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    .gallery {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 13rem), 1fr));
      gap: 1rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    /* Each item is a small card: thumbnail and caption share one surface. */
    li {
      display: flex;
      flex-direction: column;
      margin: 0;
      padding: 0;
      list-style: none;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.05);
      transition: border-color 0.2s ease, background 0.2s ease;
    }
    li::marker,
    li::before {
      content: none;
    }
    li:hover,
    li:focus-within {
      border-color: rgba(255, 255, 255, 0.28);
      background: rgba(255, 255, 255, 0.08);
    }
    /* Every thumbnail gets the same 4:3 frame; the image is cropped to fill it. */
    button {
      position: relative;
      display: block;
      width: 100%;
      aspect-ratio: 4 / 3;
      padding: 0;
      border: 0;
      overflow: hidden;
      cursor: zoom-in;
      background: rgba(255, 255, 255, 0.06);
    }
    button:focus-visible {
      outline: 2px solid var(--accent, currentColor);
      outline-offset: -2px;
    }
    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.2s ease;
    }
    button:hover img {
      transform: scale(1.03);
    }
    .play {
      position: absolute;
      inset: 50% auto auto 50%;
      transform: translate(-50%, -50%);
      display: grid;
      place-items: center;
      width: 2.75rem;
      height: 2.75rem;
      border-radius: 50%;
      color: #fff;
      font-size: 1rem;
      padding-left: 0.15rem;
      background: rgba(0, 0, 0, 0.6);
      pointer-events: none;
    }
    .caption {
      flex: 1;
      margin: 0;
      padding: 0.6rem 0.75rem 0.7rem;
      font-size: 0.85rem;
      line-height: 1.35;
      opacity: 0.85;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }
  `,
})
export class ProjectGalleryComponent {
  private dialog = inject(MatDialog);

  items = input<GalleryItem[]>([]);

  protected thumb(item: GalleryItem): { url: string; width?: number; height?: number } {
    if (item.type === 'video') return { url: youTubeThumbnail(item.videoId), width: 320, height: 180 };
    const thumb = thumbnailOf(item.image);
    return { ...thumb, url: resolveMediaUrl(thumb.url) };
  }

  protected open(index: number): void {
    this.dialog.open(GalleryLightboxComponent, {
      data: { items: this.items(), index },
      panelClass: 'gallery-lightbox-panel',
      backdropClass: 'gallery-lightbox-backdrop',
      maxWidth: '100vw',
      maxHeight: '100vh',
      autoFocus: 'dialog',
      restoreFocus: true,
    });
  }
}
