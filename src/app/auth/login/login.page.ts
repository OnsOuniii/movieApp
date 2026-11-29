import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonInput, IonButton } from '@ionic/angular';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  imports: [ReactiveFormsModule, RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonInput, IonButton]
})
export class LoginPage {
  error = '';
  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {}

  async submit() {
    try {
      await this.auth.login(this.form.value.email!, this.form.value.password!);
      this.router.navigate(['/']);
    } catch (e: any) {
      const messages: Record<string, string> = {
        'auth/invalid-credential': 'E-mail ou mot de passe incorrect.',
        'auth/user-not-found': 'Aucun compte avec cet e-mail.',
        'auth/too-many-requests': 'Trop de tentatives, réessaie plus tard.'
      };
      this.error = messages[e.code] ?? e.message;
    }
  }
}