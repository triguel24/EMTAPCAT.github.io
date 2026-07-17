import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent,
  IonItem, IonLabel, IonInput, IonButton, IonIcon, IonText
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { lockClosed, person, warningOutline, shieldHalf } from 'ionicons/icons';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    FormsModule,
    IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent,
    IonItem, IonLabel, IonInput, IonButton, IonIcon, IonText
  ]
})
export class LoginPage {
  username = '';
  password = '';
  errorMessage = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) {
    addIcons({ lockClosed, person, warningOutline, shieldHalf });
  }

  login() {
    this.errorMessage = '';
    
    if (!this.username.trim() || !this.password.trim()) {
      this.errorMessage = 'Por favor, introduce el usuario y contraseña.';
      return;
    }

    const success = this.authService.login(this.username, this.password);
    if (success) {
      this.router.navigateByUrl('/tabs/tab1');
    } else {
      this.errorMessage = 'Usuario o contraseña incorrectos.';
    }
  }
}
