import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { IonHeader, IonToolbar, IonTitle, IonContent } from '@ionic/angular';
import { Movie, MoviesService } from '../services/movies';
import { computeMatch, MatchResult, MIN_MATCH } from '../services/matching';
import { auth } from '../firebase';

interface UserMatch {
  uid: string;
  nom: string;
  prenom: string;
  photo: string;
  result: MatchResult;
}

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, DecimalPipe]
})
export class Tab3Page {
  private svc = inject(MoviesService);
  private cdr = inject(ChangeDetectorRef);

  readonly minMatch = MIN_MATCH;
  matches: UserMatch[] = [];
  showAll = false;
  loading = true;
  error = '';
  myFavCount = 0;

  // S'exécute à chaque fois que l'onglet est affiché
  async ionViewWillEnter() {
    await this.load();
  }

  // Par défaut, seuls les utilisateurs au-dessus du seuil sont affichés
  get visible(): UserMatch[] {
    return this.showAll
      ? this.matches
      : this.matches.filter((m) => m.result.score > MIN_MATCH);
  }

  toggleAll() {
    this.showAll = !this.showAll;
    this.cdr.detectChanges();
  }

  async load() {
    this.loading = true;
    this.error = '';
    this.matches = [];
    try {
      const me = auth.currentUser;
      if (!me) {
        this.error = 'Connecte-toi pour voir tes correspondances.';
      } else {
        const users = await this.svc.getAllUsers();
        const mine: Movie[] = users.find((u) => u.uid === me.uid)?.favorites ?? [];
        this.myFavCount = mine.length;
        console.log('mes favoris :', mine.length, '| utilisateurs :', users.length);

        this.matches = users
          .filter((u) => u.uid !== me.uid)             // pas moi-même
          .filter((u) => u.isActive !== false)         // les comptes désactivés sont exclus
          .filter((u) => (u.favorites ?? []).length > 0)
          .map((u) => ({
            uid: u.uid,
            nom: u.nom ?? '',
            prenom: u.prenom ?? '',
            photo: u.photo ?? '',
            result: computeMatch(mine, u.favorites ?? [])
          }))
          .sort((a, b) => b.result.score - a.result.score);
      }
    } catch (e: any) {
      console.error('Erreur matching :', e);
      this.error = 'Erreur de chargement : ' + e.message;
    }
    this.loading = false;
    this.cdr.detectChanges();
  }
}