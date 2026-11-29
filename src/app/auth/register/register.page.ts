import { Component } from '@angular/core';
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
        source: CameraSource.Camera
      });
      this.photo = img.dataUrl ?? '';
    } catch (e: any) {
      this.error = 'Photo annulée ou caméra indisponible.';
    }
  }

  async submit() {
    try {
      const v = this.form.value;
      await this.auth.register({ ...v, age: Number(v.age), photo: this.photo } as any);
      this.router.navigate(['/']);
    } catch (e: any) {
      const messages: Record<string, string> = {
        'auth/email-already-in-use': 'Cet e-mail est déjà utilisé. Connecte-toi.',
        'auth/invalid-email': 'Adresse e-mail invalide.',
        'auth/weak-password': 'Mot de passe trop faible (6 caractères minimum).'
      };
      this.error = messages[e.code] ?? e.message;
    }
  }
}