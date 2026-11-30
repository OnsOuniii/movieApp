
import {
  ChangeDetectorRef,
  Component,
  OnInit,
  inject
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import {
  collection,
  getDocs,
  updateDoc,
  doc,
  setDoc,
  deleteDoc
} from 'firebase/firestore';

import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonList,
  IonItem,
  IonLabel,
  IonToggle,
  IonInput,
  IonTextarea,
  IonButton,
  IonAvatar
} from '@ionic/angular';

import { auth, db } from '../firebase';
import { environment } from '../../environments/environment';
import { namesToIds } from '../genres';

import {
  Camera,
  CameraResultType,
  CameraSource
} from '@capacitor/camera';

@Component({
  selector: 'app-admin',
  templateUrl: './admin.page.html',
  styleUrls: ['./admin.page.scss'],
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonToggle,
    IonInput,
    IonTextarea,
    IonButton,
    IonAvatar
  ]
})
export class AdminPage implements OnInit {

  private cdr = inject(ChangeDetectorRef);

  users: any[] = [];
  movies: any[] = [];

  tmdbQuery = '';
  tmdbResults: any[] = [];

  movie = {
    title: '',
    year: null as number | null,
    genres: '',
    actors: '',
    poster: '',
    overview: ''
  };

  message = '';
  isError = false;
  isFillingPosters = false;

  private tmdbBase = 'https://api.themoviedb.org/3';

  get currentUid() {
    return auth.currentUser?.uid ?? '';
  }

  // ---------- INITIALISATION ----------

  async ngOnInit() {
    console.log(
      'Projet Firebase utilisé :',
      environment.firebase.projectId
    );

    await this.loadUsers();
    await this.loadMovies();
  }

  private setMessage(text: string, error = false) {
    this.message = text;
    this.isError = error;
    this.cdr.detectChanges();
  }

  // ---------- UTILISATEURS ----------

  async loadUsers() {
    try {
      const snap = await getDocs(collection(db, 'users'));

      console.log('users trouvés :', snap.size);

      this.users = snap.docs.map(d => ({
        id: d.id,
        ...d.data()
      }));

      this.cdr.detectChanges();

    } catch (e: any) {
      console.error('Erreur users :', e);

      this.setMessage(
        'Erreur de chargement des utilisateurs : ' + e.message,
        true
      );
    }
  }

  async toggle(u: any, active: boolean) {
    try {
      await updateDoc(doc(db, 'users', u.id), {
        isActive: active
      });

      u.isActive = active;

      this.setMessage(
        `${u.prenom} ${u.nom} : ${
          active ? 'compte activé' : 'compte désactivé'
        }`
      );

    } catch (e: any) {
      this.setMessage('Erreur : ' + e.message, true);
    }
  }

  // ---------- FILMS ----------

  async loadMovies() {
    try {
      const snap = await getDocs(collection(db, 'movies'));

      console.log('films trouvés :', snap.size);

      this.movies = snap.docs
        .map(d => ({
          id: d.id,
          ...d.data()
        }))
        .sort(
          (a: any, b: any) =>
            (b.addedAt ?? 0) - (a.addedAt ?? 0)
        );

      this.cdr.detectChanges();

    } catch (e: any) {
      console.error('Erreur films :', e);

      this.setMessage(
        'Erreur de chargement des films : ' + e.message,
        true
      );
    }
  }

  private toList(text: string) {
    return text
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
  }

  // ---------- PHOTO DE L'AFFICHE ----------

  async pickPoster() {
    try {
      const photo = await Camera.getPhoto({
        quality: 60,
        width: 400,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Prompt
      });

      this.movie.poster = photo.dataUrl ?? '';

      this.cdr.detectChanges();

    } catch {
      // Annulation par l'utilisateur
    }
  }

  // ---------- AJOUT MANUEL D'UN FILM ----------

  async addMovie() {

    console.log('addMovie appelé', this.movie);

    if (!this.movie.title.trim() || !this.movie.year) {
      this.setMessage(
        'Le titre et l’année sont obligatoires.',
        true
      );
      return;
    }

    try {
      const names = this.toList(this.movie.genres);
      const movieId = Date.now();

      await setDoc(
        doc(db, 'movies', 'manual_' + movieId),
        {
          movieId,
          title: this.movie.title.trim(),
          year: Number(this.movie.year),
          genres: names,
          genreIds: namesToIds(names),
          actors: this.toList(this.movie.actors),
          poster: this.movie.poster.trim(),
          overview: this.movie.overview.trim(),
          addedAt: Date.now()
        }
      );

      console.log('Film enregistré');

      this.movie = {
        title: '',
        year: null,
        genres: '',
        actors: '',
        poster: '',
        overview: ''
      };

      this.setMessage('Film ajouté');

      await this.loadMovies();

    } catch (e: any) {
      console.error('Erreur addMovie :', e);

      this.setMessage('Erreur : ' + e.message, true);
    }
  }

  // ---------- SUPPRESSION D'UN FILM ----------

  async deleteMovie(m: any) {

    if (!confirm(`Supprimer « ${m.title} » de la base ?`)) {
      return;
    }

    try {
      await deleteDoc(doc(db, 'movies', m.id));

      this.movies = this.movies.filter(
        x => x.id !== m.id
      );

      this.setMessage('Film supprimé de la base');

    } catch (e: any) {
      this.setMessage('Erreur : ' + e.message, true);
    }
  }

  // ---------- IMPORTATION DEPUIS TMDB ----------

  async searchTmdb() {

    if (!this.tmdbQuery.trim()) return;

    try {
      const url =
        `${this.tmdbBase}/search/movie?` +
        `api_key=${environment.tmdbKey}` +
        `&language=fr-FR` +
        `&query=${encodeURIComponent(this.tmdbQuery)}`;

      const r = await fetch(url);

      if (!r.ok) {
        throw new Error(
          `TMDB a répondu ${r.status} : vérifie ta clé API.`
        );
      }

      const data = await r.json();

      this.tmdbResults = (data.results ?? []).slice(0, 8);

      if (!this.tmdbResults.length) {
        this.setMessage('Aucun résultat sur TMDB.', true);
      }

      this.cdr.detectChanges();

    } catch (e: any) {
      this.setMessage(e.message, true);
    }
  }

  async importTmdb(m: any) {

    try {
      const url =
        `${this.tmdbBase}/movie/${m.id}?` +
        `api_key=${environment.tmdbKey}` +
        `&language=fr-FR&append_to_response=credits`;

      const r = await fetch(url);

      if (!r.ok) {
        throw new Error(`TMDB a répondu ${r.status}`);
      }

      const d = await r.json();

      await setDoc(
        doc(db, 'movies', 'tmdb_' + d.id),
        {
          movieId: d.id,
          tmdbId: d.id,
          title: d.title,
          year: d.release_date
            ? Number(d.release_date.slice(0, 4))
            : 0,
          genres: (d.genres ?? []).map(
            (g: any) => g.name
          ),
          genreIds: (d.genres ?? []).map(
            (g: any) => g.id
          ),
          actors: (d.credits?.cast ?? [])
            .slice(0, 5)
            .map((a: any) => a.name),
          poster: d.poster_path
            ? 'https://image.tmdb.org/t/p/w342' + d.poster_path
            : '',
          overview: d.overview ?? '',
          addedAt: Date.now()
        }
      );

      this.setMessage(`« ${d.title} » importé`);

      await this.loadMovies();

    } catch (e: any) {
      this.setMessage('Erreur : ' + e.message, true);
    }
  }

  // ---------- COMPLETER LES AFFICHES MANQUANTES ----------

  private normalizeTitle(title: string): string {
    return (title || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
  }

  async fillMissingPosters() {

    if (this.isFillingPosters) return;

    if (!environment.tmdbKey) {
      this.setMessage('La clé API TMDB est manquante.', true);
      return;
    }

    this.isFillingPosters = true;

    let updated = 0;
    let notFound = 0;

    this.cdr.detectChanges();

    try {

      const snap = await getDocs(collection(db, 'movies'));

      console.log('Nombre de films :', snap.size);

      for (const movieDoc of snap.docs) {

        const movie: any = movieDoc.data();

        const title = movie.title?.trim();

        // Ignorer les films ayant déjà une affiche
        if (
          typeof movie.poster === 'string' &&
          movie.poster.trim() !== ''
        ) {
          continue;
        }

        if (!title) {
          notFound++;
          continue;
        }

        console.log('Recherche TMDB :', title);

        try {

          const searchMovie = async (
            language: string,
            useYear: boolean
          ) => {

            const params = new URLSearchParams({
              api_key: environment.tmdbKey,
              language,
              query: title
            });

            if (useYear && movie.year) {
              params.set('year', String(movie.year));
            }

            const response = await fetch(
              `${this.tmdbBase}/search/movie?${params.toString()}`
            );

            if (!response.ok) {
              throw new Error(
                `TMDB HTTP ${response.status}`
              );
            }

            return await response.json();
          };

          // Recherche en anglais avec année
          let data = await searchMovie('en-US', true);

          // Recherche en anglais sans année
          if (!data.results?.length) {
            data = await searchMovie('en-US', false);
          }

          // Recherche en français sans année
          if (!data.results?.length) {
            data = await searchMovie('fr-FR', false);
          }

          const results = data.results ?? [];

          console.log(
            'Résultats TMDB pour',
            title,
            results
          );

          const normalizedTitle = this.normalizeTitle(title);

          // Correspondance exacte
          let match = results.find((m: any) => {

            return (
              this.normalizeTitle(m.title || '') === normalizedTitle ||
              this.normalizeTitle(m.original_title || '') === normalizedTitle
            ) && !!m.poster_path;

          });

          // Correspondance proche avec vérification de l'année
          if (!match) {

            match = results.find((m: any) => {

              const tmdbTitle = this.normalizeTitle(
                m.title || ''
              );

              const originalTitle = this.normalizeTitle(
                m.original_title || ''
              );

              const similar =
                tmdbTitle.includes(normalizedTitle) ||
                normalizedTitle.includes(tmdbTitle) ||
                originalTitle.includes(normalizedTitle) ||
                normalizedTitle.includes(originalTitle);

              const tmdbYear = m.release_date
                ? Number(m.release_date.substring(0, 4))
                : 0;

              const yearMatches =
                !movie.year ||
                !tmdbYear ||
                Math.abs(Number(movie.year) - tmdbYear) <= 1;

              return (
                similar &&
                yearMatches &&
                !!m.poster_path
              );
            });
          }

          if (match?.poster_path) {

            const posterUrl =
              `https://image.tmdb.org/t/p/w500${match.poster_path}`;

            await updateDoc(
              doc(db, 'movies', movieDoc.id),
              {
                poster: posterUrl
              }
            );

            console.log(
              'Affiche enregistrée :',
              title,
              posterUrl
            );

            updated++;

          } else {

            console.warn(
              'Aucune affiche trouvée pour :',
              title
            );

            notFound++;
          }

        } catch (error: any) {

          console.error(
            'Erreur pour le film',
            title,
            error
          );

          notFound++;
        }
      }

      await this.loadMovies();

      this.setMessage(
        `Terminé : ${updated} affiche(s) ajoutée(s), ` +
        `${notFound} film(s) sans affiche trouvée.`
      );

    } catch (error: any) {

      console.error('Erreur générale :', error);

      this.setMessage(
        'Erreur : ' + error.message,
        true
      );

    } finally {

      this.isFillingPosters = false;

      this.cdr.detectChanges();
    }
  }
}
