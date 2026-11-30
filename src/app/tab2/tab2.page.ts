import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent } from '@ionic/angular';
import { Movie, MoviesService } from '../services/movies';
import { auth } from '../firebase';

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  imports: [IonHeader, IonToolbar, IonTitle, IonContent]
})
export class Tab2Page {
  private svc = inject(MoviesService);
  private cdr = inject(ChangeDetectorRef);

  favorites: Movie[] = [];
  loading = true;
  error = '';

  // S'exécute à chaque fois que l'onglet est affiché
  async ionViewWillEnter() {
    await this.load();
  }

  async load() {
    this.loading = true;
    this.error = '';
    try {
      if (!auth.currentUser) {
        this.favorites = [];
        this.error = 'Connecte-toi pour voir tes favoris.';
      } else {
        this.favorites = await this.svc.getFavorites();
        console.log('favoris :', this.favorites.length);
      }
    } catch (e: any) {
      console.error('Erreur favoris :', e);
      this.error = 'Erreur de chargement : ' + e.message;
    }
    this.loading = false;
    this.cdr.detectChanges();
  }

  async remove(m: Movie) {
    try {
      await this.svc.toggleFavorite({ ...m });
      this.favorites = this.favorites.filter((f) => f.id !== m.id);
    } catch (e: any) {
      this.error = 'Erreur : ' + e.message;
    }
    this.cdr.detectChanges();
  }
}