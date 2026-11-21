import { Pipe, PipeTransform, inject } from '@angular/core';
import { ImagemService } from '../services/imagem.service';

@Pipe({ name: 'imagemUrl', standalone: true })
export class ImagemUrlPipe implements PipeTransform {
  private readonly service = inject(ImagemService);

  transform(url: string | number | null | undefined): string | null {
    return url == null || url === '' ? null : this.service.url(url);
  }
}
