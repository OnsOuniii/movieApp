import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonInput, IonButton, IonImg } from '@ionic/angular';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
  imports: [ReactiveFormsModule, RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonInput, IonButton, IonImg]
})
export class RegisterPage {
  private cdr = inject(ChangeDetectorRef);

  photo = '';
  error = '';
  form = this.fb.group({
    nom: ['', Validators.required],
    prenom: ['', Validators.required],
    age: [null as number | null, [Validators.required, Validators.min(1)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {}

  async takePhoto() {
    try {
      const img = await Camera.getPhoto({
        quality: 50,
        width: 300,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Prompt
      });
      this.photo = img.dataUrl ?? '';
      this.error = '';
    } catch (e: any) {
      console.error('Erreur photo :', e);
      this.error = 'Photo annulée ou caméra indisponible.';
    }
    this.cdr.detectChanges();
  }

  async submit() {
    console.log('submit appelé', this.form.status, 'photo :', !!this.photo);
    try {
      const v = this.form.value;
      await this.auth.register({ ...v, age: Number(v.age), photo: this.photo } as any);
      console.log('Inscription réussie');
      this.router.navigate(['/']);
    } catch (e: any) {
      console.error('Erreur inscription :', e);
      const messages: Record<string, string> = {
        'auth/email-already-in-use': 'Cet e-mail est déjà utilisé. Connecte-toi.',
        'auth/invalid-email': 'Adresse e-mail invalide.',
        'auth/weak-password': 'Mot de passe trop faible (6 caractères minimum).',
        'auth/operation-not-allowed': 'Active E-mail/Mot de passe dans Firebase Authentication.'
      };
      this.error = messages[e.code] ?? e.message;
      this.cdr.detectChanges();
    }
  }
}