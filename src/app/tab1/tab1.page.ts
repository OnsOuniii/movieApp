import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton } from '@ionic/angular';
import { Movie, MoviesService } from '../services/movies';
import { AuthService } from '../services/auth';
import { auth } from '../firebase';

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton]
})
export class Tab1Page {
  private svc = inject(MoviesService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  movies: Movie[] = [];
  favIds = new Set<number>();
  loading = true;
  error = '';

  async ionViewWillEnter() {
    await this.load();
  }

  async load() {
    this.loading = true;
    this.error = '';
    try {
      const [catalog, favs] = await Promise.all([
        this.svc.getCatalog(),
        this.svc.getFavorites()
      ]);
     console.log('Films du catalogue :', catalog.length);

catalog.forEach(m => {
  console.log('Film :', m.title);
  console.log('Affiche :', m.poster);
});

this.movies = catalog;
      this.favIds = new Set(favs.map((f) => f.id));
    } catch (e: any) {
      console.error('Erreur chargement films :', e);
      this.error = 'Erreur de chargement : ' + e.message;
    }
    this.loading = false;
    this.cdr.detectChanges();
  }

  isFav(m: Movie) {
    return this.favIds.has(m.id);
  }

  async toggleFav(m: Movie) {
    if (!auth.currentUser) {
      this.error = 'Connecte-toi pour ajouter des favoris.';
      this.cdr.detectChanges();
      return;
    }
    try {
      const added = await this.svc.toggleFavorite({ ...m });
      const next = new Set(this.favIds);
      if (added) next.add(m.id);
      else next.delete(m.id);
      this.favIds = next;
      this.error = '';
    } catch (e: any) {
      console.error('Erreur favori :', e);
      this.error = 'Erreur : ' + e.message;
    }
    this.cdr.detectChanges();
  }

  async logout() {
    await this.authService.logout();
    this.router.navigate(['/login']);
  }
}